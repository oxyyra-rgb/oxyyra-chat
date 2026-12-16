import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { isAdminAccount } from "../../../lib/admin-access";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const cookieName = "oxyyra-admin-pin";
const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/api/admin", maxAge: 8 * 60 * 60 };
const reply = (data: unknown, status: number) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site") return reply({ error: "Request origin is not allowed." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "JSON is required." }, 400);
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return reply({ error: "Sign in to continue." }, 401);
  if (!isAdminAccount(user)) return reply({ error: "Admin access is not available for this account." }, 403);
  const store = await cookies();
  try {
    const reader = request.body?.getReader(); if (!reader) return reply({ error: "Missing request." }, 400);
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 4500000) { await reader.cancel(); return reply({ error: "Request too large." }, 413); } chunks.push(value); }
    const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const input = JSON.parse(new TextDecoder().decode(bytes));
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return reply({ error: "Sign in to continue." }, 401);
    const migration=["billing_migration_preview","billing_migration_confirm"].includes(input.action);
    const destination=migration?new URL("/api/admin/billing-migration",process.env.NEXT_PUBLIC_OXYYRA_PAY_URL??"https://pay.oxyyra.com").toString():`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/admin-console`;
    const result = await fetch(destination, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, Authorization: `Bearer ${session.access_token}`, "x-oxyyra-admin-session": store.get(cookieName)?.value ?? "" },
      body: JSON.stringify(input), cache: "no-store", signal: AbortSignal.timeout(25000),
    });
    const data = await result.json();
    if (result.ok && data.session) {
      store.set(cookieName, data.session, options);
      delete data.session; // PIN-session secret never reaches browser JavaScript.
    } else if ([401,403,423].includes(result.status) || ["lock","status","pin_change"].includes(input.action)) {
      store.set(cookieName, "", { ...options, maxAge: 0 });
    }
    return reply(data, result.status);
  } catch { return reply({ error: "Admin connection failed. Please try again." }, 503); }
}
