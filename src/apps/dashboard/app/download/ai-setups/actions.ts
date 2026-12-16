"use server";
import { signBillingSession } from "@oxyyra/shared";
import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";
import { getSetupProduct } from "../../../lib/setup-catalog-server";
import { androidAccountError } from "../../../lib/android-checkout";

export async function activateSetup(id: string,expectedUser?:string) {
  const supabase = await createClient();
  const item = await getSetupProduct(supabase, id,true).catch(() => undefined);
  if (item === undefined) return { error: "The store is temporarily unavailable. Your previous settings are unchanged." };
  const product = item?.product;
  if (!product || product.type === "template")
    return { error: "Choose a ready-made plugin." };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in before saving a plugin." };
  const accountError=androidAccountError(expectedUser,user.id); if(accountError)return {error:accountError};
  const { data: purchase, error: accessError } = await supabase
    .from("ai_setup_purchases")
    .select("setup_id")
    .eq("user_id", user.id)
    .eq("setup_id", id)
    .maybeSingle();
  if (accessError) return { error: "Purchase access could not be checked. Please try again." };
  if (!purchase) return { error: "Purchase this plugin before saving it." };
  const { error } = await supabase.functions.invoke("ai-setups", {
    body: { action: "select", key: "setup:" + id, reload: true },
  });
  if (error)
    return {
      error: error.message.includes("setup_purchase_required")
        ? "Purchase this plugin before saving it."
        : "Could not confirm plugin activation. Refresh the plugins before trying again.",
    };
  revalidatePath("/download/ai-setups");
  revalidatePath("/settings");
  return { success: true };
}
export async function purchaseSetup(id: string, currency: "USD" | "KES" = "KES",expectedUser?:string) {
  if (!["USD", "KES"].includes(currency)) return { error: "Choose USD or KES." };
  const supabase = await createClient();
  const item = await getSetupProduct(supabase, id).catch(() => undefined);
  if (item === undefined) return { error: "The store is temporarily unavailable. No payment was taken." };
  const product = item?.product;
  if (!product || product.price <= 0) return { error: "Choose a paid plugin." };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: "Sign in before purchasing a plugin." };
  const accountError=androidAccountError(expectedUser,user.id); if(accountError)return {error:accountError};
  const { data: purchased, error: accessError } = await supabase
    .from("ai_setup_purchases")
    .select("setup_id")
    .eq("user_id", user.id)
    .eq("setup_id", id)
    .maybeSingle();
  if (accessError)
    return { error: "Purchase access could not be checked. Please try again." };
  if (purchased) return { owned: true };
  const secret = process.env.BILLING_SIGNING_SECRET;
  if (!secret)
    return { error: "Checkout is not connected yet. No payment was taken." };
  const { data: membership } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(1)
    .maybeSingle();
  if (!membership)
    return { error: "Complete your account setup before purchasing." };
  const now = Math.floor(Date.now() / 1000);
  const {data:claims}=await supabase.auth.getClaims();
  if(!claims?.claims.session_id)return {error:"Sign in again."};
  const quotes=await supabase.rpc("my_commerce_quotes",{p_scope:"store"});
  const quoted=quotes.data?.[id];if(quotes.error||!quoted)return {error:"The current price could not be confirmed."};
  const session = await signBillingSession(
    {
      version: 1,
      productKey: "chat",
      planId: `setup:${id}`,
      currency: "KES",
      organizationId: membership.organization_id,
      organizationName: "Personal AI Plugin",
      userId: user.id,
      authSessionId:String(claims.claims.session_id),
      quoteAmountCents:quoted.amount_cents,
      email: user.email,
      issuedAt: now,
      expiresAt: now + 600,
    },
    secret,
  );
  try {
    const response = await fetch(
      new URL(
        "/api/setups/checkout",
        process.env.NEXT_PUBLIC_OXYYRA_PAY_URL ?? "https://pay.oxyyra.com",
      ),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ session }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      },
    );
    const result = await response.json();
    if (!response.ok || typeof result.authorizationUrl !== "string")
      return {
        error:
          result.error ?? "Checkout could not be started. Please try again.",
      };
    const destination = new URL(result.authorizationUrl);
    if (
      destination.protocol !== "https:" ||
      destination.hostname !== "checkout.paystack.com"
    )
      return {
        error: "The payment provider returned an invalid checkout link.",
      };
    return { checkoutUrl: destination.toString() };
  } catch {
    return {
      error: "Checkout is temporarily unavailable. No plugin was activated.",
    };
  }
}
