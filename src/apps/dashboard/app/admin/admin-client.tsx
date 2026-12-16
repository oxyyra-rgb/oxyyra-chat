"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, CreditCard, LayoutDashboard, LockKeyhole, LogOut, Megaphone, Menu, Plus, Search, ShieldCheck, ShoppingBag, Sparkles, Upload, Users, X } from "lucide-react";
import { signOut } from "../auth-actions";
import SettingsSelect from "../settings/settings-select";
import DefaultEditor, { AdminToggle } from "./default-editor";
import type { AdminData, Campaign, Client, DefaultProfile, Overview, Purchase, Section, Subscription } from "./admin-types";
import type { AiSetup } from "../../lib/ai-setup";
import styles from "./admin.module.css";
import StoreFiles from "./store-manager";
import BillingControls from "./billing-controls";
import ClientLimits from "./client-limits";
import CashSubscription from "./cash-subscription";
import UsagePanel,{type UsageAccount} from "./usage-panel";
import EmailDeliveries from "./email-deliveries";
import EmailMarketing from "./email-marketing";
import Registrations from "./registrations";
import {Mail} from "lucide-react";
import CampaignTargets from "./campaign-targets";
import RevenueCards from "./revenue-cards";
import SupportInbox from "./support-inbox";
import {LifeBuoy} from "lucide-react";
import type {Ticket} from "../help/support-thread";
import {UnreadBadge,type SupportNotifications,type SupportNotice} from "../support-notifications";
const sections: { id: Section; label: string; icon: typeof Users }[] = [{ id: "overview", label: "Overview", icon: LayoutDashboard }, { id: "store", label: "AI Plugins", icon: Upload }, { id: "campaigns", label: "Campaigns", icon: Megaphone }, { id: "clients", label: "Clients", icon: Users }, { id: "subscriptions", label: "Subscriptions", icon: CreditCard }, { id: "purchases", label: "Purchases", icon: ShoppingBag }, { id: "default", label: "Default AI Plugin", icon: Sparkles }, { id: "security", label: "Security", icon: ShieldCheck }];
const newCampaign = (): Campaign => ({ title: "", message: "", image_path: "", button_label: "", button_url: "", audience: "all", enabled: false, starts_at: new Date().toISOString(), ends_at: null, priority: 0, revision: 0, screens:["*"] });
sections.splice(2,0,{id:"billing",label:"Billing & promotions",icon:CreditCard});
sections.splice(3,0,{id:"support",label:"Support inbox",icon:LifeBuoy});
sections.splice(4,0,{id:"emails",label:"Email delivery",icon:Mail});
sections.splice(5,0,{id:"marketing",label:"Email marketing",icon:Megaphone});
sections.splice(sections.findIndex(item=>item.id==="clients"),0,{id:"registrations",label:"New registrations",icon:Users});
sections.splice(sections.findIndex(item=>item.id==="clients")+1,0,{id:"usage",label:"AI usage",icon:Sparkles});
const date = (value?: string | null) => value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
const ADMIN_IDLE_MS = 3 * 60 * 1000;
function localDate(value: string | null) { if (!value) return ""; const d = new Date(value); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
export default function AdminClient({ email }: { email: string }) {
  const [ready, setReady] = useState(false), [enrolled, setEnrolled] = useState(false), [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState(""), [confirmation, setConfirmation] = useState(""), [oldPin, setOldPin] = useState("");
  const [section, setSection] = useState<Section>("overview"), [mobileMenu, setMobileMenu] = useState(false);
  const [data, setData] = useState<AdminData>({}), [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [search, setSearch] = useState(""), [page, setPage] = useState(0), [filter, setFilter] = useState(""), [purchaseKind, setPurchaseKind] = useState("setups");
  const [campaign, setCampaign] = useState<Campaign | null>(null), [preview, setPreview] = useState(false), [client, setClient] = useState<Client | null>(null), [confirmSuspend, setConfirmSuspend] = useState(false);
  const [supportNotifications,setSupportNotifications]=useState<SupportNotifications>({total:0,tickets:[]});
  const [supportToast,setSupportToast]=useState<SupportNotice|null>(null);
  const previousSupport=useRef<SupportNotifications|null>(null);
  const active = useRef(false), epoch = useRef(0), lastActivity = useRef(0), lastHeartbeat = useRef(0), heartbeatPending = useRef(false), loadGeneration = useRef(0);
  const imageInput = useRef<HTMLInputElement>(null);
  const lockRequest = useRef<Promise<unknown> | null>(null);
  useEffect(() => {
    if (!unlocked || (!client && !campaign)) return;
    const before = document.activeElement as HTMLElement | null;
    const dialog = [...document.querySelectorAll<HTMLElement>('.admin-shell [role="dialog"]')].at(-1);
    dialog?.querySelector<HTMLElement>("button,input,textarea")?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); if (preview) setPreview(false); else { setClient(null); setCampaign(null); } }
      if (event.key === "Tab") {
        const items = [...(dialog?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not([hidden]),textarea,[href]') ?? [])].filter(n => n.getClientRects().length);
        if (!items.length) return;
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1)?.focus(); }
        else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
      }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); before?.focus(); };
  }, [unlocked, Boolean(client), Boolean(campaign), preview]);
  const lock = useCallback((message = "Session locked. Enter your PIN to continue.") => {
    // Late requests/timer ticks from the old session must not clear a PIN
    // someone is already typing on the lock screen.
    if (!active.current) return;
    active.current = false; epoch.current++; loadGeneration.current++; setUnlocked(false); setData({}); setCampaign(null); setClient(null); setPreview(false); setPin(""); setConfirmation(""); setOldPin(""); setBusy(false); setLoading(false); setError(""); setNotice(message);
    lockRequest.current = fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "lock" }), keepalive: true, signal: AbortSignal.timeout(25000) }).catch(() => {});
  }, []);
  const request = useCallback(async <T,>(action: string, values: Record<string, unknown> = {}): Promise<T> => {
    const version = epoch.current;
    if (!["status", "enroll", "unlock"].includes(action) && (!active.current || Date.now() - lastActivity.current >= ADMIN_IDLE_MS)) { lock(); throw new Error("Enter your PIN again."); }
    const result = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...values }), cache: "no-store", signal: AbortSignal.timeout(30000) });
    const value = await result.json();
    if (version !== epoch.current) throw new Error("Session was locked.");
    if (!result.ok) { if (result.status === 423 || result.status === 403 || result.status === 401 && active.current) lock(); throw new Error(value.error || "Request failed."); }
    return value as T;
  }, [lock]);
  const readDefault = useCallback(() => request<DefaultProfile>("default"), [request]);
  useEffect(() => { let canceled = false; void request<{ enrolled: boolean }>("status").then(s => { if (!canceled) { setEnrolled(s.enrolled); setReady(true); } }).catch(e => { if (!canceled) setError(e.message); }); return () => { canceled = true; }; }, [request]);
  useEffect(() => {
    if (!unlocked) return;
    const activity = () => {
      if (!active.current) return;
      const now = Date.now(); if (now - lastActivity.current >= ADMIN_IDLE_MS) { lock("Locked after three minutes without activity."); return; }
      lastActivity.current = now;
      if (now - lastHeartbeat.current >= 15000 && !heartbeatPending.current) {
        lastHeartbeat.current = now; heartbeatPending.current = true;
        const heartbeatEpoch = epoch.current;
        void request("heartbeat").catch(() => { if (active.current && heartbeatEpoch === epoch.current) lock(); }).finally(() => { heartbeatPending.current = false; });
      }
    };
    const check = () => { if (active.current && Date.now() - lastActivity.current >= ADMIN_IDLE_MS) lock("Locked after three minutes without activity."); };
    // Automated message scrolling must not keep an unattended PIN session alive.
    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    events.forEach(event => window.addEventListener(event, activity, { passive: true, capture: true }));
    const timer = window.setInterval(check, 500); document.addEventListener("visibilitychange", check);
    const leave = () => { active.current = false; navigator.sendBeacon("/api/admin", new Blob([JSON.stringify({ action: "lock" })], { type: "application/json" })); };
    window.addEventListener("pagehide", leave);
    return () => { events.forEach(event => window.removeEventListener(event, activity, true)); window.clearInterval(timer); document.removeEventListener("visibilitychange", check); window.removeEventListener("pagehide", leave); };
  }, [unlocked, lock, request]);
  const load = useCallback(async () => {
    const version = epoch.current, generation = ++loadGeneration.current; setLoading(true); setError("");
    try {
      if (section === "security" || section === "emails" || section === "registrations" || section === "marketing") { setData({}); return; }
      const result = await request<AdminData & Overview & DefaultProfile>(section, { search, page, status: filter, kind: purchaseKind });
      if (active.current && version === epoch.current && generation === loadGeneration.current) setData(section === "overview" ? { overview: result } : section === "default" ? { profile: result } : result);
    } catch (e) { if (active.current && generation === loadGeneration.current) setError(e instanceof Error ? e.message : "Could not load data."); }
    finally { if (version === epoch.current && generation === loadGeneration.current) setLoading(false); }
  }, [section, search, page, filter, purchaseKind, request]);
  useEffect(() => { if (!unlocked) return; const timer = window.setTimeout(() => { void load(); }, search ? 300 : 0); return () => window.clearTimeout(timer); }, [unlocked, load, search]);
  const refreshSupport=useCallback(async()=>{const result=await request<SupportNotifications>("support_notifications");if(active.current){if(previousSupport.current){const incoming=result.tickets.find(item=>{const old=previousSupport.current!.tickets.find(t=>t.id===item.id);return !old||old.latestMessageId!==item.latestMessageId;});if(incoming)setSupportToast(incoming);}previousSupport.current=result;setSupportNotifications(result);}},[request]);
  const readSupport=useCallback(async(id:string,message:string|null)=>{await request("support_read",{id,message});setSupportToast(current=>current?.id===id?null:current);await refreshSupport();},[request,refreshSupport]);
  useEffect(()=>{
    if(!unlocked){previousSupport.current=null;setSupportToast(null);setSupportNotifications({total:0,tickets:[]});return;}
    let pending=false,canceled=false;
    const check=async()=>{if(pending||document.hidden||!active.current)return;pending=true;try{await refreshSupport();if(!canceled&&section==="support")await load();}catch{/* The request helper locks revoked or idle sessions. */}finally{pending=false;}};
    void check();const timer=window.setInterval(()=>void check(),10000);const visible=()=>void check();window.addEventListener("focus",visible);document.addEventListener("visibilitychange",visible);
    return()=>{canceled=true;clearInterval(timer);window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible);};
  },[unlocked,section,load,refreshSupport]);
  async function unlock(e: React.FormEvent) { e.preventDefault(); setBusy(true); setError(""); const version = epoch.current; try { await lockRequest.current; await request(enrolled ? "unlock" : "enroll", { pin, confirm_pin: confirmation }); if (version !== epoch.current) return; active.current = true; lastActivity.current = lastHeartbeat.current = Date.now(); setPin(""); setConfirmation(""); setNotice(""); setEnrolled(true); setUnlocked(true); } catch (e) { setError(e instanceof Error ? e.message : "Could not unlock."); setPin(""); setConfirmation(""); } finally { setBusy(false); } }
  async function save(action: string, values: Record<string, unknown>, message: string) { const version = epoch.current; setBusy(true); setError(""); setNotice(""); try { await request(action, values); if (!active.current || version !== epoch.current) return; setNotice(message); setCampaign(null); setClient(null); setConfirmSuspend(false); await load(); } catch (e) { if (active.current) setError(e instanceof Error ? e.message : "Could not save."); throw e; } finally { if (version === epoch.current) setBusy(false); } }
  function selectSection(id: Section) { setSection(id); setData({}); setPage(0); setSearch(""); setFilter(""); setCampaign(null); setClient(null); setMobileMenu(false); setError(""); setNotice(""); }
  async function uploadImage(file?: File) { if (!file || !campaign) return; if (file.size > 3145728 || !["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Choose PNG, JPG or WebP under 3 MB."); return; } const version = epoch.current; setBusy(true); try { const base64 = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1]); reader.onerror = () => reject(new Error("Could not read image.")); reader.readAsDataURL(file); }); const result = await request<{ path: string }>("image_upload", { base64 }); if (active.current && version === epoch.current) setCampaign(c => c ? { ...c, image_path: result.path } : null); } catch (e) { if (active.current) setError(e instanceof Error ? e.message : "Upload failed."); } finally { if (version === epoch.current) setBusy(false); } }
  const imageUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/campaign-images/${path}`;
  const pagination = <div className="admin-pagination"><small>{data.total ?? 0} results · Page {page + 1}</small><div><button disabled={page === 0 || loading} onClick={() => setPage(p => p - 1)}>Previous</button><button disabled={(page + 1) * 25 >= (data.total ?? 0) || loading} onClick={() => setPage(p => p + 1)}>Next</button></div></div>;
  return <div className={`${styles.shell} admin-shell`}>
    {unlocked && client && error && <p className="admin-error admin-dialog-error" role="alert">{error}</p>}
    {!unlocked ? <main className="admin-lock"><Link href="/" className="admin-brand"><Image src="/oxyyra-mark.svg" width={28} height={28} alt="Oxyyra" />Oxyyra</Link><form onSubmit={unlock} className="admin-pin-card"><span className="admin-lock-icon"><LockKeyhole size={22} /></span><p className="admin-eyebrow">PRIVATE ADMIN</p><h1>{!ready ? "Checking access…" : enrolled ? "Welcome back." : "Create your admin PIN."}</h1><p>{enrolled ? "Enter your PIN to open the dashboard." : "Choose your own 8–12 digit PIN. It’s separate from your account password."}</p><small className="admin-email">{email}</small>{notice && <p role="status">{notice}</p>}{error && <p role="alert" className="admin-error">{error}</p>}{ready && <><label className="admin-field">{enrolled ? "Admin PIN" : "New PIN"}<input autoFocus type="password" inputMode="numeric" autoComplete="off" minLength={8} maxLength={12} pattern="[0-9]{8,12}" value={pin} onChange={e => setPin(e.target.value)} required /></label>{!enrolled && <label className="admin-field">Confirm PIN<input type="password" inputMode="numeric" autoComplete="off" maxLength={12} value={confirmation} onChange={e => setConfirmation(e.target.value)} required /></label>}<button className="admin-primary" disabled={busy} type="submit">{busy ? "Checking…" : enrolled ? "Unlock dashboard" : "Create PIN & continue"}</button></>}<Link href="/">Back to workspace <ArrowUpRight size={13} /></Link></form></main> : <>
      <aside className={`admin-sidebar ${mobileMenu ? "is-open" : ""}`}><Link href="/" className="admin-brand"><Image src="/oxyyra-mark.svg" width={26} height={26} alt="Oxyyra" />Oxyyra <small>Admin</small></Link><nav aria-label="Admin sections">{sections.map(item => <button key={item.id} className={section === item.id ? "selected" : ""} aria-current={section === item.id ? "page" : undefined} onClick={() => selectSection(item.id)}><item.icon size={17} />{item.label}{item.id==="support"&&<UnreadBadge count={supportNotifications.total}/>}</button>)}</nav><div className="admin-sidebar-bottom"><small>{email}</small><button onClick={() => lock()}><LockKeyhole size={16} />Lock dashboard</button><Link href="/"><ArrowLeft size={16} />Back to workspace</Link><form action={signOut}><button type="submit" onClick={() => lock()}><LogOut size={16} />Sign out</button></form></div></aside>{mobileMenu && <button className="admin-menu-scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />}
      {supportToast&&<aside className="support-incoming-toast" role="status"><LifeBuoy size={19}/><button className="support-toast-link" onClick={()=>{selectSection("support");setSupportToast(null);}}><strong>New support message</strong><span>{supportToast.subject}</span></button><button aria-label="Dismiss support notification" onClick={()=>setSupportToast(null)}><X size={15}/></button></aside>}
      <main className="admin-main"><header className="admin-topbar"><div className="admin-topbar-title"><button className="admin-mobile-menu" onClick={() => setMobileMenu(v => !v)} aria-label="Admin navigation"><Menu size={18} /></button><span>{sections.find(s => s.id === section)?.label}</span></div><div className="admin-topbar-actions">{section === "default" && <span id="admin-default-actions"/>}<button className="admin-lock-action" aria-label="Lock dashboard now" onClick={() => lock()}><LockKeyhole size={14} /><span>Lock</span></button></div></header><div className="admin-content">
        <div className="admin-page-heading"><div><p className="admin-eyebrow">OXYYRA CONTROL ROOM</p><h1>{section === "overview" ? "Your business, at a glance." : sections.find(s => s.id === section)?.label}</h1></div>{section === "campaigns" && <button className="admin-primary" onClick={() => { setCampaign(newCampaign()); setError(""); }}><Plus size={16} />New campaign</button>}</div>
        {error && <p role="alert" className="admin-error">{error}</p>}{notice && <p role="status" className="admin-notice">{notice}</p>}
        {section === "emails" && <EmailDeliveries request={request}/>}
        {section === "marketing" && <EmailMarketing request={request}/>}
        {section === "registrations" && <Registrations request={request}/>}
        {section === "store" && <StoreFiles data={data} request={request} refresh={load} />}
        {section === "billing" && data.plans && <BillingControls data={data} request={request} refresh={load}/>}
        {section === "usage" && <UsagePanel rows={(data.rows??[]) as unknown as UsageAccount[]} total={data.total??0} page={page} setPage={setPage} search={search} setSearch={setSearch} loading={loading} request={request} refresh={load}/>}
        {section === "support" && <SupportInbox rows={(data.rows ?? []) as unknown as Ticket[]} total={data.total ?? 0} page={page} setPage={setPage} filter={filter} setFilter={setFilter} request={request} refresh={load} notifications={supportNotifications} onRead={readSupport}/>} 
        {loading ? <p className="admin-loading" role="status">Loading…</p> : <>
          {section === "overview" && data.overview && <><div className="admin-metrics">{[["Clients", data.overview.clients, Users], ["Active subscriptions", data.overview.subscriptions, CreditCard], ["Plugin purchases", data.overview.purchases, ShoppingBag], ["Enabled campaigns", data.overview.campaigns, Megaphone]].map(([label, value, Icon]) => { const MetricIcon = Icon as typeof Users; return <article key={String(label)}><MetricIcon size={18} /><strong>{String(value ?? 0)}</strong><small>{String(label)}</small></article>; })}</div><section className="admin-surface"><h2>Recent admin activity</h2><p>Changes are recorded here. PINs, client notes and private profile contents are never included.</p>{data.overview.audit.length ? data.overview.audit.map(a => <div className="admin-activity" key={a.id}><span>{a.action.replaceAll("_", " ")}</span><small>{new Date(a.created_at).toLocaleString()}</small></div>) : <p className="admin-empty">No admin changes yet.</p>}</section></>}
          {section === "clients" && <><div className="admin-search"><Search size={16} /><input aria-label="Search clients" placeholder="Search by name or email" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} /></div><div className="admin-table-wrap"><table><thead><tr><th>Client</th><th>Access</th><th>Joined</th><th>Last sign-in</th><th /></tr></thead><tbody>{(data.rows as Client[] ?? []).map(c => <tr key={c.id}><td><strong>{c.display_name || "Client"}</strong><small>{c.email}</small></td><td><span className={`admin-badge ${c.suspended ? "paused" : ""}`}>{c.suspended ? "Suspended" : "Active"}</span>{c.password_reset_required && <small>Password reset required</small>}</td><td>{date(c.created_at)}</td><td>{date(c.last_sign_in_at)}</td><td><button onClick={() => { setClient(c); setConfirmSuspend(false); }}>Manage</button></td></tr>)}</tbody></table>{!data.rows?.length && <p className="admin-empty">No clients found.</p>}</div>{pagination}</>}
          {section === "subscriptions" && <><div className="admin-toolbar"><p>Read-only subscriptions. This does not change Paystack billing.</p><SettingsSelect label="Subscription status" value={filter} onChange={v => { setFilter(v); setPage(0); }}><option value="">All statuses</option>{["active", "trialing", "past_due", "paused", "canceled"].map(v => <option key={v} value={v}>{v.replaceAll("_", " ")}</option>)}</SettingsSelect></div><div className="admin-table-wrap"><table><thead><tr><th>Workspace</th><th>Plan</th><th>Status</th><th>Period ends</th><th>Renewal</th></tr></thead><tbody>{(data.rows as Subscription[] ?? []).map(s => <tr key={s.organization_id}><td>{s.organizations?.name || "Workspace"}</td><td>{s.subscription_plans?.name || s.plan_id}</td><td><span className="admin-badge">{s.status}</span></td><td>{date(s.current_period_end)}</td><td>{s.subscription_plans?.billing_interval === "day" ? "One-time pass" : s.cancel_at_period_end ? "Ends this period" : s.billing_provider === "paystack" ? "Provider-managed" : "Not automatic"}</td></tr>)}</tbody></table>{!data.rows?.length && <p className="admin-empty">No subscriptions found.</p>}</div>{pagination}</>}
          {section === "purchases" && <><RevenueCards rows={data.revenue ?? []} /><div className="admin-toolbar"><p>Recorded charges and checkout status. No refunds or new charges are issued here.</p><SettingsSelect label="Purchase type" value={purchaseKind} onChange={v => { setPurchaseKind(v); setPage(0); }}><option value="setups">AI Plugin purchases</option><option value="subscriptions">Subscription payments</option></SettingsSelect></div><div className="admin-table-wrap"><table><thead><tr><th>Customer</th><th>Product</th><th>Amount</th><th>Status</th><th>Date</th><th>Reference</th></tr></thead><tbody>{(data.rows as Purchase[] ?? []).map(p => <tr key={p.reference}><td>{p.email}</td><td>{p.ai_setup_products?.name || p.subscription_plans?.name || "Purchase"}</td><td>{new Intl.NumberFormat("en", { style: "currency", currency: p.currency }).format(p.amount_cents / 100)}</td><td><span className="admin-badge">{p.status}</span></td><td>{date(p.paid_at || p.created_at)}</td><td><small className="admin-reference">{p.reference}</small></td></tr>)}</tbody></table>{!data.rows?.length && <p className="admin-empty">No purchases recorded yet.</p>}</div>{pagination}</>}
          {section === "campaigns" && <div className="admin-campaign-grid">{(data.rows as Campaign[] ?? []).map(c => <article className="admin-campaign-card" key={c.id}>{c.image_path ? <Image src={imageUrl(c.image_path)} width={600} height={300} unoptimized alt={c.title} /> : <div className="admin-image-empty"><Megaphone size={28} /></div>}<div><span className="admin-badge">{!c.enabled ? "Draft / paused" : c.ends_at && Date.parse(c.ends_at) <= Date.now() ? "Ended" : Date.parse(c.starts_at) > Date.now() ? "Scheduled" : "Live"}</span><h2>{c.title}</h2><p>{c.message}</p><small>{c.audience.replaceAll("_", " ")} · {date(c.starts_at)}{c.ends_at ? ` – ${date(c.ends_at)}` : ""}</small><button onClick={() => { setCampaign(c); setError(""); }}>Edit campaign</button></div></article>)}{!data.rows?.length && <section className="admin-empty admin-surface"><Megaphone size={24} /><h2>Your next campaign starts here.</h2><p>Create an image popup, choose who sees it and schedule when it appears.</p><button onClick={() => setCampaign(newCampaign())}>Create campaign</button></section>}</div>}
          {section === "default" && data.profile && <DefaultEditor key={data.profile.revision} profile={data.profile} busy={busy} readLatest={readDefault} onSave={(setup: AiSetup, revision: number) => save("default_save", { setup, revision }, "Default AI Plugin saved and active.")} />}
          {section === "security" && <form className="admin-surface admin-security" onSubmit={async e => { e.preventDefault(); try { await request("pin_change", { old_pin: oldPin, pin, confirm_pin: confirmation }); lock("PIN changed. Unlock with your new PIN."); } catch (e) { if (active.current) setError(e instanceof Error ? e.message : "Could not change PIN."); } }}><h2>Change your PIN</h2><p>Only your account’s PIN changes. All your unlocked admin sessions will be locked.</p><label className="admin-field">Current PIN<input type="password" inputMode="numeric" maxLength={12} autoComplete="off" value={oldPin} onChange={e => setOldPin(e.target.value)} required /></label><label className="admin-field">New PIN<input type="password" inputMode="numeric" minLength={8} maxLength={12} autoComplete="off" value={pin} onChange={e => setPin(e.target.value)} required /></label><label className="admin-field">Confirm new PIN<input type="password" inputMode="numeric" maxLength={12} autoComplete="off" value={confirmation} onChange={e => setConfirmation(e.target.value)} required /></label><button className="admin-primary" type="submit" disabled={busy}>Change PIN</button></form>}
        </>}
      </div></main>
      {client && <div className="admin-modal-backdrop"><section className="admin-dialog" role="dialog" aria-modal="true" aria-label="Manage client">
        <div className="admin-section-heading"><div><h2>{client.display_name || "Client"}</h2><p>{client.email}</p></div><button aria-label="Close client" onClick={() => setClient(null)}><X size={18} /></button></div>
        <p>Suspension ends all sessions and prevents sign-in. Re-enabling requires a new login. Billing continues until managed separately.</p>
        <CashSubscription key={client.id} id={client.id} email={client.email} request={request}/>
        <ClientLimits id={client.id} email={client.email} request={request}/>
        <label className="admin-field">Private admin notes<textarea aria-label="Private admin notes" rows={5} maxLength={5000} placeholder="Visible only to the two admins…" value={client.notes} onChange={e => setClient(c => c ? { ...c, notes: e.target.value } : null)} /></label>
        <AdminToggle label="Suspend access" detail="Reversible. Does not delete data or cancel billing." checked={client.suspended} onChange={v => { setClient(c => c ? { ...c, suspended: v } : null); setConfirmSuspend(false); }} />
        {client.suspended && <label className="admin-confirm"><input type="checkbox" checked={confirmSuspend} onChange={e => setConfirmSuspend(e.target.checked)} />I confirm this client’s access should be suspended.</label>}
        <section className="admin-form-section"><h3>Password security</h3><p>{client.password_reset_required ? "A password reset is already required." : "Require this client to choose a new password on their next visit. No password is shown to admins."}</p></section>
        <div className="admin-client-actions">
          <button disabled={busy || client.password_reset_required} onClick={() => { if (window.confirm(`Require ${client.email} to reset their password before continuing?`)) void save("require_password_reset", { id: client.id, confirm: true }, "Password reset required for this client.").catch(() => {}); }}>Require password reset</button>
          <button className="admin-primary" disabled={busy || client.suspended && !confirmSuspend} onClick={() => { void save("client_save", { id: client.id, notes: client.notes, suspended: client.suspended }, "Client updated.").catch(() => {}); }}>Save client</button>
        </div>
      </section></div>}
      {campaign && <div className="admin-modal-backdrop"><form className="admin-dialog admin-campaign-editor" role="dialog" aria-modal="true" aria-label="Campaign editor" onSubmit={e => { e.preventDefault(); void save("campaign_save", { campaign }, campaign.enabled ? "Campaign published with its schedule." : "Campaign saved as a draft.").catch(() => {}); }}><div className="admin-section-heading"><h2>{campaign.id ? "Edit campaign" : "New campaign"}</h2><button type="button" aria-label="Close campaign" onClick={() => setCampaign(null)}><X size={18} /></button></div>{error && <p role="alert" className="admin-error">{error}</p>}<label className="admin-field">Title<input maxLength={100} required value={campaign.title} onChange={e => setCampaign(c => c ? { ...c, title: e.target.value } : null)} /></label><label className="admin-field">Message<textarea rows={3} maxLength={800} value={campaign.message} onChange={e => setCampaign(c => c ? { ...c, message: e.target.value } : null)} /></label><button className="admin-upload" type="button" onClick={() => imageInput.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void uploadImage(e.dataTransfer.files[0]); }}>{campaign.image_path ? <Image src={imageUrl(campaign.image_path)} width={600} height={280} alt="Campaign preview" unoptimized /> : <><Upload size={22} /><span>Drop an image, or click to upload</span><small>PNG, JPG or WebP · up to 3 MB</small></>}</button><input ref={imageInput} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void uploadImage(e.target.files?.[0]); e.target.value = ""; }} /><div className="admin-field-grid"><label className="admin-field">Button label<input maxLength={40} placeholder="Optional, e.g. Explore plugins" value={campaign.button_label} onChange={e => setCampaign(c => c ? { ...c, button_label: e.target.value } : null)} /></label><label className="admin-field">Button link<input maxLength={500} placeholder="/download/ai-setups or https://…" value={campaign.button_url} onChange={e => setCampaign(c => c ? { ...c, button_url: e.target.value } : null)} /></label><label className="admin-field">Audience<SettingsSelect label="Campaign audience" value={campaign.audience} onChange={v => setCampaign(c => c ? { ...c, audience: v } : null)}><option value="all">Everyone</option><option value="signed_in">Signed-in users</option><option value="visitors">Visitors</option><option value="new_users">New users · first 7 days</option></SettingsSelect></label><label className="admin-field">Priority<input type="number" min={0} max={100} value={campaign.priority} onChange={e => setCampaign(c => c ? { ...c, priority: Number(e.target.value) } : null)} /></label><label className="admin-field">Starts at<input type="datetime-local" required value={localDate(campaign.starts_at)} onChange={e => { if (e.target.value) setCampaign(c => c ? { ...c, starts_at: new Date(e.target.value).toISOString() } : null); }} /></label><label className="admin-field">Ends at (optional)<input type="datetime-local" value={localDate(campaign.ends_at)} onChange={e => setCampaign(c => c ? { ...c, ends_at: e.target.value ? new Date(e.target.value).toISOString() : null } : null)} /></label></div><CampaignTargets screens={campaign.screens??["*"]} onChange={screens=>setCampaign(c=>c?{...c,screens}:null)}/><AdminToggle label="Publish campaign" detail="Off keeps it as a draft. On follows the schedule above." checked={campaign.enabled} onChange={v => setCampaign(c => c ? { ...c, enabled: v } : null)} /><div className="admin-actions"><button type="button" onClick={() => setPreview(true)}>Preview popup</button><button type="submit" className="admin-primary" disabled={busy}>{busy ? "Saving…" : campaign.enabled ? "Save & publish" : "Save draft"}</button></div></form></div>}
      {preview && campaign && <div className="admin-modal-backdrop admin-preview"><section className="admin-popup-preview" role="dialog" aria-modal="true" aria-label="Popup preview"><button className="admin-popup-close" aria-label="Close preview" onClick={() => setPreview(false)}><X size={18} /></button>{campaign.image_path && <Image src={imageUrl(campaign.image_path)} width={600} height={300} alt={campaign.title} unoptimized />}<div><small>PREVIEW · NOT PUBLISHED</small><h2>{campaign.title || "Campaign title"}</h2><p>{campaign.message}</p>{campaign.button_label && <button className="admin-primary" type="button">{campaign.button_label}</button>}</div></section></div>}
    </>}
  </div>;
}
