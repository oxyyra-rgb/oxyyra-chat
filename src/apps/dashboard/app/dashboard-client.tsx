"use client";

import { Activity, ArrowUpRight, BarChart3, FileText, Gauge, LayoutDashboard, MessageSquareText, Sparkles, Users, WandSparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import MobileDashboardMenu from "./mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "./sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "./sidebar-recent-chats";
import { createClient } from "../lib/supabase/client";
import SettingsSelect from "./settings/settings-select";
import ExtensionOnboardingBanner from "./extension-onboarding-banner";
import { extensionConnectionStatus } from "../lib/extension-connection-status";
import {useAiCredits} from "./ai-credits";
import {LowCreditUpgrade} from "./credit-upgrade";

type NavItem = {
  label: string;
  icon: typeof LayoutDashboard;
  active?: boolean;
  href?: string;
};

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", icon: LayoutDashboard, active: true, href: "/" },
      { label: "AI workspace", icon: Sparkles, href: "/workspace" },
      { label: "Reply history", icon: MessageSquareText, href: "/history" },
    ],
  },
];

type ActivityData = { days: {day:string;generated:number;inserted:number;workspace:number}[]; recent: {id:string;status:string;created_at:string;preview:string;customer?:string;platform?:string;reply?:string}[]; replyCount:number;acceptanceRate:number;monthlyUsage:number;actionLimit:number;teamCount:number };

export type DashboardData = {
  userId: string;
  organizationId: string | null;
  adminAccess?: boolean;
  displayName: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
  roleLabel: string;
  replyCount: number;
  acceptanceRate: number;
  monthlyUsage: number;
  teamCount: number;
  extensionConnected: boolean;
  extensionLastSeen: string | null;
  extensionSetupComplete?: boolean | null;
  trainingExampleCount: number;
  voiceConfigured: boolean;
};

