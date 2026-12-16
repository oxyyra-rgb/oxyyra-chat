"use client";

import { Bell, ArrowLeft, ChevronRight, CreditCard, Database, Download, Globe2, KeyRound, Laptop, LayoutDashboard, LockKeyhole, MessageSquareText, MonitorSmartphone, Settings, ShieldCheck, Sparkles, Trash2, UserRound, Users, WandSparkles, X } from "lucide-react";
import Link from "next/link";
import MarketingPreference from './marketing-preference';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  forgetCurrentDevice,
  getCurrentDeviceHash,
} from "../../lib/device";
import { createClient } from "../../lib/supabase/client";
import MobileDashboardMenu from "../mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "../sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "../sidebar-recent-chats";
import AiReplySettings from "./ai-reply-settings";
import SettingsSelect from "./settings-select";

type SettingsSection =
  | "profile"
  | "ai"
  | "extension"
  | "workspace"
  | "notifications"
  | "security"
  | "privacy"
  | "danger";

type Preferences = {
  timezone: string;
  reply_length: "short" | "balanced" | "detailed";
  default_tone: "warm" | "direct" | "playful" | "context_aware";
  emoji_level: "none" | "minimal" | "natural";
  preferred_language: string;
  match_customer_language: boolean;
  clarify_incomplete_context: boolean;
  default_adjustment: "none" | "shorter" | "direct" | "playful";
  detection_mode: "auto" | "manual";
  monitoring_paused: boolean;
  auto_open_side_panel: boolean;
  incoming_message_notifications: boolean;
  default_platform: string;
  notify_usage_70: boolean;
  notify_usage_90: boolean;
  notify_usage_100: boolean;
  notify_billing: boolean;
  notify_team: boolean;
  notify_support: boolean;
  notify_product: boolean;
  weekly_usage_digest: boolean;
  ai_workspace_history_enabled: boolean;
  ai_history_retention_days: 30 | 90 | 180 | 365;
};

type OrganizationSettings = {
  timezone: string;
  default_language: string;
  default_reply_tone: "warm" | "direct" | "playful" | "context_aware";
  moderation_history_retention_days: 30 | 90 | 180 | 365;
  usage_warning_thresholds: number[];
};

type Device = {
  id: string;
  device_key_hash: string;
  label: string;
  last_seen_at: string;
};

type Member = {
  user_id: string;
  role: string;
  status: string;
  invited_email: string | null;
};

type ConfirmDialog =
  | "clear_ai"
  | "clear_moderation"
  | "leave"
  | "transfer"
  | "delete_workspace"
  | "delete_account"
  | null;

export type SettingsUser = {
  userId: string;
  organizationId: string;
  displayName: string;
  email: string;
  avatarUrl: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
  role: string;
  roleLabel: string;
  adminAccess?: boolean;
};

const defaultPreferences: Preferences = {
  timezone: "UTC",
  reply_length: "short",
  default_tone: "context_aware",
  emoji_level: "minimal",
  preferred_language: "English",
  match_customer_language: true,
  clarify_incomplete_context: true,
  default_adjustment: "none",
  detection_mode: "auto",
  monitoring_paused: false,
  auto_open_side_panel: true,
  incoming_message_notifications: false,
  default_platform: "whatsapp-web",
  notify_usage_70: true,
  notify_usage_90: true,
  notify_usage_100: true,
  notify_billing: true,
  notify_team: true,
  notify_support: true,
  notify_product: false,
  weekly_usage_digest: false,
  ai_workspace_history_enabled: true,
  ai_history_retention_days: 365,
};

const defaultOrganizationSettings: OrganizationSettings = {
  timezone: "UTC",
  default_language: "English",
  default_reply_tone: "context_aware",
  moderation_history_retention_days: 365,
  usage_warning_thresholds: [70, 90, 100],
};

const sections: Array<{
  id: SettingsSection;
  label: string;
  description: string;
  icon: typeof Settings;
}> = [
  { id: "profile", label: "Profile", description: "Identity and email", icon: UserRound },
  { id: "ai", label: "AI Plugins", description: "Voice, examples & replies", icon: WandSparkles },
  { id: "extension", label: "Extension", description: "Detection behavior", icon: MonitorSmartphone },
  { id: "workspace", label: "Workspace", description: "Shared defaults", icon: Users },
  { id: "notifications", label: "Notifications", description: "Usage and updates", icon: Bell },
  { id: "security", label: "Security", description: "Password and devices", icon: ShieldCheck },
  { id: "privacy", label: "Privacy & data", description: "History and export", icon: Database },
  { id: "danger", label: "Danger zone", description: "Permanent actions", icon: Trash2 },
];

