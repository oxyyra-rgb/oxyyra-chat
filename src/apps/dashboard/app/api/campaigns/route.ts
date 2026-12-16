import { createClient } from "../../../lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET(request:Request) {
  try {
    const supabase = await createClient();
    const [{ data: { user } }, result] = await Promise.all([
      supabase.auth.getUser(),
      fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-console?public=campaigns`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! }, cache: "no-store", signal: AbortSignal.timeout(10000) }),
    ]);
    if (!result.ok) throw new Error("Unavailable");
    const data = await result.json();
    const created=user?Date.parse(user.created_at):NaN;
    const newUser=Number.isFinite(created)&&created<=Date.now()&&created>Date.now()-7*86400000;
    const screen=new URL(request.url).searchParams.get("screen")??"/";
    return Response.json({ campaigns: (data.campaigns ?? []).filter((c: { audience: string;screens?:string[] }) => (c.screens?.includes("*")||c.screens?.includes(screen))&&(c.audience === "all" || (user ? c.audience === "signed_in" || c.audience === "new_users" && newUser : c.audience === "visitors"))) }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ campaigns: [] }, { headers: { "Cache-Control": "no-store" } }); }
}
