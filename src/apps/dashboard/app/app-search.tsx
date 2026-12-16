"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowUpRight, CircleHelp, CreditCard, Download, LayoutDashboard, MessageSquareText, Search, Settings, ShoppingBag, Sparkles, Users, X } from "lucide-react";
import { createClient } from "../lib/supabase/client";

const SearchContext = createContext<() => void>(() => undefined);
export const useAppSearch = () => useContext(SearchContext);
const destinations = [
  { label: "Overview", detail: "Activity, analytics and usage", href: "/", icon: LayoutDashboard },
  { label: "AI workspace", detail: "Draft replies and open conversations", href: "/workspace", icon: Sparkles },
  { label: "Reply history", detail: "Search saved replies and messages", href: "/history", icon: MessageSquareText },
  { label: "Team members", detail: "People and workspace access", href: "/team", icon: Users },
  { label: "Billing", detail: "Subscriptions, credits and receipts", href: "/billing", icon: CreditCard },
  { label: "Settings", detail: "Your account and AI preferences", href: "/settings", icon: Settings },
  { label: "Help & support", detail: "Support conversations and guidance", href: "/help", icon: CircleHelp },
  { label: "AI Plugins", detail: "Personalities and business plugins", href: "/download/ai-setups", icon: ShoppingBag },
  { label: "Downloads", detail: "Extension and Windows Mini", href: "/download", icon: Download },
];
type SearchResult = { key: string; label: string; detail: string; href: string };
// Escape SQL LIKE wildcards. Do not interpolate search text into PostgREST .or().
export const literalSearchPattern = (value: string) => `%${value.replace(/[\\%_]/g, "\\$&")}%`;

// Both search surfaces use the same authenticated, bounded, cancellable queries.
export function useSearchResults(open: boolean, query: string) {
  const supabase = useMemo(() => createClient(), []);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) { setResults([]); setLoading(false); setError(""); return; }
    const controller = new AbortController();
    let cancelled = false;
    const text = query.trim();
    setResults([]); setLoading(true); setError("");
    const timer = setTimeout(async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (cancelled) return;
        if (authError || !user) throw new Error("Sign in again to search your conversations.");
        let conversations = supabase.from("ai_conversations").select("id,title")
          .eq("user_id", user.id).is("archived_at", null).order("updated_at", { ascending: false }).limit(6);
        if (text) conversations = conversations.ilike("title", literalSearchPattern(text));
        const [chats, replies] = await Promise.all([
          conversations.abortSignal(controller.signal),
          text.length >= 2 ? supabase.from("reply_suggestions")
            .select("id,suggestion_text,reply_generations!inner(requested_by)")
            .eq("reply_generations.requested_by", user.id).ilike("suggestion_text", literalSearchPattern(text))
            .order("created_at", { ascending: false }).limit(6).abortSignal(controller.signal)
            : Promise.resolve({ data: [], error: null }),
        ]);
        if (cancelled) return;
        setResults([
          ...(chats.data ?? []).map(chat => ({ key: `chat:${chat.id}`, label: chat.title, detail: "AI conversation · open reply history", href: `/history?q=${encodeURIComponent(chat.title)}` })),
          ...(replies.data ?? []).map(reply => ({ key: `reply:${reply.id}`, label: reply.suggestion_text.slice(0, 140), detail: "Saved reply · open matching history", href: `/history?q=${encodeURIComponent(text)}` })),
        ]);
        if (chats.error || replies.error) setError("Some saved results could not load. You can still search Reply history.");
      } catch (issue) {
        if (!cancelled) setError(issue instanceof Error ? issue.message : "Search is unavailable. Try Reply history.");
      } finally { if (!cancelled) setLoading(false); }
    }, text ? 250 : 0);
    return () => { cancelled = true; clearTimeout(timer); controller.abort(); };
  }, [open, query, supabase]);
  return { results, loading, error };
}

