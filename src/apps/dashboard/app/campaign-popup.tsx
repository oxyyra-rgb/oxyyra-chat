"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { X } from "lucide-react";
import styles from "./campaign-popup.module.css";
type Popup = { id: string; title: string; message: string; image_path: string; button_label: string; button_url: string; revision: number };
const protectedPath = (path: string) => ["/admin", "/login", "/signup", "/auth", "/desktop", "/reset-password", "/forgot-password", "/suspended"].some(p => path.startsWith(p));
export default function CampaignPopup() {
  const path = usePathname(), [popup, setPopup] = useState<Popup | null>(null), dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    setPopup(null); if (protectedPath(path)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const r = await fetch(`/api/campaigns?screen=${encodeURIComponent(path)}`, { cache: "no-store", signal: controller.signal });
        const data = await r.json();
        const selected = (data.campaigns as Popup[]).find(c => {
          try { return Number(localStorage.getItem(`oxyyra-campaign:${c.id}:${c.revision}`) ?? 0) < Date.now() - 86400000; } catch { return true; }
        });
        if (!controller.signal.aborted && selected) setPopup(selected);
      } catch { /* Marketing never blocks the workspace if unavailable. */ }
    }, 1800);
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [path]);
  function close() { if (popup) { try { localStorage.setItem(`oxyyra-campaign:${popup.id}:${popup.revision}`, String(Date.now())); } catch {} } setPopup(null); }
  useEffect(() => {
    if (!popup) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLButtonElement>("button")?.focus();
    function key(event: KeyboardEvent) {
      // Native dialogs are above this marketing overlay. Their own Escape/Tab
      // handling must remain in control while a support or billing chat is open.
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") { event.preventDefault(); close(); }
      if (event.key === "Tab") {
        const items = dialog.current?.querySelectorAll<HTMLElement>("button,a[href]"); if (!items?.length) return;
        if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus(); }
        else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus(); }
      }
    }
    document.addEventListener("keydown", key); return () => { document.removeEventListener("keydown", key); previous?.focus(); };
    // The effect is bound to the displayed popup, including its dismiss identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [popup]);
  if (!popup || protectedPath(path)) return null;
  return <div className={styles.backdrop} onClick={e => { if (e.target === e.currentTarget) close(); }}><section ref={dialog} className={styles.popup} role="dialog" aria-modal="true" aria-labelledby="campaign-title" aria-describedby="campaign-message"><button onClick={close} className={styles.close} aria-label="Dismiss campaign"><X size={18} /></button>{popup.image_path && <Image width={600} height={350} unoptimized src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/campaign-images/${popup.image_path}`} alt={popup.title} />}<div><h2 id="campaign-title">{popup.title}</h2><p id="campaign-message">{popup.message}</p>{popup.button_label && popup.button_url && <a href={popup.button_url} onClick={close}>{popup.button_label}</a>}</div></section></div>;
}
