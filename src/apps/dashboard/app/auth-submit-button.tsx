"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle } from "lucide-react";

export default function AuthSubmitButton({ label = "Enter", pendingLabel = "Signing in…" }: { label?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return <button className="auth-minimal-submit" type="submit" disabled={pending} aria-busy={pending}>
    {pending && <LoaderCircle className="auth-submit-spinner" size={16} aria-hidden="true" />}
    <span aria-live="polite">{pending ? pendingLabel : label}</span>
  </button>;
}