export function AppSearchResults({ query, results, loading, error, close, input, inline = false }: ReturnType<typeof useSearchResults> & { query: string; close: () => void; input: RefObject<HTMLInputElement | null>; inline?: boolean }) {
  const pages = destinations.filter(item => `${item.label} ${item.detail}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className={`app-search-results${inline ? " sidebar-search-results" : ""}`} onKeyDown={event => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault(); const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("a"));
    const index = links.indexOf(document.activeElement as HTMLAnchorElement);
    const next = index + (event.key === "ArrowUp" ? -1 : 1);
    if (next < 0) input.current?.focus(); else links[Math.min(next, links.length - 1)]?.focus();
  }}>
    {pages.length > 0 && <div className="app-search-group app-search-pages"><h3>Pages</h3>{pages.map(item => <Link key={item.href} href={item.href} prefetch={false} onClick={close}><item.icon size={17} /><span><strong>{item.label}</strong><small>{item.detail}</small></span><ArrowUpRight size={14} /></Link>)}</div>}
    {results.length > 0 && <div className="app-search-group"><h3>{query ? "Your saved results" : "Recent conversations"}</h3>{results.map(item => <Link key={item.key} href={item.href} prefetch={false} onClick={close}><MessageSquareText size={17} /><span><strong>{item.label}</strong><small>{item.detail}</small></span><ArrowUpRight size={14} /></Link>)}</div>}
    {query.trim() && <Link className="app-search-history-link" href={`/history?q=${encodeURIComponent(query.trim())}`} prefetch={false} onClick={close}><Search size={16} /><span><strong>Search all reply history</strong><small>Find “{query.trim()}” in conversations, replies and incoming messages.</small></span><ArrowUpRight size={14} /></Link>}
    <p className="app-search-status" role="status">{loading ? "Searching your saved conversations…" : error || (query && !results.length ? "No matching saved results. Try the full history search above." : inline ? "Your accessible pages and saved replies." : "Only conversations and replies you have access to are shown.")}</p>
  </div>;
}

export default function AppSearchProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const data = useSearchResults(open, query);
  const openSearch = useCallback(() => { setQuery(""); setOpen(true); }, []);
  const close = () => dialog.current?.close();
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.repeat && event.key.toLowerCase() === "k" && document.querySelector(".app-shell .sidebar")) {
        event.preventDefault();
        const field = document.querySelector<HTMLInputElement>(".sidebar [data-sidebar-search]");
        if (!field) { openSearch(); return; }
        const toggle = document.querySelector<HTMLButtonElement>(".mobile-dashboard-menu");
        if (matchMedia("(max-width: 760px)").matches && toggle?.getAttribute("aria-expanded") === "false") toggle.click();
        requestAnimationFrame(() => field.dispatchEvent(new Event("oxyyra:focus-search")));
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [openSearch]);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    element?.showModal();
    input.current?.focus({ preventScroll: true });
    return () => { if (element?.open) element.close(); };
  }, [open]);
  return <SearchContext.Provider value={openSearch}>
    {children}
    <dialog ref={dialog} closedby="any" className="app-search-dialog" aria-labelledby="app-search-title" onClose={() => setOpen(false)} onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <section className="app-search-surface">
        <header><h2 id="app-search-title">Search Oxyyra</h2><button type="button" aria-label="Close search" onClick={close}><X size={17} /></button></header>
        <form onSubmit={event => { event.preventDefault(); dialog.current?.querySelector<HTMLAnchorElement>(".app-search-results a")?.click(); }}>
          <Search size={17} aria-hidden="true" /><input ref={input} aria-label="Search pages, conversations and replies" placeholder="Pages, conversations, replies…" value={query} maxLength={160} autoComplete="off" onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); dialog.current?.querySelector<HTMLAnchorElement>(".app-search-results a")?.focus(); } }} />
          {query && <button type="button" aria-label="Clear search" onClick={() => { setQuery(""); input.current?.focus(); }}><X size={14} /></button>}
        </form>
        <AppSearchResults query={query} {...data} close={close} input={input} />
        <footer><span>↑ ↓ to navigate · Enter to open</span><button type="button" onClick={close}>Esc to close</button></footer>
      </section>
    </dialog>
  </SearchContext.Provider>;
}
