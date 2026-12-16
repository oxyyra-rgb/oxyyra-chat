import { signBillingSession } from "@oxyyra/shared";
import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export async function POST(request: Request) {
  const signingSecret = process.env.BILLING_SIGNING_SECRET;
  const payUrl =
    process.env.NEXT_PUBLIC_OXYYRA_PAY_URL ?? "https://pay.oxyyra.com";
  const body = (await request.json().catch(() => null)) as {
    planId?: string;
    currency?: string;
    manage?: boolean;
  } | null;
  const planId = typeof body?.planId === "string" ? body.planId.trim() : "";
  const currency = body?.currency ?? "USD";
  if (currency !== "USD" && currency !== "KES") return NextResponse.json({ error: "Choose USD or KES." }, { status: 400 });
  if (!planId) {
    return NextResponse.json({ error: "Choose a plan." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

  const [{ data: membership }, { data: plan }] = await Promise.all([
    supabase
      .from("organization_members")
      .select("organization_id,role,organizations(name)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("subscription_plans")
      .select("id")
      .eq("id", planId)
      .eq("is_public", true)
      .maybeSingle(),
  ]);

  if (
    !membership?.organization_id ||
    !["owner", "admin"].includes(membership.role)
  ) {
    return NextResponse.json(
      { error: "Only the workspace owner or an admin can change plans." },
      { status: 403 },
    );
  }
  if (!plan) {
    return NextResponse.json(
      { error: "That plan is unavailable." },
      { status: 404 },
    );
  }

  // Eligibility and activation are both rechecked in Postgres using the live
  // Auth session and exact approved identity. No browser claim grants access.
  const eligibility = await supabase.rpc("my_test_plan_eligible");
  if (eligibility.error) return NextResponse.json({error:"Plan access could not be confirmed."},{status:503});
  if (eligibility.data === true && body?.manage !== true) {
    const activation = await supabase.rpc("activate_my_test_plan", {p_plan:planId});
    if (activation.error) {
      const conflict = activation.error.message.includes("paid_subscription_exists");
      return NextResponse.json({error:conflict?"Manage the existing paid subscription first. Testing cannot replace a paid renewal.":"The test plan could not be activated. Sign in again or contact support."},{status:conflict?409:403});
    }
    return NextResponse.json(activation.data, {headers:{"Cache-Control":"no-store"}});
  }
  if (!signingSecret) return NextResponse.json({error:"Oxyyra Pay is not configured yet."},{status:503});

  const organization = Array.isArray(membership.organizations)
    ? membership.organizations[0]
    : membership.organizations;
  const now = Math.floor(Date.now() / 1000);
  const {data:claims}=await supabase.auth.getClaims();
  if(!claims?.claims.session_id)return NextResponse.json({error:"Sign in again."},{status:401});
  const quotes=await supabase.rpc("my_commerce_quotes",{p_scope:"billing"});
  const quoted=quotes.data?.[planId];if(quotes.error||!quoted)return NextResponse.json({error:"The current price could not be confirmed."},{status:503});
  const token = await signBillingSession(
    {
      version: 1,
      productKey: "chat",
      planId,
      currency: "KES",
      organizationId: membership.organization_id,
      organizationName: organization?.name ?? "Oxyyra workspace",
      userId: user.id,
      authSessionId:String(claims.claims.session_id),
      quoteAmountCents:quoted.amount_cents,
      email: user.email,
      issuedAt: now,
      expiresAt: now + 10 * 60,
    },
    signingSecret,
  );

  const checkoutUrl = new URL(body?.manage === true ? "/manage" : "/checkout", payUrl);
  checkoutUrl.searchParams.set("session", token);
  return NextResponse.json({ checkoutUrl: checkoutUrl.toString() });
}
