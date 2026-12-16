"use server";

import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { safeAuthNext } from "../../../lib/auth-navigation";
import { clearPendingEmail, confirmationCallback, rememberPendingEmail, validConfirmationEmail } from "../../../lib/email-confirmation";

export type ConfirmationState = { error?: string; message?: string; sentAt?: number };

export async function confirmEmail(_state: ConfirmationState, form: FormData): Promise<ConfirmationState> {
  const email = String(form.get("email") ?? "").trim();
  const token = String(form.get("code") ?? "").trim();
  const next = safeAuthNext(form.get("next"));
  if (!validConfirmationEmail(email) || !/^\d{6,10}$/.test(token)) return { error: "Enter your email and the code from your latest confirmation email." };
  try {
    const client = await createClient();
    const { data, error } = await client.auth.verifyOtp({ email, token, type: "email" });
    if (error) return { error: error.status === 429 ? "Too many attempts. Wait a little before trying again." : "That code is invalid or has expired. Use the newest code, or request another." };
    if (!data.session || !data.user?.email_confirmed_at || data.user.email?.toLowerCase() !== email.toLowerCase()) {
      await client.auth.signOut({ scope: "local" });
      return { error: "We couldn’t confirm your email. Please request a new code." };
    }
    await clearPendingEmail();
  } catch {
    // Never expose provider errors, email addresses or OTPs in logs or responses.
    return { error: "We couldn’t confirm your email right now. Please try again." };
  }
  redirect(next);
}

export async function resendConfirmation(_state: ConfirmationState, form: FormData): Promise<ConfirmationState> {
  const email = String(form.get("email") ?? "").trim();
  const next = safeAuthNext(form.get("next"));
  if (!validConfirmationEmail(email)) return { error: "Enter the email you used to sign up." };
  try {
    const client = await createClient();
    // Native Auth applies the delivery cooldown and rate limits across devices.
    const { error } = await client.auth.resend({ type: "signup", email, options: { emailRedirectTo: confirmationCallback(next) } });
    if (error) return { error: error.status === 429 ? "Please wait before requesting another email." : "We couldn’t send another email right now. Please try again shortly." };
    await rememberPendingEmail(email, next);
    // Do not reveal whether the email belongs to an existing account.
    return { message: "If your account is waiting for confirmation, a new email is on its way. Check spam too.", sentAt: Date.now() };
  } catch { return { error: "Email delivery is unavailable right now. Please try again shortly." }; }
}
