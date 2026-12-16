"use client";

import type {} from "react/canary";
import { ViewTransition, type ReactNode } from "react";

// Next's route transitions handle snapshots and fall back to normal navigation
// in browsers without View Transitions support. No timers delay navigation.
export default function PublicPageTransition({ children }: { children: ReactNode }) {
  return <ViewTransition name="oxyyra-public-page" default="none"
    share={{ "public-auth": "oxyyra-page-crossfade", default: "none" }}
    enter={{ "public-auth": "oxyyra-page-enter", default: "none" }}
    exit={{ "public-auth": "oxyyra-page-exit", default: "none" }}>
    {children}
  </ViewTransition>;
}
