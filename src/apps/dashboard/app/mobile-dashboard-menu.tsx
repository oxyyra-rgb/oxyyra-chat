"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import {CreditCounter} from "./ai-credits";

export default function MobileDashboardMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("mobile-nav-open", open);

    function closeOnEscape(event: KeyboardEvent) {
      if (event.target instanceof Element && event.target.closest('dialog[open], [popover]:popover-open, .sidebar-search-area[data-search-open="true"]')) return;
      if (event.key === "Escape") setOpen(false);
    }

    function closeAfterNavigation(event: Event) {
      const target = event.target;
      if (target instanceof Element && target.closest("a")) setOpen(false);
    }

    const sidebar = document.querySelector(".sidebar");
    document.addEventListener("keydown", closeOnEscape);
    sidebar?.addEventListener("click", closeAfterNavigation);

    return () => {
      root.classList.remove("mobile-nav-open");
      document.removeEventListener("keydown", closeOnEscape);
      sidebar?.removeEventListener("click", closeAfterNavigation);
    };
  }, [open]);

  return (
    <>
      <CreditCounter />
      <button
        className="mobile-dashboard-menu"
        type="button"
        aria-label={open ? "Close dashboard menu" : "Open dashboard menu"}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? <X size={19} /> : <Menu size={19} />}
      </button>
      <button
        className="mobile-nav-backdrop"
        type="button"
        aria-label="Close dashboard menu"
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
      />
    </>
  );
}
