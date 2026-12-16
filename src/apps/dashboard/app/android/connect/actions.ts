"use server";

import { createClient } from "../../../lib/supabase/server";
import { androidPairingKey, androidConnectCallback } from "../../../lib/android-connect";

export async function connectAndroid(state: string, key: string) {
  if (!androidPairingKey(state, key)) return { error: "Open a fresh connection from the Android app." };
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user?.email) return { error: "Sign in again before connecting your phone." };
  const [live, controls, registration] = await Promise.all([
    supabase.rpc("current_client_session_valid"),
    supabase.from("client_access_controls").select("suspended,password_reset_required").eq("user_id", user.id).maybeSingle(),
    supabase.from("google_registrations").select("completed_at").eq("user_id", user.id).maybeSingle(),
  ]);
  if (live.error || !live.data || controls.error || registration.error || controls.data?.suspended || controls.data?.password_reset_required || registration.data && !registration.data.completed_at) return { error: "Finish your account setup or sign in again before connecting." };
  try {
    // Existing authenticated issuer; service-role credentials remain in the Edge Function.
    const { data, error: issueError } = await supabase.functions.invoke<{ tokenHash?: string }>("extension-auth", { body: { action: "issue" } });
    if (issueError || !data?.tokenHash) return { error: "Could not authorize the connection. Try again." };
    return { callback: androidConnectCallback(state, key, data.tokenHash) };
  } catch { return { error: "Could not connect. Start a fresh attempt from your phone." }; }
}
