"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Smartphone, ShieldCheck } from "lucide-react";
import { connectAndroid } from "./actions";
import styles from "../../desktop/connect/desktop-connect.module.css";

export default function AndroidConnectClient({ email, state, pairingKey }: { email: string; state: string; pairingKey: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [callback, setCallback] = useState<string | null>(null);
  const pending = useRef(false);
  async function connect() {
    if (pending.current || !state || callback) return;
    pending.current = true; setBusy(true); setError("");
    try {
      const result = await connectAndroid(state, pairingKey);
      if (result.callback) {
        setCallback(result.callback);
        window.history.replaceState(null, "", "/android/connect");
        window.location.assign(result.callback);
      } else setError(result.error ?? "Could not connect. Try again.");
    } catch { setError("Could not connect. Start a fresh attempt from your phone."); }
    finally { pending.current = false; setBusy(false); }
  }
  return <main className={styles.page}>
    <Link className={styles.brand} href="/">Oxyyra <span>Chat</span></Link>
    <section className={styles.card}>
      <div className={styles.icon}><Smartphone size={28} /></div>
      <h1>{callback ? "Return to Oxyyra." : "Connect your Android app."}</h1>
      <p>{state ? "Continue with this account on the phone where you started sign-in." : "Open Oxyyra on your phone and choose Continue with Google to start a fresh connection."}</p>
      <div className={styles.account}><span>Connect as</span><strong>{email}</strong></div>
      {callback ? <a className={styles.link} href={callback}>Open Oxyyra Chat →</a> : state && <button onClick={() => void connect()} disabled={busy}>{busy ? "Connecting…" : "Connect Oxyyra Chat"}</button>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <footer><ShieldCheck size={17} /><span>Only connect a phone you opened yourself. An encrypted, single-use handoff creates its own session. Your website password and cookies stay here.</span></footer>
    </section>
  </main>;
}
