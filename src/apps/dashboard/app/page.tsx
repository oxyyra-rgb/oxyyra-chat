import DashboardClient, { type DashboardData } from "./dashboard-client";
import LandingPage from "./landing-page";
import { createClient } from "../lib/supabase/server";
import { isAdminAccount } from "../lib/admin-access";
import { extensionConnectionStatus } from "../lib/extension-connection-status";
import {publicPageMetadata,brandStructuredData} from "../lib/seo";

export const metadata=publicPageMetadata("/","Oxyyra Chat | AI Reply Assistant for Chat Moderators","AI reply assistance for chat moderation platforms. Draft contextual replies with Oxyyra's browser extension, AI workspace or Windows Mini. You review and send.");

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

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(brandStructuredData).replace(/</g,"\\u003c")}}/><LandingPage /></>;
  }

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("organization_members")
      .select("organization_id, role, organizations(id, name)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle(),
  ]);

  const organization = Array.isArray(membership?.organizations)
    ? membership.organizations[0]
    : membership?.organizations;
  const organizationId = membership?.organization_id;
  const displayName =
    profile?.display_name?.trim() ||
    String(user.user_metadata?.display_name ?? "").trim() ||
    user.email?.split("@")[0] ||
    "Moderator";
  const organizationName =
    organization?.name ||
    String(user.user_metadata?.organization_name ?? "").trim() ||
    "Oxyyra workspace";

  let replyCount = 0;
  let monthlyUsage = 0;
  let teamCount = 1;
  let acceptanceRate = 0;
  let extensionConnected = false;
  let extensionLastSeen: string | null = null;
  let extensionSetupComplete: boolean | null = null;
  let trainingExampleCount = 0;
  let voiceConfigured = false;

  if (organizationId) {
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);

    const [
      { count: repliesTotal },
      { count: monthlyTotal },
      { count: membersTotal },
      { count: feedbackTotal },
      { count: acceptedTotal },
    ] = await Promise.all([
      supabase
        .from("reply_generations")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId),
      supabase
        .from("reply_generations")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .gte("created_at", monthStart.toISOString()),
      supabase
        .from("organization_members")
        .select("user_id", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .eq("status", "active"),
      supabase
        .from("moderator_feedback")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId),
      supabase
        .from("moderator_feedback")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId)
        .in("action", ["selected", "inserted", "edited"]),
    ]);

    replyCount = repliesTotal ?? 0;
    monthlyUsage = monthlyTotal ?? 0;
    teamCount = membersTotal ?? 1;
    acceptanceRate =
      feedbackTotal && acceptedTotal
        ? Math.round((acceptedTotal / feedbackTotal) * 100)
        : 0;
  }

  const connectionCutoff = new Date(Date.now() - 5 * 60 * 1_000).toISOString();
  const [
    { data: extensionConnection, error: extensionError },
    { data: activeExtensionConnection },
    { count: personalExamples },
    { data: personalVoice },
  ] = await Promise.all([
    supabase
      .from("extension_connections")
      .select("status,last_seen_at")
      .eq("user_id", user.id)
      .order("last_seen_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("extension_connections")
      .select("status,last_seen_at")
      .eq("user_id", user.id)
      .eq("status", "connected")
      .gte("last_seen_at", connectionCutoff)
      .order("last_seen_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("user_ai_training_examples")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_active", true),
    supabase
      .from("user_ai_voice_profiles")
      .select("voice_description")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (!extensionError) {
    const connectionStatus = extensionConnectionStatus(extensionConnection);
    extensionSetupComplete = connectionStatus.setupComplete;
  }
  const activeConnectionStatus = extensionConnectionStatus(activeExtensionConnection);
  extensionConnected = activeConnectionStatus.connected;
  extensionLastSeen = activeConnectionStatus.lastSeen;
  if (extensionConnected) extensionSetupComplete = true;
  trainingExampleCount = personalExamples ?? 0;
  voiceConfigured = Boolean(personalVoice?.voice_description?.trim());

  const data: DashboardData = {
    userId:user.id,
    organizationId:organizationId ?? null,
    adminAccess: isAdminAccount(user),
    displayName,
    initials: initials(displayName),
    organizationName,
    organizationInitials: initials(organizationName),
    roleLabel: roleLabel(membership?.role),
    replyCount,
    acceptanceRate,
    monthlyUsage,
    teamCount,
    extensionConnected,
    extensionLastSeen,
    extensionSetupComplete,
    trainingExampleCount,
    voiceConfigured,
  };

  return <DashboardClient data={data} />;
}
