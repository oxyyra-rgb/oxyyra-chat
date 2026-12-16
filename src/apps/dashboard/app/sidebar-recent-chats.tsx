"use client";

import Link from "next/link";
import { CircleHelp, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { createClient } from "../lib/supabase/client";
import { UnreadBadge, useSupportNotifications } from "./support-notifications";

type RecentChat = { id: string; title: string };

export function SidebarSupportLink() {
  const { notifications } = useSupportNotifications();
  return <Link className="nav-item sidebar-support-link" href="/help"><CircleHelp size={15} /><span>Help & support</span><UnreadBadge count={notifications.total} /></Link>;
}

export default function SidebarRecentChats() {
  const supabase = useMemo(() => createClient(), []);
  const viewport = useRef<HTMLDivElement>(null);
  const [chats, setChats] = useState<RecentChat[]>([]);
  const [capacity, setCapacity] = useState(0);
  const [status, setStatus] = useState("Loading chats…");
  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => setCapacity(Math.max(0, Math.floor(element.clientHeight / (matchMedia("(max-width: 760px)").matches ? 40 : 32))));
    const observer = new ResizeObserver(measure);
    observer.observe(element); measure();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let disposed = false;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      controller?.abort();
      const request = new AbortController(); controller = request;
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (disposed || request.signal.aborted) return;
        if (authError || !user) { setChats([]); setStatus("Sign in to see your chats."); return; }
        const { data: preference, error: preferenceError } = await supabase.from("user_preferences")
          .select("ai_workspace_history_enabled,ai_history_retention_days").eq("user_id", user.id).abortSignal(request.signal).maybeSingle();
        if (preferenceError) throw preferenceError;
        if (disposed || request.signal.aborted) return;
        if (preference?.ai_workspace_history_enabled === false) { setChats([]); setStatus("Chat history is switched off."); return; }
        const retention = [30, 90, 180, 365].includes(preference?.ai_history_retention_days ?? 365) ? preference?.ai_history_retention_days ?? 365 : 365;
        const cutoff = new Date(Date.now() - retention * 86400000).toISOString();
        const { data, error } = await supabase.from("ai_conversations").select("id,title")
          .eq("user_id", user.id).is("archived_at", null).gte("updated_at", cutoff)
          .order("updated_at", { ascending: false }).limit(30).abortSignal(request.signal);
        if (error) throw error;
        if (!disposed && !request.signal.aborted) { setChats(data ?? []); setStatus("Your recent chats will appear here."); }
      } catch { if (!disposed && !request.signal.aborted) { setChats([]); setStatus("Chats could not load. Open View more to retry."); } }
    }
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => void load(), 150); };
    void load();
    window.addEventListener("focus", refresh);
    window.addEventListener("oxyyra:chats-changed", refresh);
    return () => { disposed = true; clearTimeout(timer); controller?.abort(); window.removeEventListener("focus", refresh); window.removeEventListener("oxyyra:chats-changed", refresh); };
  }, [supabase]);
  function navigate(event: MouseEvent<HTMLAnchorElement>, chat?: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || location.pathname !== "/workspace") return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent("oxyyra:workspace-navigate", { detail: chat ? { chat } : { history: true } }));
    document.querySelector<HTMLButtonElement>('.mobile-dashboard-menu[aria-expanded="true"]')?.click();
  }
  return <section className="sidebar-recent-chats" aria-label="Recent chats">
    <h2>Recent chats</h2>
    <div className="sidebar-recent-viewport" ref={viewport}>
      {chats.length ? chats.slice(0, capacity).map(chat => <Link key={chat.id} href={`/workspace?chat=${encodeURIComponent(chat.id)}`} prefetch={false} onClick={event => navigate(event, chat.id)} title={chat.title} className="sidebar-recent-chat">{chat.title || "Untitled chat"}</Link>) : <p role="status">{status}</p>}
    </div>
    <Link className="sidebar-view-more" href="/workspace?history=search" prefetch={false} onClick={event => navigate(event)}>View more<ChevronRight size={13} /></Link>
  </section>;
}
