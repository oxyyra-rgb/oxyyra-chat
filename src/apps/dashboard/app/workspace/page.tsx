import { redirect } from "next/navigation";
import { createClient } from "../../lib/supabase/server";
import { isAdminAccount } from "../../lib/admin-access";
import WorkspaceClient, { type WorkspaceUser } from "./workspace-client";

function initials(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`
    : parts[0]?.slice(0, 2) ?? "OX"
  ).toUpperCase();
}

function roleLabel(role: string | null | undefined) {
  if (!role) return "Member";
  return `${role.charAt(0).toUpperCase()}${role.slice(1)}`;
}

export default async function WorkspacePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?next=/workspace");

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("organization_members")
      .select("organization_id, role, organizations(name)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle(),
  ]);

  const organization = Array.isArray(membership?.organizations)
    ? membership.organizations[0]
    : membership?.organizations;
  const displayName =
    profile?.display_name?.trim() ||
    String(user.user_metadata?.display_name ?? "").trim() ||
    user.email?.split("@")[0] ||
    "Moderator";
  const organizationName =
    organization?.name ||
    String(user.user_metadata?.organization_name ?? "").trim() ||
    "Oxyyra workspace";

  const data: WorkspaceUser = {
    organizationId: membership?.organization_id ?? "",
    displayName,
    firstName: displayName.split(/\s+/)[0] || "there",
    initials: initials(displayName),
    organizationName,
    organizationInitials: initials(organizationName),
    roleLabel: roleLabel(membership?.role),
    adminAccess: isAdminAccount(user),
  };

  return <WorkspaceClient data={data} />;
}
