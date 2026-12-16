"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Chrome,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../../../lib/supabase/client";

type ConnectionState =
  | "checking"
  | "connecting"
  | "connected"
  | "missing"
  | "error";

type ExtensionEvent = {
  source?: string;
  type?: string;
  connected?: boolean;
  email?: string | null;
};

export default function ExtensionConnectClient({ email }: { email: string }) {
  const [state, setState] = useState<ConnectionState>("checking");
  const [connectedEmail, setConnectedEmail] = useState(email);
  const startedRef = useRef(false);

  const connectExtension = useCallback(async () => {
    if (startedRef.current) return;
    startedRef.current = true;
    setState("connecting");

    const supabase = createClient();
    const { data, error } = await supabase.functions.invoke<{
      tokenHash?: string;
      error?: string;
    }>("extension-auth", { body: { action: "issue" } });

    if (error || !data?.tokenHash) {
      setState("error");
      startedRef.current = false;
      return;
    }

    window.postMessage(
      {
        source: "oxyyra-website",
        type: "OXYYRA_EXTENSION_CONNECT",
        tokenHash: data.tokenHash,
      },
      window.location.origin,
    );
  }, []);

  useEffect(() => {
    const listener = (event: MessageEvent<ExtensionEvent>) => {
      if (
        event.source !== window ||
        event.origin !== window.location.origin ||
        event.data?.source !== "oxyyra-extension"
      ) {
        return;
      }

      const sameAccount = typeof event.data.email === "string"
        && event.data.email.trim().toLowerCase() === email.trim().toLowerCase();
      if (event.data.type === "OXYYRA_EXTENSION_PRESENT") {
        if (event.data.connected === true && sameAccount) {
          setConnectedEmail(event.data.email || email);
          setState("connected");
          return;
        }
        void connectExtension();
      }

      if (event.data.type === "OXYYRA_EXTENSION_CONNECTED") {
        if (event.data.connected !== true || !sameAccount) {
          setState("error");
          startedRef.current = false;
          return;
        }
        setConnectedEmail(event.data.email || email);
        setState("connected");
      }

      if (event.data.type === "OXYYRA_EXTENSION_CONNECTION_FAILED") {
        setState("error");
        startedRef.current = false;
      }
    };

    window.addEventListener("message", listener);
    window.postMessage(
      {
        source: "oxyyra-website",
        type: "OXYYRA_EXTENSION_PING",
      },
      window.location.origin,
    );

    const missingTimer = window.setTimeout(() => {
      setState((current) =>
        current === "checking" ? "missing" : current,
      );
    }, 2_500);

    return () => {
      window.removeEventListener("message", listener);
      window.clearTimeout(missingTimer);
    };
  }, [connectExtension, email]);

  const openExtension = () => {
    window.postMessage(
      {
        source: "oxyyra-website",
        type: "OXYYRA_OPEN_EXTENSION",
      },
      window.location.origin,
    );
  };

  return (
    <main className="extension-connect-page">
      <nav>
        <Link href="/">
          <img src="/oxyyra-mark.svg" alt="" />
          <strong>Oxyyra</strong>
        </Link>
        <Link href="/">
          <ArrowLeft size={14} /> Dashboard
        </Link>
      </nav>

      <section className="extension-connect-shell">
        <div className="extension-connect-art" aria-hidden="true">
          <img src="/auth-slide-ribbon.jpeg" alt="" />
          <div>
            <img src="/oxyyra-mark.svg" alt="" />
            <span>Website</span>
            <i>↔</i>
            <Chrome size={30} />
            <span>Extension</span>
          </div>
        </div>

        <article className="extension-connect-card">
          <span className="extension-connect-icon">
            {state === "connected" ? (
              <Check size={24} />
            ) : state === "checking" || state === "connecting" ? (
              <LoaderCircle className="spin" size={24} />
            ) : (
              <Chrome size={24} />
            )}
          </span>
          <p>ONE OXYYRA ACCOUNT</p>
          <h1>
            {state === "connected"
              ? "Extension connected."
              : state === "missing"
                ? "Install Oxyyra first."
                : state === "error"
                  ? "Connection needs another try."
                  : "Connecting your extension…"}
          </h1>
          <div className="extension-connect-copy">
            {state === "connected"
              ? `${connectedEmail} is now signed in on this Chrome extension.`
              : state === "missing"
                ? "This browser did not detect the Oxyyra extension. Install or reload it, then return here."
                : state === "error"
                  ? "Oxyyra could not finish the secure handoff. Reload the extension and try again."
                  : `Using the active website session for ${email}. No password is shared with the extension.`}
          </div>

          {state === "connected" ? (
            <div className="extension-connect-actions">
              <button type="button" onClick={openExtension}>
                Open extension <ArrowRight size={15} />
              </button>
              <Link href="/training">Train your AI voice</Link>
            </div>
          ) : state === "missing" ? (
            <div className="extension-connect-actions">
              <Link className="extension-connect-primary" href="/download">
                Download extension <ArrowRight size={15} />
              </Link>
              <button
                className="extension-connect-secondary"
                type="button"
                onClick={() => window.location.reload()}
              >
                I installed it · Check again
              </button>
            </div>
          ) : state === "error" ? (
            <div className="extension-connect-actions">
              <button
                type="button"
                onClick={() => {
                  startedRef.current = false;
                  setState("checking");
                  window.postMessage(
                    {
                      source: "oxyyra-website",
                      type: "OXYYRA_EXTENSION_PING",
                    },
                    window.location.origin,
                  );
                }}
              >
                Try again <ArrowRight size={15} />
              </button>
            </div>
          ) : (
            <div className="extension-connect-progress">
              <i><b /></i>
              <span>Securely checking this Chrome browser</span>
            </div>
          )}

          <footer>
            <ShieldCheck size={16} />
            <span>
              Oxyyra uses a single-use connection token. Your password and
              website cookies stay with the website.
            </span>
          </footer>
        </article>
      </section>
    </main>
  );
}
