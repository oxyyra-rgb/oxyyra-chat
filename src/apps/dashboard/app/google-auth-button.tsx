"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { finishGoogleSignIn, prepareGoogleSignIn } from "./auth-actions";

type GoogleIdentity = {
  initialize(options: { client_id: string; nonce: string; ux_mode: "popup"; auto_select: false; button_auto_select: false; callback: (response: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: { type: "standard"; theme: "outline"; size: "large"; text: "continue_with"; shape: "rectangular"; width: number }): void;
  cancel(): void;
};
declare global { interface Window { google?: { accounts: { id: GoogleIdentity } }; } }

const unavailable = "Google sign-in couldn’t load. Please use email or refresh this page.";

export default function GoogleAuthButton({ next = "/" }: { next?: string; source?: "login" | "signup" }) {
  const host = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [config, setConfig] = useState<{ clientId: string; nonce: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [rendered, setRendered] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    prepareGoogleSignIn().then(result => {
      if (!active) return;
      if ("error" in result) setError(result.error);
      else setConfig(result);
    }).catch(() => { if (active) setError(unavailable); });
    const timeout = setTimeout(() => { if (active && !window.google?.accounts.id) setError(unavailable); }, 20000);
    return () => { active = false; clearTimeout(timeout); };
  }, [attempt]);

  useEffect(() => {
    const identity = window.google?.accounts.id;
    const element = host.current;
    if (!scriptReady || !config || !identity || !element) return;
    let active = true;
    identity.initialize({
      client_id: config.clientId, nonce: config.nonce, ux_mode: "popup",
      auto_select: false, button_auto_select: false,
      callback: async response => {
        if (!active || busy.current) return;
        busy.current = true; setPending(true); setError("");
        try {
          const result = await finishGoogleSignIn(response.credential, next);
          if (!active) return;
          if ("next" in result) { window.location.assign(result.next); return; }
          setError(result.error);
        } catch { if (active) setError("Google sign-in could not be completed. Please try again."); }
        if (active) {
          busy.current = false; setPending(false); setRendered(false);
          setConfig(null); setAttempt(value => value + 1);
        }
      },
    });
    let width = 0;
    const render = () => {
      const nextWidth = Math.min(400, Math.floor(element.clientWidth));
      if (nextWidth < 200 || width === nextWidth) return;
      width = nextWidth; element.replaceChildren();
      identity.renderButton(element, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "rectangular", width });
      setRendered(true);
    };
    render();
    const observer = new ResizeObserver(render); observer.observe(element);
    return () => { active = false; observer.disconnect(); identity.cancel(); element.replaceChildren(); };
  }, [config, scriptReady, next]);

  return <div className="auth-google-form">
    <Script id="oxyyra-google-identity" src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setScriptReady(true)} onError={() => setError(unavailable)} />
    <div className="auth-google-identity" ref={host} hidden={pending} aria-label="Continue with Google" />
    {!rendered || pending ? <button className="auth-google" type="button" disabled>{pending ? "Signing you in…" : error ? "Google sign-in unavailable" : "Loading Google sign-in…"}</button> : null}
    {error ? <p className="auth-google-error" role="alert">{error}</p> : null}
    <noscript><p className="auth-google-error">Enable JavaScript for Google sign-in, or sign in with email below.</p></noscript>
  </div>;
}
