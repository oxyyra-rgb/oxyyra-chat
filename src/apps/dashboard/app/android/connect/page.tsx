import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { androidPairingKey } from "../../../lib/android-connect";
import AndroidConnectClient from "./android-connect-client";

export const metadata: Metadata = { title: "Connect Oxyyra Android", robots: { index: false, follow: false }, referrer: "no-referrer" };
export default async function AndroidConnectPage({ searchParams }: { searchParams: Promise<{ state?: string; key?: string }> }) {
  const { state = "", key = "" } = await searchParams;
  const valid = Boolean(androidPairingKey(state, key));
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(valid ? `/android/connect?state=${state}&key=${key}` : "/android/connect")}`);
  return <AndroidConnectClient email={user.email ?? "your account"} state={valid ? state : ""} pairingKey={valid ? key : ""} />;
}
