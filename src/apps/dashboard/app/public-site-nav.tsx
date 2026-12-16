"use client";

import Image from "next/image";
import Link from "next/link";
import {useRef,useState} from "react";
import styles from "./landing-page.module.css";

export default function PublicSiteNav({home=false,active}:{home?:boolean;active?:"pricing"|"how-it-works"}) {
 const [open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null);
 const close=()=>setOpen(false);
 return <header className={styles.nav} data-site-header onKeyDown={event=>{if(event.key==="Escape"&&open){setOpen(false);trigger.current?.focus();}}}>
  <Link className={styles.brand} href="/" aria-label="Oxyyra home"><Image src="/oxyyra-mark.svg" alt="" width={29} height={29}/><span>Oxyyra</span><span className={styles.chatPill}>Chat</span></Link>
  <nav className={styles.navLinks} id="landing-navigation" data-open={open} aria-label="Main navigation">
   <Link href={home?"#extensions":"/download#browser-extensions"} onClick={close}>Browser extensions</Link>
   <Link href="/download" onClick={close}>Downloads</Link>
   <Link href="/pricing" aria-current={active==="pricing"?"page":undefined} onClick={close}>Pricing</Link>
   <Link href="/how-it-works" aria-current={active==="how-it-works"?"page":undefined} onClick={close}>How it works</Link>
   <Link className={styles.mobileSignin} href="/login" prefetch transitionTypes={["public-auth"]} onClick={close}>Sign in</Link>
  </nav>
  <div className={styles.navActions}>
   <Link className={styles.signin} href="/login" prefetch transitionTypes={["public-auth"]}>Sign in</Link>
   <Link className={styles.start} href="/signup" prefetch transitionTypes={["public-auth"]}>Get started</Link>
   <button className={styles.menuButton} ref={trigger} type="button" aria-label={open?"Close menu":"Open menu"} aria-expanded={open} aria-controls="landing-navigation" onClick={()=>setOpen(value=>!value)}>
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={open?"M6 6l12 12M18 6 6 18":"M4 8h16M4 16h16"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
   </button>
  </div>
 </header>;
}
