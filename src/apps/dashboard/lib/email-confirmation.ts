import "server-only";

import { cookies } from "next/headers";
import { safeAuthNext } from "./auth-navigation";

const cookieName = process.env.NODE_ENV === "production"
  ? "__Host-oxyyra-pending-email" : "oxyyra-pending-email";
const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

export function confirmationCodesEnabled() {
  // Enable only after the branded OTP template and TrueHost SMTP are configured.
  return process.env.OXYYRA_EMAIL_CONFIRMATION_CODES_ENABLED === "true";
}

export function validConfirmationEmail(value: string) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function rememberPendingEmail(email: string, next: string) {
  if (!validConfirmationEmail(email)) return;
  (await cookies()).set(cookieName, Buffer.from(JSON.stringify({ email, next: safeAuthNext(next), at: Date.now() })).toString("base64url"), { ...options, maxAge: 3600 });
}

export async function pendingEmail(): Promise<{ email: string; next: string } | null> {
  try {
    const raw = (await cookies()).get(cookieName)?.value;
    if (!raw || raw.length > 4096) return null;
    const value = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (typeof value.email !== "string" || !validConfirmationEmail(value.email) || !Number.isFinite(value.at) || value.at > Date.now() || Date.now() - value.at > 3600000) return null;
    // This cookie is a convenience, never proof of identity. Auth verifies the OTP.
    return { email: value.email, next: safeAuthNext(value.next) };
  } catch { return null; }
}

export async function clearPendingEmail() {
  (await cookies()).set(cookieName, "", { ...options, maxAge: 0 });
}

export function confirmationCallback(next: string) {
  const origin = process.env.NODE_ENV === "production" ? "https://chat.oxyyra.com" : process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${origin}/auth/callback?next=${encodeURIComponent(safeAuthNext(next))}`;
}
