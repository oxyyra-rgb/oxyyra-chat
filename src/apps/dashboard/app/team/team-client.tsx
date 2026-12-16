"use client";

import { Check, Copy, LayoutDashboard, Link2, Mail, MessageSquareText, Sparkles, Trash2, UserPlus, Users, X } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import MobileDashboardMenu from "../mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "../sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "../sidebar-recent-chats";
import SettingsSelect from "../settings/settings-select";

type TeamMember = {
  user_id: string;
  role: "owner" | "admin" | "moderator" | "viewer";
  status: string;
  invited_email: string | null;
  joined_at: string | null;
};

type Invitation = {
  id: string;
  email: string;
  role: string;
  expires_at: string;
  created_at: string;
};

type PlanState = {
  name: string;
  includedSeats: number;
  additionalSeats: number;
  status: string;
};

export type TeamUser = {
  userId: string;
  email: string;
  organizationId: string;
  displayName: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
  role: string;
  roleLabel: string;
  adminAccess?: boolean;
};

function firstRecord(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) {
    return value[0] && typeof value[0] === "object"
      ? (value[0] as Record<string, unknown>)
      : null;
  }
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

export default function TeamClient({ data }: { data: TeamUser }) {
  const supabase = useMemo(() => createClient(), []);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [plan, setPlan] = useState<PlanState>({
    name: "Trial",
    includedSeats: 1,
    additionalSeats: 0,
    status: "trialing",
  });
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [notice, setNotice] = useState("");
  const [inviteRole, setInviteRole] = useState("moderator");
  const canManage = data.role === "owner" || data.role === "admin";
  const seatLimit = plan.includedSeats + plan.additionalSeats;

  async function loadTeam() {
    setLoading(true);
    const [memberResult, inviteResult, subscriptionResult] = await Promise.all([
      supabase
        .from("organization_members")
        .select("user_id,role,status,invited_email,joined_at")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: true }),
      canManage
        ? supabase
            .from("team_invitations")
            .select("id,email,role,expires_at,created_at")
            .eq("organization_id", data.organizationId)
            .is("accepted_at", null)
            .is("revoked_at", null)
            .gt("expires_at", new Date().toISOString())
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from("organization_subscriptions")
        .select(
          "status,additional_seats,subscription_plans(name,included_seats)",
        )
        .eq("organization_id", data.organizationId)
        .maybeSingle(),
    ]);

    setMembers((memberResult.data ?? []) as TeamMember[]);
    setInvitations((inviteResult.data ?? []) as Invitation[]);
    if (subscriptionResult.data) {
      const selectedPlan = firstRecord(
        subscriptionResult.data.subscription_plans,
      );
      setPlan({
        name:
          typeof selectedPlan?.name === "string" ? selectedPlan.name : "Trial",
        includedSeats:
          typeof selectedPlan?.included_seats === "number"
            ? selectedPlan.included_seats
            : 1,
        additionalSeats: subscriptionResult.data.additional_seats ?? 0,
        status: subscriptionResult.data.status,
      });
    }
    if (memberResult.error || subscriptionResult.error) {
      setNotice(
        "Team billing data is not ready. Apply the billing and teams migration, then refresh.",
      );
    }
    setLoading(false);
  }

  useEffect(() => {
    void loadTeam();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviting(true);
    setNotice("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const role = inviteRole;

    const { data: result, error } = await supabase.functions.invoke<{
      token?: string;
      error?: string;
    }>("team-members", {
      body: { action: "create_invite", email, role },
    });

    if (error || !result?.token) {
      const code = result?.error;
      setNotice(
        code === "team_plan_required"
          ? "Team invitations require an active Team plan."
          : code === "seat_limit_reached"
            ? "Every available team seat is already assigned or invited."
            : "Oxyyra could not create this invitation.",
      );
    } else {
      setInviteLink(
        `${window.location.origin}/team/accept?token=${encodeURIComponent(
          result.token,
        )}`,
      );
      await loadTeam();
    }
    setInviting(false);
  }

  async function revokeInvitation(invitationId: string) {
    await supabase.functions.invoke("team-members", {
      body: { action: "revoke_invite", invitationId },
    });
    await loadTeam();
  }

  async function removeMember(member: TeamMember) {
    if (
      !window.confirm(
        `Remove ${member.invited_email ?? "this member"} from the workspace?`,
      )
    ) {
      return;
    }
    await supabase.functions.invoke("team-members", {
      body: { action: "remove_member", memberId: member.user_id },
    });
    await loadTeam();
  }

  return (
    <main className="app-shell management-shell">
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

      <section className="main-panel management-main">
        <header className="topbar">
          <div className="breadcrumb">
            <Users size={15} />
            <span>/</span>
            <strong>Team members</strong>
          </div>
          {canManage && (
            <button
              className="primary-button"
              onClick={() => {
                setInviteOpen(true);
                setInviteLink("");
                setNotice("");
              }}
            >
              <UserPlus size={15} /> Invite member
            </button>
          )}
        </header>

        <div className="management-content">
          <div className="management-heading">
            <div>
              <p className="eyebrow">WORKSPACE ACCESS</p>
              <h1>Team members</h1>
              <p>
                Give every moderator their own account—never share one login.
              </p>
            </div>
            <div className="seat-meter">
              <span>
                <strong>{members.length + invitations.length}</strong> /{" "}
                {seatLimit} seats
              </span>
              <i>
                <b
                  style={{
                    width: `${Math.min(
                      100,
                      ((members.length + invitations.length) /
                        Math.max(1, seatLimit)) *
                        100,
                    )}%`,
                  }}
                />
              </i>
              <small>{plan.name} plan</small>
            </div>
          </div>

          {notice && <div className="management-notice">{notice}</div>}

          <section className="team-list">
            <header>
              <span>Member</span>
              <span>Role</span>
              <span>Status</span>
              <span>Joined</span>
              <span />
            </header>
            {loading ? (
              <div className="management-empty">Loading team…</div>
            ) : (
              members.map((member) => {
                const isCurrent = member.user_id === data.userId;
                const email = isCurrent
                  ? data.email
                  : member.invited_email || "Team member";
                return (
                  <article key={member.user_id}>
                    <div>
                      <span className="team-avatar">
                        {isCurrent
                          ? data.initials
                          : email.slice(0, 2).toUpperCase()}
                      </span>
                      <span>
                        <strong>
                          {isCurrent ? data.displayName : email.split("@")[0]}
                        </strong>
                        <small>{email}</small>
                      </span>
                    </div>
                    <span className="team-role">{member.role}</span>
                    <span className="team-status">
                      <i /> {member.status}
                    </span>
                    <time>
                      {member.joined_at
                        ? new Date(member.joined_at).toLocaleDateString()
                        : "—"}
                    </time>
                    <span>
                      {canManage &&
                        !isCurrent &&
                        member.role !== "owner" && (
                          <button
                            title="Remove member"
                            onClick={() => void removeMember(member)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                    </span>
                  </article>
                );
              })
            )}
          </section>

          {invitations.length > 0 && (
            <section className="pending-invites">
              <div>
                <p className="eyebrow">PENDING INVITATIONS</p>
                <h2>Waiting to join</h2>
              </div>
              {invitations.map((invitation) => (
                <article key={invitation.id}>
                  <Mail size={15} />
                  <span>
                    <strong>{invitation.email}</strong>
                    <small>
                      {invitation.role} · expires{" "}
                      {new Date(invitation.expires_at).toLocaleDateString()}
                    </small>
                  </span>
                  <button
                    onClick={() => void revokeInvitation(invitation.id)}
                  >
                    Revoke
                  </button>
                </article>
              ))}
            </section>
          )}
        </div>
      </section>

      {inviteOpen && (
        <div
          className="management-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setInviteOpen(false);
          }}
        >
          <section className="invite-dialog">
            <header>
              <div>
                <span>
                  <UserPlus size={17} />
                </span>
                <div>
                  <h2>Invite a team member</h2>
                  <p>They will use their own email and password.</p>
                </div>
              </div>
              <button onClick={() => setInviteOpen(false)}>
                <X size={17} />
              </button>
            </header>

            {inviteLink ? (
              <div className="invite-success">
                <span>
                  <Check size={20} />
                </span>
                <h3>Invitation link created</h3>
                <p>
                  Send this private link to the invited person. It expires in
                  seven days.
                </p>
                <label>
                  <Link2 size={14} />
                  <input value={inviteLink} readOnly />
                  <button
                    onClick={() => navigator.clipboard.writeText(inviteLink)}
                  >
                    <Copy size={14} /> Copy
                  </button>
                </label>
              </div>
            ) : (
              <form onSubmit={createInvitation}>
                <label>
                  Email address
                  <input
                    name="email"
                    type="email"
                    placeholder="moderator@company.com"
                    required
                  />
                </label>
                <label>
                  Role
                  <SettingsSelect label="Invitation role" value={inviteRole} onChange={setInviteRole} disabled={inviting}>
                    <option value="moderator">Moderator</option>
                    <option value="viewer">Viewer</option>
                  </SettingsSelect>
                </label>
                {notice && <div className="invite-error">{notice}</div>}
                <button type="submit" disabled={inviting}>
                  {inviting ? "Creating invitation…" : "Create invite link"}
                </button>
                {plan.includedSeats <= 1 && (
                  <Link href="/billing">
                    Upgrade to Team to invite members
                  </Link>
                )}
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
