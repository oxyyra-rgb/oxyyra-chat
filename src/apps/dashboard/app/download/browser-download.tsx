"use client";

import { useState } from "react";
import { ArrowUpRight, Check, ChevronDown, Chrome, Download, MessageSquareText, SlidersHorizontal } from "lucide-react";
import SettingsSelect from "../settings/settings-select";
import styles from "./browser-download.module.css";

const extensionVersion = "0.2.2";

export default function BrowserDownload({ featured = false }: { featured?: boolean }) {
  const [browser, setBrowser] = useState("chrome");
  const firefox = browser === "firefox";
  const name = browser === "brave" ? "Brave" : firefox ? "Firefox" : "Chrome";

  return <article className={styles.card} data-featured={featured} id="browser-extensions" aria-labelledby="browser-extension-title">
    <div className={styles.main}>
      <div className={styles.copy}>
        <div className={styles.identity}><span className={styles.browserIcon}><Chrome size={21} aria-hidden="true" /></span><span>OXYYRA FOR YOUR BROWSER</span></div>
        <h2 id="browser-extension-title">Browser extensions</h2>
        <p className={styles.tagline}>Your voice, in every draft.</p>
        <p className={styles.description}>Reply ideas for chat moderation platforms.</p>
        <ul className={styles.benefits}>
          <li><SlidersHorizontal size={14} aria-hidden="true" />Saved preferences</li>
          <li><MessageSquareText size={14} aria-hidden="true" />Chat context</li>
          <li><Check size={14} aria-hidden="true" />You review & send</li>
        </ul>
      </div>
      <div className={styles.downloadPanel}>
        <div className={styles.panelHeading}><span>GET THE EXTENSION</span><span className={styles.status} data-unavailable={firefox}>{firefox ? "Coming soon" : "Desktop beta"}</span></div>
        <SettingsSelect label="Choose your browser" value={browser} onChange={setBrowser}>
          <option value="chrome">CHROME</option>
          <option value="brave">BRAVE</option>
          <option value="firefox" data-detail="Coming soon">FIREFOX</option>
        </SettingsSelect>
        {firefox ? <button className={styles.download} disabled>Firefox · Coming soon</button> : <a className={styles.download} href={`/downloads/oxyyra-chat-extension-${extensionVersion}.zip`} download={`oxyyra-chat-${browser}-${extensionVersion}.zip`}><Download size={16} aria-hidden="true" />Download {name} beta<ArrowUpRight size={15} aria-hidden="true" /></a>}
        <p className={styles.release} aria-live="polite">{firefox ? "Firefox is not available yet." : `v${extensionVersion} · Desktop · Install unpacked`}</p>
        <p className={styles.updateNote}>Update when you’re ready.</p>
      </div>
    </div>
    {!firefox && <>
      <details className={styles.guide}>
        <summary><span className={styles.guideTitle}>How to install & connect</span><span className={styles.guideAction}>8 steps<ChevronDown size={16} aria-hidden="true" /></span></summary>
        <ol>
          <li><span className={styles.step}>01</span><div><h3>Download the extension</h3><p>Click <b>Download {name} beta</b> above to save the ZIP file.</p></div></li>
          <li><span className={styles.step}>02</span><div><h3>Extract the ZIP</h3><p>On Windows, right-click the downloaded file, choose <b>Extract All…</b>, then <b>Extract</b>. Keep the extracted folder.</p></div></li>
          <li><span className={styles.step}>03</span><div><h3>Open your extensions</h3><p>Type <code>{browser === "brave" ? "brave://extensions" : "chrome://extensions"}</code> into your browser’s address bar and press <b>Enter</b>.</p></div></li>
          <li><span className={styles.step}>04</span><div><h3>Enable Developer mode</h3><p>Turn on <b>Developer mode</b> at the top right of the extensions page.</p></div></li>
          <li><span className={styles.step}>05</span><div><h3>Updating? Remove the old version</h3><p>Find the previous <b>Oxyyra Chat</b> extension, click <b>Remove</b> and confirm. Skip this step for your first install.</p><small>Removing it resets local extension settings, not your website account.</small></div></li>
          <li><span className={styles.step}>06</span><div><h3>Load the extracted folder</h3><p>Click <b>Load unpacked</b> at the top left. Select the extracted folder containing <code>manifest.json</code>, then click <b>Select Folder</b> or <b>Open</b>—not the ZIP file.</p></div></li>
          <li><span className={styles.step}>07</span><div><h3>Open Oxyyra</h3><p>Open your chat website. Click the <b>puzzle icon</b> beside your browser’s address bar, then click <b>Oxyyra Chat</b> to open the side panel.</p></div></li>
          <li><span className={styles.step}>08</span><div><h3>Connect your account</h3><p>Click <b>Connect</b> or <b>Continue on Oxyyra</b> and follow the prompt. It connects automatically to your signed-in Oxyyra account. If asked, sign in first.</p><small>You can also <a href="/extension/connect">connect from the website</a>.</small></div></li>
        </ol>
        <p className={styles.readerNote}>Once connected, return to your chat website and refresh it. Choose Automatic or Manual to draw a message. Check the context, generate a reply, then review and send it yourself.</p>
      </details>
      <div className={styles.footer}><p><strong>Chat moderation platforms.</strong> Up to 8 loaded messages. Support varies by site.</p><a href="/downloads/oxyyra-extension-start-here.txt" download>Full setup guide<ArrowUpRight size={14} aria-hidden="true" /></a></div>
    </>}
  </article>;
}
