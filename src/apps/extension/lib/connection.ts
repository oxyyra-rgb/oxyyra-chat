import type { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "./supabase";

const INSTANCE_STORAGE_KEY = "oxyyra:extension-instance-id";

async function getInstanceId() {
  const stored = await chrome.storage.local.get(INSTANCE_STORAGE_KEY);
  const existing = stored[INSTANCE_STORAGE_KEY];
  if (typeof existing === "string" && existing.length > 20) {
    return existing;
  }

  const instanceId = crypto.randomUUID();
  await chrome.storage.local.set({ [INSTANCE_STORAGE_KEY]: instanceId });
  return instanceId;
}

export async function updateExtensionConnection(
  user: User,
  status: "connected" | "disconnected" = "connected",
) {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const instanceId = await getInstanceId();
  const now = new Date().toISOString();
  const { error } = await supabase.from("extension_connections").upsert(
    {
      user_id: user.id,
      instance_id: instanceId,
      label: "Chrome extension",
      status,
      last_seen_at: now,
    },
    { onConflict: "user_id,instance_id" },
  );

  if (error) {
    console.error("Unable to update extension connection", error);
    return false;
  }
  return true;
}
