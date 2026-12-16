import "server-only";

let cachedClient: { id: string; expires: number } | undefined;

// Discover only the public Web client ID from the existing provider. Never
// forward this authorize URL, its state, or any Supabase redirect to the browser.
export async function getGoogleClientId() {
  if (cachedClient && cachedClient.expires > Date.now()) return cachedClient.id;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) throw new Error("Google configuration unavailable");
  const endpoint = new URL("/auth/v1/authorize", base);
  endpoint.searchParams.set("provider", "google");
  const response = await fetch(endpoint, {
    headers: { apikey: key }, redirect: "manual", cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const location = response.headers.get("location");
  if (response.status !== 302 || !location) throw new Error("Google configuration unavailable");
  const target = new URL(location);
  const id = target.searchParams.get("client_id");
  if (target.origin !== "https://accounts.google.com" || !id || !/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)) throw new Error("Invalid Google configuration");
  cachedClient = { id, expires: Date.now() + 5 * 60 * 1000 };
  return id;
}
