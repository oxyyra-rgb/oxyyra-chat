import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { signOut } from "../auth-actions";
export default async function SuspendedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("client_access_controls").select("suspended").eq("user_id", user.id).maybeSingle();
  if (!data?.suspended) redirect("/");
  return <main style={{ maxWidth: 480, padding: 32, margin: "12vh auto", color: "#edece8" }}><h1>Account access paused</h1><p>Your Oxyyra access has been suspended. Contact support to review it. Your data and billing have not been deleted or canceled.</p><a href="mailto:oxyyra@gmail.com">Contact support</a><form action={signOut}><button type="submit">Sign out</button></form></main>;
}
