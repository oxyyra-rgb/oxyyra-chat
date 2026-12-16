import { ArrowRight, KeyRound } from "lucide-react";
import { updatePassword } from "../auth-actions";

type ResetPasswordPageProps = {
  searchParams: Promise<{ error?: string; required?: string }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const { error, required } = await searchParams;

  return (
    <main className="auth-centered-page">
      <div className="auth-brand">
        <img src="/oxyyra-mark.svg" alt="" />
        <strong>Oxyyra</strong>
        <span>Chat</span>
      </div>
      <section className="auth-centered-card">
        <span className="centered-icon"><KeyRound size={21} /></span>
        <p className="eyebrow">CHOOSE A NEW PASSWORD</p>
        <h1>Secure your account</h1>
        <p>Use at least 8 characters and avoid a password used elsewhere.</p>
        {required === "1" && <div className="auth-notice">Your administrator requires a new password before you can continue using Oxyyra.</div>}
        {error && <div className="auth-notice error">{error}</div>}
        <form action={updatePassword}>
          <label>
            New password
            <input
              name="password"
              type="password"
              placeholder="Enter a new password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <label>
            Confirm password
            <input
              name="confirmation"
              type="password"
              placeholder="Repeat the new password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </label>
          <button className="auth-submit" type="submit">
            Update password <ArrowRight size={16} />
          </button>
        </form>
      </section>
    </main>
  );
}
