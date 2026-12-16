"use client";

import { useEffect, useRef } from "react";

// The keyboard can resize/pan the visual viewport without resizing CSS vh units.
// Anchor the workspace to that viewport instead of letting focus scroll the page.
export function useMobileWorkspaceViewport() {
  const shellRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const viewport = window.visualViewport;
    const mobile = window.matchMedia("(max-width: 760px)");
    let frame = 0;

    function update() {
      document.documentElement.classList.toggle("workspace-mobile-viewport", mobile.matches);
      if (!mobile.matches) {
        shell!.style.removeProperty("--workspace-viewport-height");
        shell!.style.removeProperty("--workspace-viewport-top");
        return;
      }
      // Preserve native pinch zoom rather than resizing the app to the zoom area.
      if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
      shell!.style.setProperty("--workspace-viewport-height", `${viewport?.height ?? window.innerHeight}px`);
      shell!.style.setProperty("--workspace-viewport-top", `${viewport?.offsetTop ?? 0}px`);
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }

    update();
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    mobile.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mobile.removeEventListener("change", schedule);
      document.documentElement.classList.remove("workspace-mobile-viewport");
      shell.style.removeProperty("--workspace-viewport-height");
      shell.style.removeProperty("--workspace-viewport-top");
    };
  }, []);

  return shellRef;
}
