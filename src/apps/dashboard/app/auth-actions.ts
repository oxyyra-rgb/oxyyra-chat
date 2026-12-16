"use server";

import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { createClient } from "../lib/supabase/server";
import { safeAuthNext } from "../lib/auth-navigation";
import { getGoogleClientId } from "../lib/google-identity";
import { clearPendingEmail, confirmationCallback, rememberPendingEmail } from "../lib/email-confirmation";

const messageUrl = (
  path: string,
  type: "error" | "message",
  message: string,
) => `${path}?${type}=${encodeURIComponent(message)}`;

type AuthFailure = {
  name?: string;
  message?: string;
  status?: number;
  code?: string;
};

function reportAuthFailure(operation: string, error: AuthFailure) {
  const safeDetails = {
    operation,
    name: error.name ?? "UnknownAuthError",
    status: error.status ?? "unknown",
    code: error.code ?? "unknown",
  };
  console.error("[Oxyyra Auth]", safeDetails);
}

function authErrorMessage(error: AuthFailure, fallback: string) {
  const message = error.message?.trim();
  const hasUsefulMessage = message && message !== "{}";
  const references = [
    error.code ? `code ${error.code}` : null,
    error.status ? `HTTP ${error.status}` : null,
  ].filter(Boolean);
  const suffix = references.length ? ` (${references.join(", ")})` : "";

  return `${hasUsefulMessage ? message : fallback}${suffix}`;
}

function isAdultDateOfBirth(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dateOfBirth = new Date(Date.UTC(year, month - 1, day));
  if (
    dateOfBirth.getUTCFullYear() !== year ||
    dateOfBirth.getUTCMonth() !== month - 1 ||
    dateOfBirth.getUTCDate() !== day ||
    year < 1900
  ) {
    return false;
  }

  const adultCutoff = new Date();
  adultCutoff.setUTCHours(23, 59, 59, 999);
  adultCutoff.setUTCFullYear(adultCutoff.getUTCFullYear() - 18);
  return dateOfBirth <= adultCutoff;
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/");
  const safeNext = safeAuthNext(next);
  // Keep any validated local destination, including a selected subscription.
  const loginErrorUrl = (message: string) => messageUrl("/login", "error", message) +
    (safeNext !== "/" ? `&next=${encodeURIComponent(safeNext)}` : "");

  if (!email || !password) {
    redirect(loginErrorUrl("Enter your email and password."));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      await rememberPendingEmail(email, safeNext);
      redirect("/auth/verify-email");
    }
    reportAuthFailure("signIn", error);
    redirect(
      loginErrorUrl(
        authErrorMessage(error, "We couldn’t sign you in. Please try again."),
      ),
    );
  }

  await clearPendingEmail();
  redirect(safeNext);
}

const googleNonceCookie = process.env.NODE_ENV === "production" ? "__Host-oxyyra-google-nonce" : "oxyyra-google-nonce";
const googleUnavailable = "Google sign-in is unavailable right now. Please use email or try again shortly.";

async function isGoogleRequestOriginAllowed() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  if (process.env.NODE_ENV === "production") return origin === "https://chat.oxyyra.com";
  return origin === `http://${requestHeaders.get("host")}` || origin === process.env.NEXT_PUBLIC_SITE_URL;
}

export async function prepareGoogleSignIn(): Promise<{ clientId: string; nonce: string } | { error: string }> {
  if (!await isGoogleRequestOriginAllowed()) return { error: googleUnavailable };
  try {
    const clientId = await getGoogleClientId();
    const nonce = randomBytes(32).toString("base64url");
    const cookieStore = await cookies();
    cookieStore.set(googleNonceCookie, `${nonce}.${Date.now()}`, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "strict", path: "/", maxAge: 600,
    });
    return { clientId, nonce: createHash("sha256").update(nonce).digest("hex") };
  } catch { return { error: googleUnavailable }; }
}

export async function finishGoogleSignIn(credential: string, requestedNext: string): Promise<{ next: string } | { error: string }> {
  if (!await isGoogleRequestOriginAllowed()) return { error: googleUnavailable };
  const cookieStore = await cookies();
  const stored = cookieStore.get(googleNonceCookie)?.value;
  // __Host- cookies must also keep Secure + Path=/ when being expired.
  cookieStore.set(googleNonceCookie, "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "strict", path: "/", maxAge: 0,
  });
  const match = stored && /^([\w-]{43})\.(\d{13})$/.exec(stored);
  if (!match || Date.now() - Number(match[2]) > 600000 || Number(match[2]) > Date.now() || typeof credential !== "string" || credential.length > 16000 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(credential)) return { error: "Your Google sign-in expired. Please try again." };
  try {
    const supabase = await createClient();
    // Supabase validates Google's signature, issuer, audience, expiry and nonce.
    // Never derive identity or permissions from an unverified JWT or email input.
    const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: credential, nonce: match[1] });
    if (error) return { error: "Google sign-in could not be completed. Please try again." };
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return { error: googleUnavailable };
    const { data: registration, error: registrationError } = await supabase.from("google_registrations").select("completed_at").eq("user_id", user.id).maybeSingle();
    if (registrationError) return { error: "We couldn’t check your account setup. Please try again." };
    const next = safeAuthNext(requestedNext);
    return { next: registration && !registration.completed_at ? `/onboarding?next=${encodeURIComponent(next)}` : next };
  } catch { return { error: googleUnavailable }; }
}

