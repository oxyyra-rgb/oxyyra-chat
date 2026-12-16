import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import DesktopConnectClient from "./desktop-connect-client";

export const metadata: Metadata = {
  title: "Connect Oxyyra Mini",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function DesktopConnectPage({ searchParams }: {
  searchParams: Promise<{ port?: string; state?: string }>;
}) {
  const params = await searchParams;
  // Accept a port and challenge, never an arbitrary callback URL or hostname.
  const port = typeof params.port === "string" && /^\d{4,5}$/.test(params.port) ? Number(params.port) : 0;
  const state = typeof params.state === "string" && /^[a-f0-9]{64}$/.test(params.state) ? params.state : "";
  const valid = port >= 1024 && port <= 65535 && Boolean(state);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    const next = valid ? `/desktop/connect?port=${port}&state=${state}` : "/desktop/connect";
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  return <DesktopConnectClient email={user.email ?? "your Oxyyra account"} port={valid ? port : 0} state={valid ? state : ""} />;
}
