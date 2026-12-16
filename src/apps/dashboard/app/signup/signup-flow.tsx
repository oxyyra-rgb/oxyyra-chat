"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { signUp } from "../auth-actions";
import AuthPasswordInput from "../auth-password-input";
import AuthSubmitButton from "../auth-submit-button";
import GoogleAuthButton from "../google-auth-button";
import { AuthSceneMark } from "../auth-scene";

export default function SignUpFlow({ error, next }: { error?: string; next?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState<"account" | "age">("account");
  const adultBirthDateLimit = new Date();
  adultBirthDateLimit.setUTCHours(0, 0, 0, 0);
  adultBirthDateLimit.setUTCFullYear(adultBirthDateLimit.getUTCFullYear() - 18);
  const maximumBirthDate = adultBirthDateLimit.toISOString().slice(0, 10);

  function continueToAgeCheck() {
    const accountFields =
      formRef.current?.querySelectorAll<HTMLInputElement>(
        "[data-signup-account]",
      ) ?? [];
    for (const field of accountFields) {
      if (!field.reportValidity()) return;
    }
    setStep("age");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      {error && <div className="auth-notice error">{error}</div>}
      {step === "account" && <header className="auth-minimal-heading">
        <AuthSceneMark /><h1>Create account</h1>
        <p>or <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} transitionTypes={["public-auth"]}>log in</Link></p>
      </header>}
      <form ref={formRef} action={signUp}>
        <input type="hidden" name="next" value={next ?? "/"} />
        <div hidden={step !== "account"} className="signup-form-step" onKeyDown={event => {
          if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
            event.preventDefault(); continueToAgeCheck();
          }
        }}>
            <label className="auth-minimal-field">
              <span>Your name</span>
              <input
                name="displayName"
                data-signup-account
                placeholder="Full name"
                autoComplete="name"
                maxLength={100}
                required
              />
            </label>
          <label className="auth-minimal-field">
            <span>Work email</span>
            <input
              name="email"
              data-signup-account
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
              placeholder="8+ characters"
              autoComplete="new-password"
              minLength={8}
              signupAccountField
            />
          </label>
          <button
            className="auth-minimal-submit"
            type="button"
            onClick={continueToAgeCheck}
          >
            Continue
          </button>
        </div>

        <div hidden={step !== "age"} className="signup-form-step age-check-step">
          <header className="auth-minimal-heading">
            <AuthSceneMark /><h1>Confirm your age</h1>
            <p>You must be 18 or older.</p>
          </header>

          <label className="auth-minimal-field">
            <span>Date of birth</span>
            <input
              name="dateOfBirth"
              type="date"
              disabled={step !== "age"}
              autoComplete="bday"
              min="1900-01-01"
              max={maximumBirthDate}
              onChange={(event) => {
                event.currentTarget.setCustomValidity(
                  event.currentTarget.value > maximumBirthDate
                    ? "You must be at least 18 to continue."
                    : "",
                );
              }}
              required
            />
          </label>

          <div className="auth-minimal-age-actions">
            <button
              className="auth-minimal-back"
              type="button"
              onClick={() => setStep("account")}
            >
              Back
            </button>
            <AuthSubmitButton label="Create account" pendingLabel="Creating account…" />
          </div>
        </div>
      </form>
      {step === "account" ? <><div className="auth-minimal-divider">or</div><GoogleAuthButton source="signup" next={next} /></> : null}
    </>
  );
}
