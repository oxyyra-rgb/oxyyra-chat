import { ArrowUpRight, Download, Puzzle } from "lucide-react";
import Link from "next/link";
import styles from "./extension-onboarding.module.css";

export default function ExtensionOnboardingBanner({ installed }: { installed: boolean }) {
  return (
    <aside className={styles.banner} aria-label="Connect your extension">
      <span className={styles.icon}><Puzzle size={23} aria-hidden="true" /></span>
      <div className={styles.copy}>
        <span className={styles.eyebrow}>YOUR NEXT STEP</span>
        <h2>Connect your browser extension</h2>
        <p>{installed
          ? "Oxyyra is installed in this browser. Link it to this account to get reply ideas beside your chats."
          : "Get reply ideas right beside your chats. Download Oxyyra, then connect it to this account."}</p>
        <small>For Chrome and Brave on desktop.</small>
      </div>
      <div className={styles.actions}>
        <Link className={styles.primary} href="/extension/connect">Connect extension <ArrowUpRight size={15} aria-hidden="true" /></Link>
        <Link className={styles.secondary} href="/download"><Download size={14} aria-hidden="true" /> Download extension</Link>
      </div>
    </aside>
  );
}
