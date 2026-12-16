"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, CreditCard, LogOut, Search, Settings, ShieldCheck, Users, X } from "lucide-react";
import { signOut } from "./auth-actions";
import { AppSearchResults, useAppSearch, useSearchResults } from "./app-search";

export function SearchButton({ iconOnly = false }: { iconOnly?: boolean }) {
  const openSearch = useAppSearch();
  if (!iconOnly) return <SidebarSearch />;
  return <button type="button" className="icon-button" aria-label="Search Oxyyra" onClick={openSearch}>
    <Search size={17} aria-hidden="true" />
  </button>;
}

function SidebarSearch() {
  const area = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const data = useSearchResults(open, query);
  useEffect(() => {
    const element = input.current;
    function focus() { setOpen(true); element?.focus({ preventScroll: true }); element?.select(); }
    element?.addEventListener("oxyyra:focus-search", focus);
    return () => element?.removeEventListener("oxyyra:focus-search", focus);
  }, []);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !area.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return <div ref={area} className="sidebar-search-area" data-search-open={open} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.stopPropagation(); event.preventDefault(); input.current?.focus({ preventScroll: true }); setOpen(false); }
  }}>
    <form className="sidebar-search" role="search" aria-label="Sidebar search" onSubmit={event => {
      event.preventDefault(); area.current?.querySelector<HTMLAnchorElement>(".sidebar-search-results a")?.click();
    }}>
      <Search size={14} aria-hidden="true" />
      <input ref={input} data-sidebar-search aria-label="Search Oxyyra" aria-controls={open ? id : undefined} aria-keyshortcuts="Control+k Meta+k" placeholder="Search" value={query} maxLength={160} autoComplete="off" onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setOpen(true); }} onKeyDown={event => {
        if (event.key === "ArrowDown" && open) { event.preventDefault(); area.current?.querySelector<HTMLAnchorElement>(".sidebar-search-results a")?.focus(); }
      }} />
      {query ? <button type="button" aria-label="Clear sidebar search" onClick={() => { setQuery(""); setOpen(true); input.current?.focus(); }}><X size={13} /></button> : <kbd>Ctrl K</kbd>}
    </form>
    {open && <div id={id}><AppSearchResults inline query={query} {...data} close={() => setOpen(false)} input={input} /></div>}
  </div>;
}

export function SidebarIdentityMenu({ name, initials, detail, workspace = false, adminAccess = false }: { name: string; initials: string; detail: string; workspace?: boolean; adminAccess?: boolean }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 230, maxHeight: 320 });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    function place() {
      const bounds = trigger.current?.getBoundingClientRect();
      if (!bounds) return;
      const width = Math.min(Math.max(bounds.width, 230), innerWidth - 24);
      const height = Math.min(menu.current?.scrollHeight ?? 260, innerHeight - 24);
      const below = innerHeight - bounds.bottom - 12;
      const top = below >= height ? bounds.bottom + 6 : Math.max(12, bounds.top - height - 6);
      setPosition({ top, left: Math.max(12, Math.min(bounds.left, innerWidth - width - 12)), width, maxHeight: innerHeight - top - 12 });
    }
    place();
    const frame = requestAnimationFrame(() => menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true }));
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open]);
  function close() { menu.current?.hidePopover(); }
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") { event.stopPropagation(); return; }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
    items[next]?.focus();
  }
  return <>
    <button ref={trigger} type="button" className={`${workspace ? "workspace-card" : "user-row"} sidebar-identity-trigger`} popoverTarget={id} aria-haspopup="menu" aria-expanded={open} aria-label={workspace ? "Open workspace menu" : "Open account menu"}>
      <span className={workspace ? "workspace-mark" : "avatar"}>{initials}</span>
      <span><strong>{name}</strong><small>{detail}</small></span>
      <span className="sidebar-identity-chevron"><ChevronDown size={15} aria-hidden="true" /></span>
    </button>
    {mounted && createPortal(<div ref={menu} id={id} popover="auto" role="menu" aria-label={workspace ? "Workspace options" : "Account options"} className="sidebar-identity-menu" style={position}
      onToggle={event => setOpen((event.nativeEvent as ToggleEvent).newState === "open")} onKeyDown={keys}>
      <header><strong>{name}</strong><small>{detail}</small></header>
      {workspace ? <>
        <Link role="menuitem" href="/team" onClick={close}><Users size={15} />Team members</Link>
        <Link role="menuitem" href="/settings" onClick={close}><Settings size={15} />Workspace & account settings</Link>
      </> : <>
        <Link role="menuitem" href="/settings" onClick={close}><Settings size={15} />My account</Link>
        <Link role="menuitem" href="/billing" onClick={close}><CreditCard size={15} />Plan & billing</Link>
        {adminAccess && <Link role="menuitem" href="/admin" onClick={close}><ShieldCheck size={15} />Admin dashboard</Link>}
        <form action={signOut}><button role="menuitem" type="submit"><LogOut size={15} />Sign out</button></form>
      </>}
    </div>, document.body)}
  </>;
}
