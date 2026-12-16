"use client";

import { useActionState, useEffect, useState } from "react";
import AuthSubmitButton from "../../auth-submit-button";
import { confirmEmail, resendConfirmation, type ConfirmationState } from "./actions";

export default function ConfirmationForm({ email = "", next = "/", codesEnabled = true }: { email?: string; next?: string; codesEnabled?: boolean }) {
  const [address, setAddress] = useState(email);
  const [code, setCode] = useState("");
  const [verified, verifyAction] = useActionState<ConfirmationState, FormData>(confirmEmail, {});
  const [resent, resendAction, resending] = useActionState<ConfirmationState, FormData>(resendConfirmation, {});
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!resent.sentAt) return;
    const tick = () => setRemaining(Math.max(0, Math.ceil((resent.sentAt! + 60000 - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [resent.sentAt]);
  return <>
    <form action={verifyAction}>
      <input type="hidden" name="next" value={next} />
      <label className="auth-minimal-field"><span>Email address</span><input name="email" type="email" autoComplete="email" maxLength={254} value={address} onChange={event => setAddress(event.target.value)} required /></label>
      {codesEnabled && <>
        <label className="auth-minimal-field"><span>Confirmation code</span><input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="Enter your code" value={code} onChange={event => setCode(event.target.value)} pattern="[0-9]{6,10}" minLength={6} maxLength={10} required aria-describedby={verified.error ? "confirmation-error" : undefined} style={{ fontVariantNumeric: "tabular-nums", letterSpacing: ".18em" }} /></label>
        {verified.error && <p id="confirmation-error" className="auth-notice error" role="alert">{verified.error}</p>}
        <AuthSubmitButton label="Confirm email" pendingLabel="Confirming…" />
      </>}
    </form>
    <form action={resendAction}>
      <input type="hidden" name="email" value={address} />
      <input type="hidden" name="next" value={next} />
      <button className="auth-minimal-recovery auth-confirm-resend" type="submit" disabled={resending || remaining > 0 || !address} aria-busy={resending}>{resending ? "Sending…" : remaining ? `Send again in ${remaining}s` : "Send another confirmation email"}</button>
      <div aria-live="polite">{resent.error && <p className="auth-notice error" role="alert">{resent.error}</p>}{resent.message && <p className="auth-notice success">{resent.message}</p>}</div>
    </form>
  </>;
}