export default function DashboardClient({ data }: { data: DashboardData }) {
  const {balance,subscribe}=useAiCredits();
  const [activity, setActivity] = useState<ActivityData | null>(null);
  const [activityError, setActivityError] = useState("");
  const [activityLoading, setActivityLoading] = useState(true);
  const [range, setRange] = useState("Last 7 days");
  const [extensionConnected, setExtensionConnected] = useState(
    data.extensionConnected,
  );
  const [extensionInstalled, setExtensionInstalled] = useState(false);
  const [extensionSetupComplete, setExtensionSetupComplete] = useState<boolean | null>(
    data.extensionSetupComplete === undefined ? data.extensionConnected || null : data.extensionSetupComplete,
  );
  useEffect(() => {
    let canceled = false;
    async function load() {
      if (!data.organizationId) { setActivityLoading(false); setActivityError("Create a workspace to view activity."); return; }
      const {data: result,error} = await createClient().rpc("dashboard_activity", {p_org:data.organizationId,p_range:range === "This month" ? "month" : "week",p_timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"});
      const activityResult=result as ActivityData | null;
      if (!error && activityResult?.recent.length) {
        const {data:details,error:detailError}=await createClient().from("reply_generations").select("id,conversations(customer_label,platform),reply_suggestions(position,suggestion_text),moderator_feedback(action,final_reply,original_suggestion,created_at)").eq("organization_id",data.organizationId).in("id",activityResult.recent.map(item=>item.id));
        if(!detailError){activityResult.recent=activityResult.recent.map(item=>{
          const detail=details?.find(row=>row.id===item.id);
          const conversation=Array.isArray(detail?.conversations)?detail.conversations[0]:detail?.conversations;
          const suggestion=detail?.reply_suggestions?.find(row=>row.position===1);
          const inserted=detail?.moderator_feedback?.filter(row=>row.action==="inserted").sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
          return {...item,customer:conversation?.customer_label||undefined,platform:conversation?.platform||undefined,reply:inserted?.final_reply||inserted?.original_suggestion||suggestion?.suggestion_text||undefined};
        });}
      }
      if (canceled) return;
      setActivityLoading(false);
      if (error) setActivityError("Activity could not be loaded. Please refresh or try again shortly.");
      else { setActivity(result as ActivityData); setActivityError(""); }
    }
    setActivityLoading(true); void load();
    const interval = window.setInterval(() => { if (!document.hidden) void load(); },30000);
    return () => {canceled=true;window.clearInterval(interval);};
  }, [data.organizationId,range]);
  const maxActivity = Math.max(1,...(activity?.days.flatMap(day => [day.generated,day.inserted,day.workspace]) ?? []));
  const stats = activity ?? {...data,actionLimit:25};

  useEffect(() => {
    let active = true;
    let sequence = 0;
    let setupConfirmed = data.extensionSetupComplete === true || data.extensionConnected;
    const refreshConnection = async () => {
      const request = ++sequence;
      try {
        const client = createClient();
        const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
        const [live, history] = await Promise.all([
          client.from("extension_connections").select("status,last_seen_at")
            .eq("user_id", data.userId).eq("status", "connected").gte("last_seen_at", cutoff)
            .order("last_seen_at", { ascending: false }).limit(1).maybeSingle(),
          setupConfirmed ? Promise.resolve({ data: true, error: null })
            : client.from("extension_connections").select("status,last_seen_at")
              .eq("user_id", data.userId).order("last_seen_at", { ascending: false }).limit(1).maybeSingle(),
        ]);
        if (!active || request !== sequence) return;
        if (!live.error) setExtensionConnected(extensionConnectionStatus(live.data).connected);
        if ((!live.error && live.data) || (!history.error && history.data)) {
          setupConfirmed = true;
          setExtensionSetupComplete(true);
        } else if (!history.error) setExtensionSetupComplete(false);
      } catch { /* A failed check is not proof that the extension is missing. */ }
    };
    const listener = (
      event: MessageEvent<{
        source?: string;
        type?: string;
        connected?: boolean;
      }>,
    ) => {
      if (
        event.source !== window ||
        event.origin !== window.location.origin ||
        event.data?.source !== "oxyyra-extension" ||
        !["OXYYRA_EXTENSION_PRESENT", "OXYYRA_EXTENSION_CONNECTED"].includes(event.data.type ?? "")
      ) {
        return;
      }
      setExtensionInstalled(true);
      // Presence identifies this browser, not which account is signed in.
      // Confirm the current user's connection using the account-scoped query.
      if (!setupConfirmed || event.data.type === "OXYYRA_EXTENSION_CONNECTED") void refreshConnection();
    };

    const checkConnection = async () => {
      window.postMessage(
        { source: "oxyyra-website", type: "OXYYRA_EXTENSION_PING" },
        window.location.origin,
      );
      await refreshConnection();
    };

    window.addEventListener("message", listener);
    void checkConnection();
    const interval = window.setInterval(() => { if (!document.hidden) void checkConnection(); }, 15_000);
    const visible = () => { if (!document.hidden) void checkConnection(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("focus", visible);
    return () => {
      active = false;
      window.removeEventListener("message", listener);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("focus", visible);
    };
  }, [data.userId, data.extensionSetupComplete, data.extensionConnected]);

  const openExtension = () => {
    window.postMessage(
      { source: "oxyyra-website", type: "OXYYRA_OPEN_EXTENSION" },
      window.location.origin,
    );
  };

  return (
    <main className="app-shell">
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
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const content = (
                  <>
                    <Icon size={17} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.label === "Reply history" && data.replyCount > 0 && (
                      <b>{data.replyCount}</b>
                    )}
                  </>
                );

                return item.href ? (
                  <Link
                    className={`nav-item ${item.active ? "active" : ""}`}
                    href={item.href}
                    key={item.label}
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    className={`nav-item ${item.active ? "active" : ""}`}
                    key={item.label}
                  >
                    {content}
                  </button>
                );
              })}
            </div>
          ))}
          <SidebarRecentChats />
        </nav>

        <div className="sidebar-bottom">
          <SidebarSupportLink />
          <SidebarIdentityMenu initials={data.initials} name={data.displayName} detail={data.roleLabel} adminAccess={data.adminAccess} />
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">
            <LayoutDashboard size={15} />
            <span>/</span>
            <strong>Overview</strong>
          </div>
          <div className="topbar-actions">
            <span className={`live-status ${extensionConnected ? "" : "offline"}`}>
              <i /> {extensionConnected ? "Extension connected" : "Extension not connected"}
            </span>
            <SearchButton iconOnly />
          </div>
        </header>

        <div className="dashboard-content">
          {extensionSetupComplete === false && <ExtensionOnboardingBanner installed={extensionInstalled} />}
          {extensionSetupComplete === true && <LowCreditUpgrade balance={balance} onUpgrade={subscribe}/>}
          <div className="page-heading">
            <div>
              <p className="eyebrow">
                {new Intl.DateTimeFormat("en", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })
                  .format(new Date())
                  .toUpperCase()}
              </p>
              <h1>Welcome, {data.displayName}.</h1>
              <p>Your AI-assisted moderation workspace is ready.</p>
            </div>
            <div className="overview-range"><SettingsSelect label="Activity date range" value={range} onChange={setRange}><option>Last 7 days</option><option>This month</option></SettingsSelect></div>
          </div>

          <div className="metric-grid">
            <article className="metric-card accent-card">
              <div className="metric-top">
                <span className="metric-icon">
                  <Sparkles size={18} />
                </span>
                <span className="quiet-label">All time</span>
              </div>
              <strong>{stats.replyCount.toLocaleString()}</strong>
              <p>Replies generated</p>
              <div className="glow-field" />
            </article>
            <article className="metric-card">
              <div className="metric-top">
                <span className="metric-icon">
                  <Gauge size={18} />
                </span>
                <span className="quiet-label">Based on feedback</span>
              </div>
              <strong>{stats.acceptanceRate}%</strong>
              <p>Suggestion acceptance</p>
            </article>
            <article className="metric-card">
              <div className="metric-top">
                <span className="metric-icon">
                  <BarChart3 size={18} />
                </span>
                <span className="quiet-label">Billing period</span>
              </div>
              <strong>{stats.monthlyUsage.toLocaleString()}</strong>
              <p>AI actions · {stats.actionLimit.toLocaleString()} included</p>
              <div className="progress">
                <span style={{ width: `${Math.min(100,stats.monthlyUsage/Math.max(1,stats.actionLimit)*100)}%` }} />
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-top">
                <span className="metric-icon">
                  <Users size={18} />
                </span>
                <span className="quiet-label">Active members</span>
              </div>
              <strong>{stats.teamCount}</strong>
              <p>Workspace moderators</p>
              <div className="avatar-stack">
                <span>{data.initials}</span>
              </div>
            </article>
          </div>

          <div className="dashboard-grid">
            <article className="panel chart-panel">
              <div className="panel-heading">
                <div>
                  <span className="panel-icon">
                    <Activity size={17} />
                  </span>
                  <div>
                    <h2>Reply activity</h2>
                    <p>Reply sets, inserted replies and workspace answers</p>
                  </div>
                </div>
                <Link className="ghost-button" href="/history">
                  View report <ArrowUpRight size={14} />
                </Link>
              </div>
              <div className="chart-legend">
                <span>
                  <i className="generated" /> Generated
                </span>
                <span>
                  <i className="inserted" /> Inserted
                </span>
                <span><i className="workspace-generated" /> Workspace</span>
              </div>
              {activityError && <p className="overview-notice" role="alert">{activityError}</p>}
              <div className="bar-chart" aria-label="Daily AI activity" aria-busy={activityLoading}>
                {activity?.days.map((day) => (
                  <div className="bar-pair" key={day.day} title={`${day.day}: ${day.generated} generated, ${day.inserted} inserted, ${day.workspace} workspace`}>
                    <i style={{ height: `${day.generated/maxActivity*100}%` }} />
                    <i style={{ height: `${day.inserted/maxActivity*100}%` }} />
                    <i className="workspace-generated" style={{ height: `${day.workspace/maxActivity*100}%` }} />
                  </div>
                ))}
              </div>
              <div className="chart-labels">
                {activity?.days.filter((_,index,days)=>index===0 || index===days.length-1 || index % Math.max(1,Math.ceil(days.length/7))===0).map(day=><span key={day.day}>{new Date(`${day.day}T12:00:00`).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span>)}
              </div>
              {activity && <details className="overview-daily-counts"><summary>View daily counts</summary><table><thead><tr><th>Date</th><th>Generated</th><th>Inserted</th><th>Workspace</th></tr></thead><tbody>{activity.days.map(day=><tr key={day.day}><td>{day.day}</td><td>{day.generated}</td><td>{day.inserted}</td><td>{day.workspace}</td></tr>)}</tbody></table></details>}
            </article>

            <article className="panel setup-panel">
              <div className="setup-icon">
                <Sparkles size={22} />
              </div>
              <p className="eyebrow">GET MORE FROM OXYYRA</p>
              <h2>Train your AI voice</h2>
              <p>
                Add your personal voice and reply examples on top of
                Oxyyra&apos;s protected owner-trained knowledge.
              </p>
              <div className="setup-progress">
                <span
                  style={{
                    width: `${(Number(extensionConnected)+Number(data.voiceConfigured)+Number(data.trainingExampleCount>0))/3*100}%`,
                  }}
                />
              </div>
              <div className="setup-count">
                <span>Extension connection</span>
                <strong className={extensionConnected ? "connected" : ""}>
                  {extensionConnected ? "Connected" : "Not connected"}
                </strong>
              </div>
              <div className="setup-actions">
                {extensionConnected && extensionInstalled ? (
                  <button
                    className="light-button"
                    type="button"
                    onClick={openExtension}
                  >
                    Open extension <ArrowUpRight size={15} />
                  </button>
                ) : (
                  <Link className="light-button" href="/extension/connect">
                    Connect extension <ArrowUpRight size={15} />
                  </Link>
                )}
                <Link className="setup-train-link" href="/training">
                  <WandSparkles size={14} />
                  Train your AI
                  {data.trainingExampleCount > 0 && (
                    <b>{data.trainingExampleCount}</b>
                  )}
                </Link>
              </div>
            </article>
          </div>

          <article className="panel activity-panel">
            <div className="panel-heading">
              <div>
                <span className="panel-icon">
                  <FileText size={17} />
                </span>
                <div>
                  <h2>Recent reply activity</h2>
                  <p>Latest moderation suggestions across your team</p>
                </div>
              </div>
              <Link className="ghost-button" href="/history">
                View all <ArrowUpRight size={14} />
              </Link>
            </div>
            <div className="activity-table">
              <div className="table-header">
                <span>Customer</span>
                <span>Conversation</span>
                <span>AI suggestion</span>
                <span>Status</span>
                <span>Time</span>
              </div>
              {!activity?.recent.length ? <div className="activity-empty">
                <MessageSquareText size={20} />
                <strong>{activityLoading ? "Loading activity…" : activityError ? "Activity unavailable" : "No reply activity yet"}</strong>
                <span>Your generated and inserted suggestions will appear here.</span>
              </div> : activity.recent.map(item=><Link href="/history" key={item.id} className="overview-activity-row"><span title={item.preview}>{item.customer||item.preview}</span><span>{item.platform?.replaceAll("-"," ")||"Manual context"}</span><span title={item.reply}>{item.reply||"No saved suggestion"}</span><span>{item.status}</span><time>{new Date(item.created_at).toLocaleString()}</time></Link>)}
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
