import {
  createClient,
  type SupabaseClient,
  type SupportedStorage,
} from "@supabase/supabase-js";

const AUTH_STORAGE_KEY = "oxyyra-extension-auth";

const chromeStorage: SupportedStorage = {
  async getItem(key) {
    const stored = await chrome.storage.local.get(key);
    return typeof stored[key] === "string" ? stored[key] : null;
  },
  async setItem(key, value) {
    await chrome.storage.local.set({ [key]: value });
  },
  async removeItem(key) {
    await chrome.storage.local.remove(key);
  },
};

let client: SupabaseClient | null | undefined;

export function getSupabaseClient() {
  if (client !== undefined) return client;

  const environment = import.meta.env as Record<string, string | undefined>;
  const supabaseUrl = environment.WXT_PUBLIC_SUPABASE_URL;
  const publishableKey = environment.WXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    client = null;
    return client;
  }

  client = createClient(supabaseUrl, publishableKey, {
    auth: {
      storage: chromeStorage,
      storageKey: AUTH_STORAGE_KEY,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  return client;
}

export function getDashboardUrl(path = "") {
  const environment = import.meta.env as Record<string, string | undefined>;
  const baseUrl =
    environment.WXT_PUBLIC_DASHBOARD_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";
  return `${baseUrl}${path}`;
}
