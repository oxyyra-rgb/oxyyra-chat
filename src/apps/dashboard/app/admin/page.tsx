import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { isAdminAccount } from "../../lib/admin-access";
import AdminClient from "./admin-client";
export const metadata = { title: "Admin · Oxyyra", robots: { index: false, follow: false } };
export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  if (!isAdminAccount(user)) return <main style={{ padding: "48px", color: "#edece8" }}><h1>Private admin area</h1><p>This account doesn’t have admin access.</p><a href="/">Back to Oxyyra</a></main>;
  // Only the PIN shell and the current user's own email are server-rendered.
  return <AdminClient email={user!.email!} />;
}