export async function completeGoogleRegistration(formData: FormData) {
  const next = safeAuthNext(formData.get("next"));
  const displayName = String(formData.get("displayName") ?? "").trim();
  const organizationName = `${displayName.slice(0,85)}'s workspace`;
  const dateOfBirth = String(formData.get("dateOfBirth") ?? "");
  const errorUrl = (message: string) => messageUrl("/onboarding", "error", message) + `&next=${encodeURIComponent(next)}`;
  if (!displayName || displayName.length > 100) redirect(errorUrl("Enter your name (up to 100 characters)."));
  if (!isAdultDateOfBirth(dateOfBirth)) redirect(errorUrl("You must be at least 18 to create an account."));
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/onboarding?next=" + encodeURIComponent(next))}`);
  const { error } = await supabase.rpc("complete_google_registration", { p_display_name: displayName, p_organization_name: organizationName, p_date_of_birth: dateOfBirth });
  if (error) redirect(errorUrl("We couldn’t finish your account. Please try again."));
  redirect(next);
}

export async function signUp(formData: FormData) {
  const next = safeAuthNext(formData.get("next"));
  const withNext = (url: string) => url + (next !== "/" ? `&next=${encodeURIComponent(next)}` : "");
  const displayName = String(formData.get("displayName") ?? "").trim();
  const organizationName = `${displayName.slice(0,85)}'s workspace`;
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const dateOfBirth = String(formData.get("dateOfBirth") ?? "").trim();

  if (!displayName || displayName.length > 100 || !email || password.length < 8) {
    redirect(
      withNext(messageUrl(
        "/signup",
        "error",
        "Complete every field and use at least 8 password characters.",
      )),
    );
  }
  if (!isAdultDateOfBirth(dateOfBirth)) {
    redirect(
      withNext(messageUrl(
        "/signup",
        "error",
        "You must be at least 18 to create an account.",
      )),
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: confirmationCallback(next),
      data: {
        display_name: displayName,
        organization_name: organizationName,
        adult_access_confirmed: true,
        adult_access_confirmed_at: new Date().toISOString(),
        age_assurance_method: "self_declared_date_of_birth",
      },
    },
  });

  if (error) {
    reportAuthFailure("signUp", error);
    redirect(
      withNext(messageUrl(
        "/signup",
        "error",
        error.status === 429
          ? "We’re receiving a lot of requests. Please wait a little, then try signing up again."
          : "We couldn’t create your account right now. Please try again shortly.",
      )),
    );
  }

  if (data.session) {
    await clearPendingEmail();
    redirect(next);
  }

  await rememberPendingEmail(email, next);
  redirect("/auth/verify-email");
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) {
    redirect(
      messageUrl(
        "/forgot-password",
        "error",
        "Enter the email address for your account.",
      ),
    );
  }

  const requestHeaders = await headers();
  const origin =
    requestHeaders.get("origin") ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  if (error) {
    reportAuthFailure("requestPasswordReset", error);
    redirect(
      messageUrl(
        "/forgot-password",
        "error",
        authErrorMessage(error, "Supabase could not send the reset email."),
      ),
    );
  }

  redirect(
    messageUrl(
      "/forgot-password",
      "message",
      "If an account exists for that email, a reset link is on its way.",
    ),
  );
}

export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (password.length < 8 || password !== confirmation) {
    redirect(
      messageUrl(
        "/reset-password",
        "error",
        "Passwords must match and contain at least 8 characters.",
      ),
    );
  }

  const supabase = await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) redirect(messageUrl("/forgot-password","message","Request a reset link, or sign in to change your password."));
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    reportAuthFailure("updatePassword", error);
    redirect(
      messageUrl(
        "/reset-password",
        "error",
        authErrorMessage(error, "Supabase could not update the password."),
      ),
    );
  }

  await supabase.auth.signOut();
  redirect(messageUrl("/login", "message", "Password updated. Sign in again."));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
