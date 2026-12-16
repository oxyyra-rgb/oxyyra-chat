"use client";

import {Archive, MoreHorizontal, Pencil, Trash2} from "lucide-react";
import {useEffect, useId, useRef, useState} from "react";

type Props = {title: string; archived: boolean; onRename: () => void; onArchive: () => void; onDelete: () => void};

export default function HistoryActions({title, archived, onRename, onArchive, onDelete}: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{top: number; left: number} | null>(null);

  useEffect(() => {
    if (!position) return;
    const frame = requestAnimationFrame(() => menu.current?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll: true}));
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setPosition(null);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setPosition(null);
      trigger.current?.focus();
    };
    const close = () => setPosition(null);
    const scroll = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key, true);
    document.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", close);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);

  const run = (action: () => void) => {
    setPosition(null);
    trigger.current?.focus();
    action();
  };

  return <div className="history-row-menu" ref={root}>
    <button ref={trigger} type="button" className="history-menu-trigger" aria-label={`Options for ${title}`} aria-haspopup="menu" aria-expanded={Boolean(position)} aria-controls={position ? id : undefined} onClick={() => {
      if (position) {setPosition(null); return;}
      const box = trigger.current?.getBoundingClientRect();
      if (box) setPosition({left: Math.max(8, Math.min(box.right - 160, window.innerWidth - 168)), top: Math.max(8, Math.min(box.bottom + 5, window.innerHeight - 140))});
    }}><MoreHorizontal size={17}/></button>
    {position && <div ref={menu} id={id} className="history-options-menu" role="menu" aria-label={`Conversation options for ${title}`} style={position} onBlur={event => {
      if (!root.current?.contains(event.relatedTarget as Node | null)) setPosition(null);
    }} onKeyDown={event => {
      const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      let index: number | undefined;
      if (event.key === "ArrowDown") index = (current + 1) % items.length;
      if (event.key === "ArrowUp") index = (current - 1 + items.length) % items.length;
      if (event.key === "Home") index = 0;
      if (event.key === "End") index = items.length - 1;
      if (index !== undefined) {event.preventDefault(); items[index]?.focus();}
    }}>
      <button type="button" role="menuitem" onClick={() => run(onRename)}><Pencil size={14}/>Rename</button>
      <button type="button" role="menuitem" onClick={() => run(onArchive)}><Archive size={14}/>{archived ? "Restore" : "Archive"}</button>
      <button type="button" role="menuitem" className="delete" onClick={() => run(onDelete)}><Trash2 size={14}/>Delete</button>
    </div>}
  </div>;
}
