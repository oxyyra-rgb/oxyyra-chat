import { createClient } from "../../../../../lib/supabase/server";
import { getShopSetup, getTemplateFile } from "../../../../../lib/setup-content";
import { getSetupProduct } from "../../../../../lib/setup-catalog-server";
import { androidAccountError } from "../../../../../lib/android-checkout";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  let product;
  try { product = (await getSetupProduct(supabase, id,true))?.product; }
  catch { return Response.json({ error: "The plugin catalog is temporarily unavailable." }, { status: 503, headers: { "cache-control": "no-store" } }); }
  if (!product)
    return Response.json({ error: "Plugin not found." }, { status: 404 });
  if (product.type === "template") {
    try {
      const { contents } = await getTemplateFile(supabase);
      return new Response(contents, {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "content-disposition": 'attachment; filename="oxyyra-ai-plugin-template.json"',
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
        },
      });
    } catch {
      return Response.json({ error: "The template is temporarily unavailable. Please try again." },
        { status: 503, headers: { "cache-control": "no-store" } });
    }
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return Response.json(
      { error: "Sign in before downloading this plugin." },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  const accountError=androidAccountError(new URL(_request.url).searchParams.get("android_user") ?? undefined,user.id);
  if(accountError)return Response.json({error:accountError},{status:403,headers:{"cache-control":"no-store"}});
  const { data, error } = await supabase
    .from("ai_setup_purchases")
    .select("setup_id")
    .eq("user_id", user.id)
    .eq("setup_id", id)
    .maybeSingle();
  if (error)
    return Response.json(
      { error: "Could not check purchase access." },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  if (!data)
    return Response.json(
      { error: "Purchase this plugin before downloading it." },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  try {
    const { contents, version } = await getShopSetup(id, supabase);
    return new Response(contents, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="oxyyra-${id}-v${version}.json"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return Response.json({ error: "The plugin file is temporarily unavailable. Please try again." },
      { status: 503, headers: { "cache-control": "no-store" } });
  }
}