function Toggle({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      aria-checked={checked}
      className={`settings-toggle ${checked ? "on" : ""}`}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      role="switch"
      type="button"
    >
      <i />
    </button>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="setting-row">
      <div>
        <strong>{title}</strong>
        <small>{description}</small>
      </div>
      {children}
    </div>
  );
}

function formatError(error: unknown) {
  if (!error || typeof error !== "object") return "";
  const value = error as { message?: string };
  return value.message?.replaceAll("_", " ") ?? "";
}

export default function SettingsClient({ data }: { data: SettingsUser }) {
  const supabase = useMemo(() => createClient(), []);
  const canManageWorkspace = data.role === "owner" || data.role === "admin";
  const isOwner = data.role === "owner";
  const [section, setSection] = useState<SettingsSection>("ai");
  const [aiDirty, setAiDirty] = useState(false);
  const [mobileSectionOpen, setMobileSectionOpen] = useState(false);
  const mobileBackRef = useRef<HTMLButtonElement>(null);
  const settingsMenuRef = useRef<HTMLElement>(null);
  const settingsContentRef = useRef<HTMLDivElement>(null);

  function openSection(nextSection: SettingsSection) {
    if (nextSection !== section && section === "ai" && aiDirty &&
        !window.confirm("You have unsaved AI settings. Discard these changes?")) return;
    if (nextSection !== section) setAiDirty(false);
    setSection(nextSection);
    setMobileSectionOpen(true);
    setNotice("");
  }

  function showSettingsMenu() {
    // The panel stays mounted so Back never discards a draft.
    setMobileSectionOpen(false);
    setNotice("");
  }

  useEffect(() => {
    settingsContentRef.current?.scrollTo({ top: 0, behavior: "instant" });
    if (window.matchMedia("(max-width: 980px)").matches) {
      const target = mobileSectionOpen ? mobileBackRef.current
        : settingsMenuRef.current?.querySelector<HTMLButtonElement>(`button[data-section="${section}"]`);
      target?.focus({ preventScroll: true });
    }
  }, [mobileSectionOpen, section]);
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);
  const [organizationSettings, setOrganizationSettings] =
    useState<OrganizationSettings>(defaultOrganizationSettings);
  const [profile, setProfile] = useState({
    displayName: data.displayName,
    email: data.email,
    avatarUrl: data.avatarUrl,
  });
  const [workspaceName, setWorkspaceName] = useState(data.organizationName);
  const [devices, setDevices] = useState<Device[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [currentDeviceHash, setCurrentDeviceHash] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState<ConfirmDialog>(null);
  const [confirmation, setConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [transferTarget, setTransferTarget] = useState("");

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [preferencesResult, organizationResult, devicesResult, membersResult] =
        await Promise.all([
          supabase
            .from("user_preferences")
            .select("*")
            .eq("user_id", data.userId)
            .maybeSingle(),
          supabase
            .from("organization_settings")
            .select(
              "timezone,default_language,default_reply_tone,moderation_history_retention_days,usage_warning_thresholds",
            )
            .eq("organization_id", data.organizationId)
            .maybeSingle(),
          supabase
            .from("user_devices")
            .select("id,device_key_hash,label,last_seen_at")
            .is("revoked_at", null)
            .order("last_seen_at", { ascending: false }),
          supabase
            .from("organization_members")
            .select("user_id,role,status,invited_email")
            .eq("organization_id", data.organizationId)
            .eq("status", "active"),
        ]);

      if (preferencesResult.data) {
        setPreferences({
          ...defaultPreferences,
          ...(preferencesResult.data as Preferences),
        });
      }
      if (organizationResult.data) {
        setOrganizationSettings({
          ...defaultOrganizationSettings,
          ...(organizationResult.data as OrganizationSettings),
        });
      }
      setDevices((devicesResult.data ?? []) as Device[]);
      setMembers((membersResult.data ?? []) as Member[]);
      setCurrentDeviceHash(await getCurrentDeviceHash());
      if (
        preferencesResult.error ||
        organizationResult.error ||
        devicesResult.error
      ) {
        setNotice(
          "Some settings need the latest Supabase migrations before they can be saved.",
        );
      }
      setLoading(false);
    }
    void load();
  }, [data.organizationId, data.userId, supabase]);

  function updatePreference<K extends keyof Preferences>(
    key: K,
    value: Preferences[K],
  ) {
    setPreferences((current) => ({ ...current, [key]: value }));
  }

  function updateOrganization<K extends keyof OrganizationSettings>(
    key: K,
    value: OrganizationSettings[K],
  ) {
    setOrganizationSettings((current) => ({ ...current, [key]: value }));
  }

  async function savePreferences(keys: Array<keyof Preferences>, label: string) {
    setSaving(label);
    setNotice("");
    const values = Object.fromEntries(
      keys.map((key) => [key, preferences[key]]),
    );
    const { error } = await supabase.from("user_preferences").upsert(
      { user_id: data.userId, ...values },
      { onConflict: "user_id" },
    );
    if (!error && keys.some(key => key === "ai_workspace_history_enabled" || key === "ai_history_retention_days")) window.dispatchEvent(new Event("oxyyra:chats-changed"));
    setSaving("");
    setNotice(
      error
        ? "Oxyyra could not save those settings."
        : `${label} settings saved.`,
    );
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSaving("Profile");
    setNotice("");
    const displayName = profile.displayName.trim();
    const avatarUrl = profile.avatarUrl.trim();
    const [{ error: profileError }, { error: timezoneError }] =
      await Promise.all([
        supabase
          .from("user_profiles")
          .update({
            display_name: displayName,
            avatar_url: avatarUrl || null,
          })
          .eq("id", data.userId),
        supabase.from("user_preferences").upsert(
          { user_id: data.userId, timezone: preferences.timezone },
          { onConflict: "user_id" },
        ),
      ]);

    let emailError = null;
    if (profile.email.trim().toLocaleLowerCase() !== data.email.toLocaleLowerCase()) {
      const result = await supabase.auth.updateUser({
        email: profile.email.trim(),
      });
      emailError = result.error;
    }
    setSaving("");
    setNotice(
      profileError || timezoneError || emailError
        ? "Oxyyra could not update every profile field."
        : profile.email.trim().toLocaleLowerCase() !==
            data.email.toLocaleLowerCase()
          ? "Profile saved. Confirm the email change from both email addresses."
          : "Profile saved.",
    );
  }

  async function saveWorkspace(event: FormEvent) {
    event.preventDefault();
    if (!canManageWorkspace) return;
    setSaving("Workspace");
    setNotice("");
    const [nameResult, settingsResult] = await Promise.all([
      supabase
        .from("organizations")
        .update({ name: workspaceName.trim() })
        .eq("id", data.organizationId),
      supabase.from("organization_settings").upsert(
        {
          organization_id: data.organizationId,
          ...organizationSettings,
        },
        { onConflict: "organization_id" },
      ),
    ]);
    setSaving("");
    setNotice(
      nameResult.error || settingsResult.error
        ? "Oxyyra could not save the workspace settings."
        : "Workspace settings saved.",
    );
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmationValue = String(form.get("confirmPassword") ?? "");
    if (newPassword.length < 8 || newPassword !== confirmationValue) {
      setNotice("New passwords must match and contain at least 8 characters.");
      return;
    }
    setSaving("Password");
    const { error: verificationError } =
      await supabase.auth.signInWithPassword({
        email: data.email,
        password: currentPassword,
      });
    if (verificationError) {
      setSaving("");
      setNotice("The current password is incorrect.");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSaving("");
    setNotice(error ? "Password update failed." : "Password updated securely.");
    if (!error) formElement.reset();
  }

  async function removeDevice(device: Device) {
    const { error } = await supabase
      .from("user_devices")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", device.id);
    if (error) {
      setNotice("That device could not be removed.");
      return;
    }
    if (device.device_key_hash === currentDeviceHash) {
      forgetCurrentDevice();
      setCurrentDeviceHash("");
    }
    setDevices((current) => current.filter((item) => item.id !== device.id));
    setNotice("Device removed.");
  }

  async function signOutOthers() {
    setSaving("Sessions");
    const { error } = await supabase.auth.signOut({ scope: "others" });
    setSaving("");
    setNotice(
      error
        ? "Other sessions could not be signed out."
        : "Other authenticated sessions were signed out.",
    );
  }

  async function exportData() {
    setSaving("Export");
    setNotice("");
    const [
      profileResult,
      preferencesResult,
      membershipsResult,
      conversationsResult,
      messagesResult,
      supportResult,
      usageResult,
    ] = await Promise.all([
      supabase.from("user_profiles").select("*").eq("id", data.userId),
      supabase.from("user_preferences").select("*").eq("user_id", data.userId),
      supabase
        .from("organization_members")
        .select("organization_id,role,status,joined_at,organizations(name)")
        .eq("user_id", data.userId),
      supabase
        .from("ai_conversations")
        .select("*")
        .eq("user_id", data.userId),
      supabase
        .from("ai_messages")
        .select("*,ai_conversations!inner(user_id)")
        .eq("ai_conversations.user_id", data.userId),
      supabase.from("support_tickets").select("*").eq("created_by", data.userId),
      supabase.from("ai_usage_events").select("*").eq("user_id", data.userId),
    ]);
    const payload = {
      exported_at: new Date().toISOString(),
      account_email: data.email,
      profile: profileResult.data ?? [],
      preferences: preferencesResult.data ?? [],
      memberships: membershipsResult.data ?? [],
      ai_conversations: conversationsResult.data ?? [],
      ai_messages: messagesResult.data ?? [],
      support_tickets: supportResult.data ?? [],
      ai_usage: usageResult.data ?? [],
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `oxyyra-data-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setSaving("");
    setNotice("Your Oxyyra data export was downloaded.");
  }

  function openDialog(next: ConfirmDialog) {
    setDialog(next);
    setConfirmation("");
    setPassword("");
    setTransferTarget("");
    setNotice("");
  }

  async function confirmDangerAction() {
    if (!dialog) return;
    setSaving("Danger");
    try {
      if (dialog === "clear_ai") {
        if (confirmation !== "CLEAR MY AI HISTORY") {
          throw new Error("confirmation_mismatch");
        }
        const { error } = await supabase
          .from("ai_conversations")
          .delete()
          .eq("user_id", data.userId);
        if (error) throw error;
        setNotice("Your AI Workspace history was cleared.");
        window.dispatchEvent(new Event("oxyyra:chats-changed"));
      } else if (dialog === "clear_moderation") {
        const { error } = await supabase.rpc(
          "clear_organization_moderation_history",
          {
            target_organization_id: data.organizationId,
            confirmation_name: confirmation,
          },
        );
        if (error) throw error;
        setNotice("The workspace moderation history was cleared.");
      } else if (dialog === "leave") {
        if (confirmation !== data.organizationName) {
          throw new Error("confirmation_mismatch");
        }
        const { error } = await supabase
          .from("organization_members")
          .delete()
          .eq("organization_id", data.organizationId)
          .eq("user_id", data.userId);
        if (error) throw error;
        window.location.assign("/onboarding");
        return;
      } else if (dialog === "transfer") {
        if (!transferTarget) throw new Error("target_member_required");
        const { error } = await supabase.rpc("transfer_workspace_ownership", {
          target_organization_id: data.organizationId,
          target_user_id: transferTarget,
          confirmation_name: confirmation,
        });
        if (error) throw error;
        setNotice("Workspace ownership transferred. Your role is now Admin.");
        window.setTimeout(() => window.location.reload(), 900);
      } else if (dialog === "delete_workspace") {
        const { error } = await supabase.rpc("delete_owned_workspace", {
          target_organization_id: data.organizationId,
          confirmation_name: confirmation,
        });
        if (error) throw error;
        window.location.assign("/onboarding");
        return;
      } else if (dialog === "delete_account") {
        const { data: result, error } = await supabase.functions.invoke<{
          ok?: boolean;
          error?: string;
        }>("settings-account", {
          body: {
            action: "delete_account",
            password,
            confirmation,
          },
        });
        if (error || !result?.ok) {
          throw new Error(result?.error || "account_delete_failed");
        }
        window.location.assign("/login");
        return;
      }
      setDialog(null);
    } catch (error) {
      const detail = formatError(error);
      setNotice(
        detail.includes("cancel paid subscription")
          ? "Cancel the paid subscription before deleting this workspace."
          : detail.includes("transfer workspace first")
            ? "Transfer or delete every owned team workspace first."
            : detail.includes("password incorrect")
              ? "The password is incorrect."
              : detail.includes("confirmation")
                ? "The confirmation text does not match."
                : "Oxyyra could not complete that permanent action.",
      );
    } finally {
      setSaving("");
    }
  }

  const otherMembers = members.filter(
    (member) => member.user_id !== data.userId,
  );

  return (
    <main className="app-shell settings-shell">
      <MobileDashboardMenu />
      <aside className="sidebar">
        <div className="brand">
          <img src="/oxyyra-mark.svg" alt="" />
          <strong>Oxyyra</strong>
          <span className="product-pill">Chat</span>
        </div>
        <SidebarIdentityMenu workspace initials={data.organizationInitials} name={data.organizationName} detail="Primary workspace" />
        
        <SearchButton />
        <nav>
          <div className="nav-group">
            <p>Workspace</p>
            <Link className="nav-item" href="/">
              <LayoutDashboard size={17} />
              <span>Overview</span>
            </Link>
            <Link className="nav-item" href="/workspace">
              <Sparkles size={17} />
              <span>AI workspace</span>
            </Link>
            <Link className="nav-item" href="/history">
              <MessageSquareText size={17} />
              <span>Reply history</span>
            </Link>
          </div>
          <SidebarRecentChats />
        </nav>
        <div className="sidebar-bottom">
          <SidebarSupportLink />
          <SidebarIdentityMenu initials={data.initials} name={data.displayName} detail={data.roleLabel} adminAccess={data.adminAccess} />
        </div>
      </aside>

      <section className="main-panel settings-main">
        <header className={`topbar settings-topbar ${mobileSectionOpen ? "settings-topbar-detail" : ""}`}>
          <div className="breadcrumb">
            {mobileSectionOpen && <button type="button" className="settings-mobile-back" ref={mobileBackRef} onClick={showSettingsMenu}>
              <ArrowLeft size={16} aria-hidden="true" /> All settings
            </button>}
            <Settings className="settings-page-icon" size={15} />
            <span>/</span>
            <strong>Settings</strong>
          </div>
        </header>

        <div className="settings-content" ref={settingsContentRef}>
          {notice && <div className="settings-notice">{notice}</div>}

          <div className={`settings-layout ${mobileSectionOpen ? "settings-detail-open" : "settings-menu-open"}`}>
            <nav className="settings-section-nav" aria-label="Settings categories" ref={settingsMenuRef}>
              {sections.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    className={section === item.id ? "active" : ""}
                    key={item.id}
                    type="button"
                    data-section={item.id}
                    aria-controls="settings-detail"
                    onClick={() => openSection(item.id)}
                  >
                    <Icon size={16} />
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </span>
                    <ChevronRight className="settings-option-arrow" size={17} aria-hidden="true" />
                  </button>
                );
              })}
              <footer className="settings-mobile-footer">
                <Link href="/" className="settings-footer-brand"><img src="/oxyyra-mark.svg" alt="" width={23} height={23}/><strong>Oxyyra <span>Chat</span></strong></Link>
                <p>A little more you. In every reply.</p>
                <div><Link href="/privacy">Privacy policy</Link><Link href="/help">Help & support</Link></div>
              </footer>
            </nav>

            <section className={`settings-panel ${section === "ai" ? "settings-ai-panel" : "settings-standard-panel"}`} id="settings-detail">
              {loading ? (
                <div className="settings-loading">
                  <i />
                  <span>Loading secure settings…</span>
                </div>
              ) : section === "profile" ? (
                <>
                  <div className="settings-panel-heading">
                    <span><UserRound size={18} /></span>
                    <div>
                      <h2>Profile</h2>
                      <p>Your identity and sign-in email.</p>
                    </div>
                  </div>
                  <form className="settings-form" onSubmit={saveProfile}>
                    <div className="settings-avatar-preview">
                      {profile.avatarUrl ? (
                        <img src={profile.avatarUrl} alt="" />
                      ) : (
                        <span>{data.initials}</span>
                      )}
                      <div>
                        <strong>{profile.displayName || data.displayName}</strong>
                        <small>{data.roleLabel}</small>
                      </div>
                    </div>
                    <label>
                      <span className="settings-field-label">Display name</span>
                      <input
                        value={profile.displayName}
                        minLength={2}
                        maxLength={100}
                        onChange={(event) =>
                          setProfile((current) => ({
                            ...current,
                            displayName: event.target.value,
                          }))
                        }
                        required
                      />
                    </label>
                    <label>
                      <span className="settings-field-label">Account email</span>
                      <input
                        type="email"
                        value={profile.email}
                        onChange={(event) =>
                          setProfile((current) => ({
                            ...current,
                            email: event.target.value,
                          }))
                        }
                        required
                      />
                      <small>Email changes require confirmation.</small>
                    </label>
                    <label>
                      <span className="settings-field-label">Avatar image URL</span>
                      <input
                        type="url"
                        value={profile.avatarUrl}
                        placeholder="https://example.com/profile.jpg"
                        onChange={(event) =>
                          setProfile((current) => ({
                            ...current,
                            avatarUrl: event.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      <span className="settings-field-label">Time zone</span>
                      <SettingsSelect label="Time zone"
                        value={preferences.timezone}
                        onChange={(value) =>
                          updatePreference("timezone", value)
                        }
                      >
                        <option value="Africa/Nairobi">Africa/Nairobi</option>
                        <option value="UTC">UTC</option>
                        <option value="Europe/London">Europe/London</option>
                        <option value="America/New_York">America/New York</option>
                        <option value="America/Los_Angeles">America/Los Angeles</option>
                        <option value="Asia/Dubai">Asia/Dubai</option>
                      </SettingsSelect>
                    </label>
                    <button type="submit" disabled={saving === "Profile"}>
                      {saving === "Profile" ? "Saving…" : "Save profile"}
                    </button>
                  </form>
                </>
              ) : section === "ai" ? (
                <AiReplySettings userId={data.userId} onDirtyChange={setAiDirty} />
              ) : section === "extension" ? (
                <>
                  <div className="settings-panel-heading">
                    <span><MonitorSmartphone size={18} /></span>
                    <div><h2>Extension preferences</h2><p>Controls shared with the signed-in browser extension.</p></div>
                  </div>
                  <div className="settings-grid-fields">
                    <label><span className="settings-field-label">Detection mode</span>
                      <SettingsSelect label="Detection mode" value={preferences.detection_mode} onChange={(value) => updatePreference("detection_mode", value as Preferences["detection_mode"])}>
                        <option value="auto">Automatic</option><option value="manual">Manual</option>
                      </SettingsSelect>
                    </label>
                    <label><span className="settings-field-label">Default platform</span>
                      <SettingsSelect label="Default platform" value={preferences.default_platform} onChange={(value) => updatePreference("default_platform", value)}>
                        <option value="whatsapp-web">WhatsApp Web</option><option value="ai-workspace">AI Workspace</option>
                      </SettingsSelect>
                    </label>
                  </div>
                  <div className="settings-rows">
                    <SettingRow title="Pause monitoring" description="Stop automatic conversation detection until resumed.">
                      <Toggle checked={preferences.monitoring_paused} onChange={(value) => updatePreference("monitoring_paused", value)} />
                    </SettingRow>
                    <SettingRow title="Open side panel from extension icon" description="Keep Oxyyra configured as a Chrome side panel.">
                      <Toggle checked={preferences.auto_open_side_panel} onChange={(value) => updatePreference("auto_open_side_panel", value)} />
                    </SettingRow>
                    <SettingRow title="Incoming-message notifications" description="Prepare this preference for browser notifications when permission is enabled.">
                      <Toggle checked={preferences.incoming_message_notifications} onChange={(value) => updatePreference("incoming_message_notifications", value)} />
                    </SettingRow>
                    <SettingRow title="Automatic sending" description="Oxyyra always requires human review and never presses Send.">
                      <span className="settings-locked"><LockKeyhole size={13} /> Always off</span>
                    </SettingRow>
                  </div>
                  <button className="settings-save-button" onClick={() => void savePreferences(["detection_mode","monitoring_paused","auto_open_side_panel","incoming_message_notifications","default_platform"], "Extension")}>
                    {saving === "Extension" ? "Saving…" : "Save extension preferences"}
                  </button>
                </>
              ) : section === "workspace" ? (
                <>
                  <div className="settings-panel-heading">
                    <span><Globe2 size={18} /></span>
                    <div><h2>Workspace settings</h2><p>Shared defaults for every member.</p></div>
                  </div>
                  {!canManageWorkspace && <div className="settings-permission-note">Only an Owner or Admin can edit workspace-wide settings.</div>}
                  <form className="settings-form" onSubmit={saveWorkspace}>
                    <label><span className="settings-field-label">Workspace name</span>
                      <input value={workspaceName} minLength={2} maxLength={100} disabled={!canManageWorkspace} onChange={(e) => setWorkspaceName(e.target.value)} required />
                    </label>
                    <div className="settings-grid-fields">
                      <label><span className="settings-field-label">Workspace time zone</span>
                        <SettingsSelect label="Workspace time zone" value={organizationSettings.timezone} disabled={!canManageWorkspace} onChange={(value) => updateOrganization("timezone", value)}>
                          <option value="Africa/Nairobi">Africa/Nairobi</option><option value="UTC">UTC</option><option value="Europe/London">Europe/London</option><option value="America/New_York">America/New York</option>
                        </SettingsSelect>
                      </label>
                      <label><span className="settings-field-label">Shared language</span>
                        <SettingsSelect label="Shared language" value={organizationSettings.default_language} disabled={!canManageWorkspace} onChange={(value) => updateOrganization("default_language", value)}>
                          <option>English</option><option>Swahili</option><option>French</option><option>Spanish</option>
                        </SettingsSelect>
                      </label>
                      <label><span className="settings-field-label">Shared default tone</span>
                        <SettingsSelect label="Shared default tone" value={organizationSettings.default_reply_tone} disabled={!canManageWorkspace} onChange={(value) => updateOrganization("default_reply_tone", value as OrganizationSettings["default_reply_tone"])}>
                          <option value="context_aware">Context-aware</option><option value="warm">Warm</option><option value="direct">Direct</option><option value="playful">Playful</option>
                        </SettingsSelect>
                      </label>
                      <label><span className="settings-field-label">Moderation history retention</span>
                        <SettingsSelect label="Moderation history retention" value={organizationSettings.moderation_history_retention_days} disabled={!canManageWorkspace} onChange={(value) => updateOrganization("moderation_history_retention_days", Number(value) as OrganizationSettings["moderation_history_retention_days"])}>
                          <option value={30}>30 days</option><option value={90}>90 days</option><option value={180}>180 days</option><option value={365}>365 days</option>
                        </SettingsSelect>
                      </label>
                    </div>
                    <div className="settings-link-row">
                      <Link href="/team"><Users size={14} /> Manage team members</Link>
                      <Link href="/billing"><CreditCard size={14} /> Manage subscription</Link>
                    </div>
                    <button type="submit" disabled={!canManageWorkspace || saving === "Workspace"}>{saving === "Workspace" ? "Saving…" : "Save workspace"}</button>
                  </form>
                </>
              ) : section === "notifications" ? (
                <>
                  <div className="settings-panel-heading">
                    <span><Bell size={18} /></span>
                    <div><h2>Notifications</h2><p>Choose optional product and workspace updates.</p></div>
                  </div>
                  <div className="settings-rows">
                    <SettingRow title="70% usage warning" description="Early warning before the workspace approaches its action limit."><Toggle checked={preferences.notify_usage_70} onChange={(v) => updatePreference("notify_usage_70", v)} /></SettingRow>
                    <SettingRow title="90% usage warning" description="Urgent warning when very few actions remain."><Toggle checked={preferences.notify_usage_90} onChange={(v) => updatePreference("notify_usage_90", v)} /></SettingRow>
                    <SettingRow title="100% usage notice" description="Required notice when generation is paused by the hard limit."><Toggle checked={preferences.notify_usage_100} onChange={(v) => updatePreference("notify_usage_100", v)} disabled /></SettingRow>
                    <SettingRow title="Billing notices" description="Required payment, renewal, and failed-payment messages."><Toggle checked={preferences.notify_billing} onChange={(v) => updatePreference("notify_billing", v)} disabled /></SettingRow>
                    <SettingRow title="Team updates" description="Invitations, removals, and role changes."><Toggle checked={preferences.notify_team} onChange={(v) => updatePreference("notify_team", v)} /></SettingRow>
                    <SettingRow title="Support updates" description="Replies and status changes for your support requests."><Toggle checked={preferences.notify_support} onChange={(v) => updatePreference("notify_support", v)} /></SettingRow>
                    <SettingRow title="Product announcements" description="Optional Oxyyra releases and feature news."><Toggle checked={preferences.notify_product} onChange={(v) => updatePreference("notify_product", v)} /></SettingRow>
                    <SettingRow title="Weekly usage summary" description="A weekly overview when email delivery is connected."><Toggle checked={preferences.weekly_usage_digest} onChange={(v) => updatePreference("weekly_usage_digest", v)} /></SettingRow>
                  </div>
                  <button className="settings-save-button" onClick={() => void savePreferences(["notify_usage_70","notify_usage_90","notify_usage_100","notify_billing","notify_team","notify_support","notify_product","weekly_usage_digest"], "Notification")}>Save notifications</button>
                  <MarketingPreference/>
                </>
              ) : section === "security" ? (
                <>
                  <div className="settings-panel-heading">
                    <span><ShieldCheck size={18} /></span>
                    <div><h2>Security and devices</h2><p>Protect your login and registered browsers.</p></div>
                  </div>
                  <form className="settings-password-form" onSubmit={changePassword}>
                    <h3><KeyRound size={15} /> Change password</h3>
                    <label><span className="settings-field-label">Current password</span><input name="currentPassword" type="password" autoComplete="current-password" required /></label>
                    <label><span className="settings-field-label">New password</span><input name="newPassword" type="password" autoComplete="new-password" minLength={8} required /></label>
                    <label><span className="settings-field-label">Confirm new password</span><input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required /></label>
                    <button disabled={saving === "Password"} type="submit">Update password</button>
                  </form>
                  <div className="settings-device-section">
                    <header><div><h3>Active devices</h3><p>Remove any browser you no longer recognize or use.</p></div><button onClick={() => void signOutOthers()} disabled={saving === "Sessions"}>Sign out other sessions</button></header>
                    {devices.length === 0 ? <div className="settings-empty">Devices appear after their first AI action.</div> : devices.map((device) => (
                      <article key={device.id}>
                        <span><Laptop size={16} /></span>
                        <div><strong>{device.label}{device.device_key_hash === currentDeviceHash ? " · This device" : ""}</strong><small>Last used {new Date(device.last_seen_at).toLocaleString()}</small></div>
                        <button onClick={() => void removeDevice(device)}><Trash2 size={13} /> Remove</button>
                      </article>
                    ))}
                  </div>
                  <div className="settings-coming">
                    <LockKeyhole size={17} /><div><strong>Two-factor authentication</strong><small>Coming with the dedicated MFA sign-in challenge, recovery flow, and production auth hardening.</small></div><b>Planned</b>
                  </div>
                </>
              ) : section === "privacy" ? (
                <>
                  <div className="settings-panel-heading">
                    <span><Database size={18} /></span>
                    <div><h2>Privacy and data</h2><p>Control personal history and download your information.</p></div>
                  </div>
                  <div className="settings-grid-fields">
                    <label><span className="settings-field-label">AI Workspace retention</span>
                      <SettingsSelect label="AI Workspace retention" value={preferences.ai_history_retention_days} onChange={(value) => updatePreference("ai_history_retention_days", Number(value) as Preferences["ai_history_retention_days"])}>
                        <option value={30}>30 days</option><option value={90}>90 days</option><option value={180}>180 days</option><option value={365}>365 days</option>
                      </SettingsSelect>
                    </label>
                  </div>
                  <div className="settings-rows">
                    <SettingRow title="Save AI Workspace history" description="Keep conversations available across sessions and in Reply history."><Toggle checked={preferences.ai_workspace_history_enabled} onChange={(v) => updatePreference("ai_workspace_history_enabled", v)} /></SettingRow>
                    <SettingRow title="Automatic sending" description="Oxyyra never sends messages automatically. This protection cannot be disabled."><span className="settings-locked"><LockKeyhole size={13} /> Always off</span></SettingRow>
                  </div>
                  <div className="settings-privacy-actions">
                    <button onClick={() => void savePreferences(["ai_workspace_history_enabled","ai_history_retention_days"], "Privacy")}>Save privacy settings</button>
                    <SettingRow title="Download your data" description="Export your account preferences and conversation records."><button onClick={() => void exportData()} disabled={saving === "Export"}><Download size={14} /> Download my data</button></SettingRow>
                    <SettingRow title="Clear personal history" description="Remove your saved AI Workspace conversations."><button onClick={() => openDialog("clear_ai")}><Trash2 size={14} /> Clear my AI history</button></SettingRow>
                    {canManageWorkspace && <SettingRow title="Clear workspace history" description="Remove shared moderation records. A confirmation is required."><button onClick={() => openDialog("clear_moderation")}><Trash2 size={14} /> Clear workspace history</button></SettingRow>}
                  </div>
                </>
              ) : (
                <>
                  <div className="settings-panel-heading danger">
                    <span><Trash2 size={18} /></span>
                    <div><h2>Danger zone</h2><p>Permanent actions that cannot be undone.</p></div>
                  </div>
                  <div className="danger-actions">
                    {!isOwner && <article><div><strong>Leave workspace</strong><small>Remove your access to {data.organizationName}.</small></div><button onClick={() => openDialog("leave")}>Leave workspace</button></article>}
                    {isOwner && otherMembers.length > 0 && <article><div><strong>Transfer ownership</strong><small>Make another active member the workspace owner.</small></div><button onClick={() => openDialog("transfer")}>Transfer</button></article>}
                    {isOwner && <article><div><strong>Delete workspace</strong><small>Delete members, histories, settings, and workspace data. Paid subscriptions must be cancelled first.</small></div><button onClick={() => openDialog("delete_workspace")}>Delete workspace</button></article>}
                    <article><div><strong>Delete personal account</strong><small>Delete your authentication account and personal Oxyyra data. Team ownership must be handled first.</small></div><button onClick={() => openDialog("delete_account")}>Delete account</button></article>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      </section>

      {dialog && (
        <div className="settings-dialog-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
          <section className="settings-dialog">
            <header><div><span><Trash2 size={17} /></span><div><h2>Confirm permanent action</h2><p>This action may not be reversible.</p></div></div><button onClick={() => setDialog(null)}><X size={16} /></button></header>
            {dialog === "transfer" && (
              <label>New owner
                <SettingsSelect label="New owner" value={transferTarget} onChange={setTransferTarget}>
                  <option value="">Choose an active member</option>
                  {otherMembers.map((member) => <option key={member.user_id} value={member.user_id}>{member.invited_email || member.user_id.slice(0, 8)} · {member.role}</option>)}
                </SettingsSelect>
              </label>
            )}
            <label>
              {dialog === "clear_ai"
                ? "Type CLEAR MY AI HISTORY"
                : dialog === "delete_account"
                  ? "Type DELETE MY ACCOUNT"
                  : `Type ${data.organizationName}`}
              <input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoFocus />
            </label>
            {dialog === "delete_account" && <label>Current password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
            <button className="settings-danger-confirm" disabled={saving === "Danger"} onClick={() => void confirmDangerAction()}>{saving === "Danger" ? "Working…" : "Confirm action"}</button>
          </section>
        </div>
      )}
    </main>
  );
}
