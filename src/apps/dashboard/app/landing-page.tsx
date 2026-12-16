"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {ArrowUpRight,ArrowRight} from "lucide-react";
import VortexBackground from "./vortex-background";
import PublicPageTransition from "./public-page-transition";
import BrowserDownload from "./download/browser-download";
import PublicSiteNav from "./public-site-nav";
import PublicSiteFooter from "./public-site-footer";
import styles from "./landing-page.module.css";

const descriptions = [
  "Better replies. In your voice.",
  "Your AI assistant for every conversation.",
  "Website, extension, Windows. One Oxyyra.",
];

const demoReplies = [
  "Just being honest with you.",
  "That's how I feel. What do you think?",
  "Didn't mean it that way. Let's talk.",
];

// One CSS timeline illustrates the workflow without sending any real messages.
function ReplyDemo() {
  return (
    <figure className={styles.demo} data-demo="reply-flow" role="img" aria-label="Oxyyra Chat animation: someone asks, uum, why you saying that. The reply field expands over the message with three reply ideas. A cursor chooses the second, the field shrinks back with the reply, then the cursor presses Send. The reply appears in the conversation, then the demo repeats.">
      <div className={styles.demoVisual} aria-hidden="true">
        <div className={styles.demoHeader}><span>Conversation</span><span className={styles.demoBadge}>Oxyyra Chat</span></div>
        <div className={styles.demoIncoming} data-demo-part="incoming">uum, why you saying that</div>
        <div className={styles.demoOutgoing} data-demo-part="sent">{demoReplies[1]}<span>Sent ✓</span></div>
        <div className={styles.demoComposer} data-demo-part="composer">
          <div className={styles.demoSuggestions}>
            {demoReplies.map((reply, index) => (
              <div className={`${styles.demoSuggestion} ${index === 1 ? styles.demoSelected : ""}`} data-demo-part="idea" style={{ "--idea-delay": `${index * .12}s` } as CSSProperties} key={reply}>
                <span className={styles.demoNumber}>0{index + 1}</span><span>{reply}</span><span className={styles.demoPick}>↗</span>
              </div>
            ))}
          </div>
          <span className={styles.demoPlaceholder}>Your reply…</span>
          <span className={styles.demoDraft} data-demo-part="draft">{demoReplies[1]}</span>
          <span className={styles.demoSend} data-demo-part="send"><svg viewBox="0 0 24 24" fill="none"><path d="m5 12 14-7-4 14-3-6-7-1Zm7 1 7-8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        </div>
        <svg className={styles.demoCursor} data-demo-part="cursor" viewBox="0 0 24 28" fill="none"><path d="M3 2v21l5.5-5 4 8 4-2-4-8H21L3 2Z" fill="#f1f3ee" stroke="#070b08" strokeWidth="1.5" strokeLinejoin="round" /></svg>
      </div>
    </figure>
  );
}

export default function LandingPage() {
  const aboutRef = useRef<HTMLDialogElement>(null);
  const [paused, setPaused] = useState(false);
  const extensionRef=useRef<HTMLElement>(null),entered=useRef(false);
  const [entrance,setEntrance]=useState<"idle"|"waiting"|"visible">("idle");
  useEffect(()=>{
    const section=extensionRef.current;if(!section)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    if(entered.current||paused||reduced.matches||!("IntersectionObserver" in window)||section.getBoundingClientRect().top<window.innerHeight*.9){entered.current=true;setEntrance("visible");return;}
    setEntrance("waiting");
    const show=()=>{entered.current=true;setEntrance("visible");observer.disconnect();};
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting))show();},{threshold:.06,rootMargin:"0px 0px -4% 0px"});
    const onMotionChange=()=>{if(reduced.matches)show();};
    observer.observe(section);reduced.addEventListener("change",onMotionChange);
    return()=>{observer.disconnect();reduced.removeEventListener("change",onMotionChange);};
  },[paused]);

  return (
    <PublicPageTransition><main className={styles.scene} data-motion={paused ? "paused" : "playing"}>
      <div className={styles.heroBackdrop}><VortexBackground /></div>
      <PublicSiteNav home/>
      <section className={styles.hero} aria-label="Oxyyra Chat">
        <div className={styles.heroContent}>
          <p className={styles.kicker}>Your quickest route to the right words</p>
          <h1>Think less.<br />Reply <em>better.</em></h1>
          <p className={styles.summary}>AI reply assistance for chat moderation platforms. Get contextual reply ideas, make them yours, and send when ready.</p>
          <div className={styles.heroActions}><Link href="/pricing" className={styles.pricingButton}>View pricing<ArrowUpRight size={15}/></Link><Link href="/how-it-works">See how it works<ArrowRight size={15}/></Link></div>
          <ReplyDemo />
          <p className={styles.accessibleDescription}>Oxyyra helps human chat moderators draft personalized replies across supported chat moderation platforms, the AI workspace and Windows Mini.</p>
          <div className={styles.descriptions} aria-hidden="true">
            {descriptions.map((sentence, index) => (
              <p className={styles.description} style={{ "--sentence-delay": `${index * 5}s` } as CSSProperties} key={sentence}>{sentence}</p>
            ))}
          </div>
        </div>
      </section>
      <section id="extensions" ref={extensionRef} className={styles.extensionChapter} data-entrance={entrance} aria-label="Browser extensions and installation" onFocusCapture={()=>{entered.current=true;setEntrance("visible");}}><div className={styles.extensions}><BrowserDownload featured/><Link className={styles.extensionHelp} href="/how-it-works">New here? Follow the first-reply guide<ArrowUpRight size={14}/></Link></div></section>
      <PublicSiteFooter>
        <button type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? "Play motion" : "Pause motion"}</button>
        <button type="button" onClick={()=>aboutRef.current?.showModal()}>About</button>
      </PublicSiteFooter>
      <dialog className={styles.about} ref={aboutRef} aria-labelledby="oxyyra-about-title" onClick={event => {
        if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close();
        }
      }}>
        <div className={styles.aboutHeader}>
          <Image src="/oxyyra-mark.svg" alt="" width={26} height={26} />
          <button type="button" aria-label="Close About" onClick={() => aboutRef.current?.close()}>×</button>
        </div>
        <h2 id="oxyyra-about-title">Your conversation.<br />Your voice.</h2>
        <p>Oxyyra is an AI reply assistant for human moderators on chat moderation platforms. Get contextual suggestions, choose one, and make it your own before sending.</p>
        <p>Set your tone, add examples, or choose a ready-made AI Plugin. Your saved preferences work across the website, browser extension and Windows Mini.</p>
        <div className={styles.aboutActions}>
          <Link href="/signup" transitionTypes={["public-auth"]}>Get started</Link>
          <Link href="/download">Explore downloads</Link>
        </div>
      </dialog>
    </main></PublicPageTransition>
  );
}
