import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import Link from "next/link";
import { requestPasswordReset } from "../auth-actions";

type ForgotPasswordPageProps = {
  searchParams: Promise<{ error?: string; message?: string }>;
};

export default async function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  const params = await searchParams;

  return (
    <main className="auth-centered-page">
      <Link className="auth-brand" href="/login">
        <img src="/oxyyra-mark.svg" alt="" />
        <strong>Oxyyra</strong>
        <span>Chat</span>
      </Link>
      <section className="auth-centered-card">
        <span className="centered-icon"><Mail size={21} /></span>
        <p className="eyebrow">PASSWORD RECOVERY</p>
        <h1>Reset your password</h1>
        <p>
          Enter your work email and we’ll send you a secure password-reset link.
        </p>
        {params.error && <div className="auth-notice error">{params.error}</div>}
        {params.message && (
          <div className="auth-notice success">{params.message}</div>
        )}
        <form action={requestPasswordReset}>
          <label>
            Work email
            <input
              name="email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              required
            />
          </label>
          <button className="auth-submit" type="submit">
            Send reset link <ArrowRight size={16} />
          </button>
        </form>
        <Link className="auth-back centered" href="/login">
          <ArrowLeft size={14} /> Back to sign in
        </Link>
      </section>
    </main>
  );
}
