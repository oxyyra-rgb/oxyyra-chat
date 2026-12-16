import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";
import { safeAuthNext } from "../../../lib/auth-navigation";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const safeNext = safeAuthNext(url.searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: registration, error: registrationError } = await supabase.from("google_registrations").select("completed_at").eq("user_id", user.id).maybeSingle();
        if (!registrationError) {
          const destination = registration && !registration.completed_at ? `/onboarding?next=${encodeURIComponent(safeNext)}` : safeNext;
          return NextResponse.redirect(new URL(destination, url.origin), { headers: { "Cache-Control": "no-store" } });
        }
      }
    }
  }

  const loginUrl = new URL("/login", url.origin);
  loginUrl.searchParams.set(
    "error",
    url.searchParams.get("error") === "access_denied" ? "Google sign-in was cancelled. You can try again or use email." : "Sign-in could not be completed. Please try again.",
  );
  loginUrl.searchParams.set("next", safeNext);
  return NextResponse.redirect(loginUrl, { headers: { "Cache-Control": "no-store" } });
}
