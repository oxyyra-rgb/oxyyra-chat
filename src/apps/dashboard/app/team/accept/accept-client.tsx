"use client";

import { Check, LoaderCircle, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../../../lib/supabase/client";

export default function AcceptInviteClient({ token }: { token: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<"loading" | "success" | "error">(
    "loading",
  );
  const [message, setMessage] = useState("Checking your invitation…");

  useEffect(() => {
    async function accept() {
      const { data, error } = await supabase.functions.invoke<{
        organizationId?: string;
        error?: string;
      }>("team-members", {
        body: { action: "accept_invite", token },
      });
      if (error || !data?.organizationId) {
        setState("error");
        setMessage(
          data?.error === "invitation_email_mismatch"
            ? "Sign in with the email address that was invited."
            : "This invitation is invalid, expired, or has already been used.",
        );
        return;
      }
      setState("success");
      setMessage("You joined the workspace successfully.");
      window.setTimeout(() => window.location.assign("/team"), 1200);
    }
    void accept();
  }, [supabase, token]);

  return (
    <main className="invite-accept-page">
      <section>
        <span>
          {state === "loading" ? (
            <LoaderCircle className="spin" size={23} />
          ) : state === "success" ? (
            <Check size={23} />
          ) : (
            <Users size={23} />
          )}
        </span>
        <p className="eyebrow">OXYYRA TEAM</p>
        <h1>
          {state === "loading"
            ? "Joining workspace"
            : state === "success"
              ? "You’re in"
              : "Invitation unavailable"}
        </h1>
        <p>{message}</p>
      </section>
    </main>
  );
}
