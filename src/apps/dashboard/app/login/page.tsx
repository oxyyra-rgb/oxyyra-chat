import Link from "next/link";
import { signIn } from "../auth-actions";
import AuthPasswordInput from "../auth-password-input";
import AuthSubmitButton from "../auth-submit-button";
import GoogleAuthButton from "../google-auth-button";
import AuthScene, { AuthSceneMark } from "../auth-scene";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    message?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <AuthScene>
          <header className="auth-minimal-heading">
            <AuthSceneMark />
            <h1>Log in</h1>
            <p>or <Link href={`/signup${params.next ? `?next=${encodeURIComponent(params.next)}` : ""}`} transitionTypes={["public-auth"]}>create an account</Link></p>
          </header>
          {params.error && (
            <div className="auth-notice error">{params.error}</div>
          )}
          {params.message && (
            <div className="auth-notice success">{params.message}</div>
          )}
          <form action={signIn}>
            <input type="hidden" name="next" value={params.next ?? "/"} />
            <label className="auth-minimal-field">
              <span>Work email</span>
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>
            <label className="auth-minimal-field">
              <span>Password</span>
              <AuthPasswordInput
                name="password"
                placeholder="Your password"
                autoComplete="current-password"
              />
            </label>
            <AuthSubmitButton />
          </form>
          <Link className="auth-minimal-recovery" href="/forgot-password">Forgot password?</Link>
          <div className="auth-minimal-divider">or</div>
          <GoogleAuthButton next={params.next} />
    </AuthScene>
  );
}
