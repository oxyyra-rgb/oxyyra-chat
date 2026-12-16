"use client";

import { Children, isValidElement, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, LockKeyhole } from "lucide-react";

type OptionProps = { value?: string | number; children: ReactNode; disabled?: boolean; "data-detail"?: string };

function menuPosition(trigger: HTMLButtonElement, height: number, menuWidth?:number, placement="auto") {
  const bounds = trigger.getBoundingClientRect();
  const below = window.innerHeight - bounds.bottom - 12;
  const above = bounds.top - 12;
  const upwards = placement==="above"&&above>100 || below < Math.min(height, 160) && above > below;
  const width=Math.min(menuWidth??bounds.width,window.innerWidth-16);
  const maxHeight = Math.min(height, Math.max(100, upwards ? above : below));
  return { top: upwards ? bounds.top - maxHeight - 6 : bounds.bottom + 6,
    left: Math.max(8, Math.min(bounds.left, window.innerWidth - width - 8)), width, maxHeight };
}

// Shared, keyboard-accessible selector. Options are rendered here, never by the browser.
export default function SettingsSelect({ label, value, onChange, children, disabled = false, icon, menuWidth, placement="auto", menuClassName="" }: {
  label: string; value: string | number; onChange: (value: string) => void; children: ReactNode; disabled?: boolean;
  icon?:ReactNode; menuWidth?:number; placement?:"auto"|"above"; menuClassName?:string;
}) {
  const options = Children.toArray(children).filter(isValidElement<OptionProps>).map((child) => ({
    value: String(child.props.value ?? child.props.children), label: child.props.children,
    text: String(child.props.children), disabled: Boolean(child.props.disabled), detail: child.props["data-detail"],
  }));
  const selected = options.findIndex((option) => option.value === String(value));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0, maxHeight: 280 });
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const id = useId();
  const menuHeight = Math.min(280, options.reduce((total, option) => total + (option.detail ? 65 : 44), 12));

  function show() {
    if (disabled || !trigger.current || trigger.current.matches(":disabled")) return;
    setPosition(menuPosition(trigger.current, menuHeight,menuWidth,placement));
    setActive(selected >= 0 && !options[selected]?.disabled ? selected : Math.max(0, options.findIndex((option) => !option.disabled)));
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !menu.current?.contains(target)) setOpen(false);
    }
    function scroll(event: Event) {
      if (menu.current?.contains(event.target as Node) || !trigger.current) return;
      // A click may first scroll a distant field into view. Keep the popup anchored
      // through that pending scroll event rather than closing immediately after open.
      const bounds = trigger.current.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) setOpen(false);
      else setPosition(menuPosition(trigger.current, menuHeight,menuWidth,placement));
    }
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open, menuHeight,menuWidth,placement]);

  useEffect(() => {
    if (open) menu.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function choose(index: number) {
    const option = options[index];
    if (disabled || !option || option.disabled) return;
    onChange(option.value);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function keyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Escape" || event.key === "Tab") { if(open&&event.key==="Escape"){event.preventDefault();event.stopPropagation();} setOpen(false); return; }
    if (["ArrowDown", "ArrowUp", "Home", "End", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (!open) { show(); return; }
      if (event.key === "Enter" || event.key === " ") { choose(active); return; }
      const enabled = options.map((option, index) => option.disabled ? -1 : index).filter((index) => index >= 0);
      if (!enabled.length) return;
      if (event.key === "Home") setActive(enabled[0]!);
      else if (event.key === "End") setActive(enabled.at(-1)!);
      else setActive(enabled[(enabled.indexOf(active) + (event.key === "ArrowUp" ? -1 : 1) + enabled.length) % enabled.length]!);
    } else if (event.key.length === 1) {
      event.preventDefault();
      const now = Date.now();
      search.current = { text: (now - search.current.time < 700 ? search.current.text : "") + event.key.toLowerCase(), time: now };
      const match = options.findIndex((option) => !option.disabled && option.text.toLowerCase().startsWith(search.current.text));
      if (match >= 0) { if (!open) show(); setActive(match); }
    }
  }

  return <span className="settings-select">
    <button ref={trigger} type="button" className="settings-select-trigger" role="combobox" aria-label={label}
      aria-expanded={open} aria-haspopup="listbox" aria-controls={open ? id : undefined}
      aria-activedescendant={open ? `${id}-${active}` : undefined} disabled={disabled} title={icon?`Active plugin: ${options[selected]?.text??"Choose a plugin"}`:undefined}
      onClick={() => open ? setOpen(false) : show()} onKeyDown={keyDown}>
      {icon??<><span><span className="settings-select-value">{options[selected]?.label ?? "Choose an option"}</span>
        {options[selected]?.detail && <small>{options[selected].detail}</small>}</span>
      <ChevronDown size={16} aria-hidden="true" /></>}
    </button>
    {open && !disabled && createPortal(<div id={id} ref={menu} role="listbox" aria-label={label}
      className={`settings-select-menu ${menuClassName}`} style={position}>
      {options.map((option, index) => <button key={option.value} id={`${id}-${index}`} data-index={index}
        type="button" role="option" tabIndex={-1} aria-selected={index === selected} aria-disabled={option.disabled}
        disabled={option.disabled} className={`settings-select-option ${index === active ? "highlighted" : ""}`}
        onPointerDown={(event) => event.preventDefault()} onMouseEnter={() => !option.disabled && setActive(index)} onClick={() => choose(index)}>
        <span><span>{option.label}</span>{option.detail && <small>{option.detail}</small>}</span>
        {option.disabled ? <LockKeyhole size={14} aria-hidden="true" /> : index === selected ? <Check size={15} aria-hidden="true" /> : null}
      </button>)}
    </div>, trigger.current?.closest("dialog") ?? document.body)}
  </span>;
}
