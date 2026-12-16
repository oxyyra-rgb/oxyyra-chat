import Link from "next/link";
import AuthScene, { AuthSceneMark } from "../../auth-scene";
import { confirmationCodesEnabled, pendingEmail } from "../../../lib/email-confirmation";
import ConfirmationForm from "./confirmation-form";

export const metadata = { title: "Confirm your email | Oxyyra", robots: { index: false, follow: false } };

export default async function VerifyEmailPage() {
  const pending = await pendingEmail();
  const codesEnabled = confirmationCodesEnabled();
  return <AuthScene label="Confirm your email">
    <header className="auth-minimal-heading"><AuthSceneMark /><h1>Check your email</h1><p>{codesEnabled ? "Enter the code from Oxyyra to finish creating your account." : "Open your confirmation email to finish creating your account."}</p></header>
    <ConfirmationForm email={pending?.email} next={pending?.next} codesEnabled={codesEnabled} />
    <p className="auth-minimal-recovery">Can’t find it? Check your spam folder or contact <a href="mailto:support@oxyyra.com">support@oxyyra.com</a>.</p>
    <Link className="auth-minimal-recovery" href={`/login?next=${encodeURIComponent(pending?.next ?? "/")}`}>Back to log in</Link>
  </AuthScene>;
}
