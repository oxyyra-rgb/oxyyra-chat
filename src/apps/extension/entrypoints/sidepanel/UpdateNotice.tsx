import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import {
  availableUpdate, CHECK_INTERVAL_MS, DOWNLOAD_URL, SNOOZE_MS, snoozeUpdate,
  type ExtensionRelease,
} from "../../lib/extension-updates";

export default function UpdateNotice() {
  const [release, setRelease] = useState<ExtensionRelease | null>(null);
  const dismissed = useRef<{ version: string; until: number } | null>(null);

  useEffect(() => {
    let active = true;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await availableUpdate(chrome.runtime.getManifest().version);
        if (active) setRelease(next && dismissed.current?.version === next.version && dismissed.current.until > Date.now() ? null : next);
      } catch { /* Optional update checks never block the extension. */ }
    };
    void check();
    const timer = window.setInterval(() => void check(), CHECK_INTERVAL_MS);
    const visible = () => { void check(); };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("focus", visible);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("focus", visible);
    };
  }, []);

  if (!release) return null;
  return (
    <aside className="extension-update" aria-label="Extension update available">
      <div className="extension-update-copy" role="status">
        <span className="extension-update-icon"><Download size={16} aria-hidden="true" /></span>
        <div><strong>Update available · v{release.version}</strong><p>Keep working. Install it whenever you’re ready.</p></div>
      </div>
      <div className="extension-update-actions">
        <a href={DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">Download update <ArrowUpRight size={13} aria-hidden="true" /></a>
        <button type="button" onClick={() => {
          dismissed.current = { version: release.version, until: Date.now() + SNOOZE_MS };
          setRelease(null);
          void snoozeUpdate(release.version);
        }}>Remind me tomorrow</button>
      </div>
    </aside>
  );
}
