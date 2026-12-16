import {
  ArrowRight,
  Check,
  Download,
  Monitor,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import DownloadNav from "./download-nav";
import BrowserDownload from "./browser-download";
import styles from "./downloads.module.css";

export default function DownloadPage() {
  return (
    <main className={styles.page}>
      <DownloadNav />
      <header className={styles.heading}>
        <span className={styles.eyebrow}>MADE FOR YOUR WORKFLOW</span>
        <h1>Oxyyra, within reach.</h1>
        <p>Your voice. Your favourite apps. Choose where you want to work.</p>
      </header>
      <section className={styles.products} aria-label="Oxyyra downloads">
        <BrowserDownload featured />
        <article className={styles.product}>
          <div className={styles.productTop}>
            <span className={styles.icon}>
              <Monitor size={25} />
            </span>
            <span className={styles.badge}>Windows beta</span>
          </div>
          <div className={styles.productCopy}>
            <span className={styles.label}>YOUR FLOATING ASSISTANT</span>
            <h2>Oxyyra Mini</h2>
            <p>
              A compact tool above your chat apps. Paste a message, generate
              ideas, then copy or insert a draft.
            </p>
          </div>
          <a
            className={styles.secondary}
            href="/downloads/oxyyra-mini-windows.zip"
            download
          >
            <Download size={16} /> Download for Windows
          </a>
          <small>v0.7.0 · Windows 10/11 · .NET 10 Desktop Runtime</small>
        </article>
        <article className={styles.product}>
          <div className={styles.productTop}>
            <span className={styles.icon}>
              <Smartphone size={25} />
            </span>
            <span className={`${styles.badge} ${styles.mutedBadge}`}>
              Coming soon
            </span>
          </div>
          <div className={styles.productCopy}>
            <span className={styles.label}>ON THE GO</span>
            <h2>Oxyyra for Android</h2>
            <p>
              Your AI workspace and saved voice, designed for your phone. A
              little closer to every conversation.
            </p>
          </div>
          <button className={styles.secondary} disabled>
            Android · Coming soon
          </button>
          <small>We’ll share a download here when it’s ready.</small>
        </article>
      </section>
      <section className={styles.install} aria-label="Getting started">
        <div>
          <span className={styles.eyebrow}>A QUICK START</span>
          <h2>Get comfortable.</h2>
          <p>
            Sign in through the website. Your saved profile follows you to the
            extension and Mini.
          </p>
        </div>
        <div className={styles.installSteps}>
          <h3>Windows Mini</h3>
          <p>
            Unzip the download and open Oxyyra Mini. Use Continue in browser to
            connect your account.
          </p>
          <p className={styles.note}>
            This unsigned beta requires the{" "}
            <a
              href="https://dotnet.microsoft.com/en-us/download/dotnet/10.0"
              target="_blank"
              rel="noreferrer"
            >
              .NET 10 Desktop Runtime
            </a>{" "}
            for Windows x64. Only use this official download; your
            organisation’s security policy may block unsigned apps.
          </p>
          <h3>Chrome & Brave extensions</h3>
          <ol>
            {[
              "Unzip your browser’s beta download.",
              "Open chrome://extensions in Chrome or brave://extensions in Brave, then turn on Developer mode.",
              "Choose Load unpacked and select the unzipped folder.",
              "Open a supported chat and connect your Oxyyra account.",
            ].map((step) => (
              <li key={step}>
                <Check size={14} aria-hidden="true" />
                {step}
              </li>
            ))}
          </ol>
        </div>
      </section>
      <footer className={styles.footer}>
        <span>
          <ShieldCheck size={18} /> Always a draft. You choose what gets sent.
        </span>
        <Link href="/privacy">
          Privacy <ArrowRight size={14} />
        </Link>
      </footer>
    </main>
  );
}
