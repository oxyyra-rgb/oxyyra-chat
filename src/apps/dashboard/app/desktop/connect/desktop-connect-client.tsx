"use client";

import { Check, Monitor, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import styles from "./desktop-connect.module.css";

export default function DesktopConnectClient({ email, port, state }: { email: string; port: number; state: string }) {
  const [status, setStatus] = useState<"ready" | "connecting" | "connected" | "error">("ready");
  const pending = useRef(false);
  const valid = port >= 1024 && port <= 65535 && /^[a-f0-9]{64}$/.test(state);

  async function connect() {
    if (!valid || pending.current || status === "connected") return;
    pending.current = true;
    setStatus("connecting");
    try {
      // Existing authenticated issuer supplies a single-use token for this account.
      // Never forward the browser's cookies or its access/refresh tokens.
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke<{ tokenHash?: string }>("extension-auth", { body: { action: "issue" } });
      if (error || !data?.tokenHash) throw new Error("Connection could not be authorized.");
      const response = await fetch(`http://127.0.0.1:${port}/connect/${state}`, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokenHash: data.tokenHash }),
        signal: AbortSignal.timeout(30_000),
      });
      const result: { connected?: boolean } = await response.json();
      if (!response.ok || result.connected !== true) throw new Error("Connection was not confirmed.");
      setStatus("connected");
      // Clear the non-token pairing challenge from the visible URL after use.
      window.history.replaceState(null, "", "/desktop/connect");
    } catch {
      setStatus("error");
    } finally {
      pending.current = false;
    }
  }

  return <main className={styles.page}>
    <Link className={styles.brand} href="/">Oxyyra <span>mini</span></Link>
    <section className={styles.card}>
      <div className={styles.icon}>{status === "connected" ? <Check size={26} /> : <Monitor size={26} />}</div>
      <h1>{status === "connected" ? "Your mini is connected." : "Connect Oxyyra Mini"}</h1>
      <p>{status === "connected" ? "Return to the mini window. Your saved AI voice and settings are ready to use." : valid ? "Connect the mini running on this computer with your signed-in website account." : "Open Oxyyra Mini and choose Continue in browser to start a fresh connection."}</p>
      <div className={styles.account}><span>Website account</span><strong>{email}</strong></div>
      {valid && status !== "connected" && <>
        <button onClick={() => void connect()} disabled={status === "connecting"}>{status === "connecting" ? "Connecting…" : status === "error" ? "Try connection again" : "Connect Oxyyra Mini"}</button>
        <p className={styles.small}>If your browser asks to connect to apps on this computer, allow it for this connection. Keep the mini open.</p>
      </>}
      {status === "error" && <p role="alert" className={styles.error}>We couldn’t reach the mini. Check that it is still waiting, allow the browser’s local connection permission, or cancel in the mini and start again. No password needs to be entered in the mini.</p>}
      <Link className={styles.link} href="/settings">Go to website Settings ↗</Link>
      <footer><ShieldCheck size={17} /><span>Only connect a mini you opened yourself. A single-use token creates its own encrypted session; your website password and cookies stay here.</span></footer>
    </section>
  </main>;
}
