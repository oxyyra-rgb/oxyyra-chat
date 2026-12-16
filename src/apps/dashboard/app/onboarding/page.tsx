import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "../../lib/supabase/server";
import { safeAuthNext } from "../../lib/auth-navigation";
import { completeGoogleRegistration, signOut } from "../auth-actions";

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const next = safeAuthNext(params.next);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/onboarding?next=" + encodeURIComponent(next))}`);
  const { data: registration, error } = await supabase.from("google_registrations").select("completed_at").eq("user_id", user.id).maybeSingle();
  if (!error && (!registration || registration.completed_at)) redirect(next.startsWith("/onboarding") ? "/" : next);
  const cutoff = new Date(); cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18);
  return <main className="auth-centered-page"><section className="auth-centered-card">
    <Link className="auth-brand" href="/"><Image src="/oxyyra-mark.svg" width={28} height={28} alt="" /><strong>Oxyyra</strong><span>Chat</span></Link>
    <p className="eyebrow">ONE LAST STEP</p><h1>Finish your account.</h1>
    <p>You’re signed in with Google. Add your details and confirm you’re 18 or older to continue.</p>
    {(params.error || error) && <div role="alert" className="auth-notice error">{params.error || "Account setup is unavailable. Please try again shortly."}</div>}
    <form action={completeGoogleRegistration}>
      <input type="hidden" name="next" value={next} />
      <label>Your name<input name="displayName" defaultValue={String(user.user_metadata?.full_name ?? "")} autoComplete="name" maxLength={100} required /></label>
      <label>Date of birth<input name="dateOfBirth" type="date" autoComplete="bday" min="1900-01-01" max={cutoff.toISOString().slice(0,10)} required /><small className="age-privacy-note">Used to confirm age eligibility; your date of birth is not stored.</small></label>
      <button className="auth-submit" type="submit" disabled={Boolean(error)}>Confirm & continue</button>
    </form>
    <form action={signOut}><button className="auth-onboarding-signout" type="submit">Use a different account</button></form>
  </section></main>;
}
