"use client";
import {ArrowUpRight, Sparkles} from "lucide-react";
import type {AiCreditBalance} from "@oxyyra/shared";
import styles from "./credit-upgrade.module.css";

export function LowCreditUpgrade({balance,onUpgrade}:{balance:AiCreditBalance|null;onUpgrade:()=>void}) {
  if(!balance || balance.unlimited || !["free","subscription"].includes(balance.kind) || balance.remaining> (balance.kind==="free"?2:Math.ceil(balance.limit*.1)))return null;
  const ended=balance.remaining===0;
  return <aside className={styles.reminder} aria-label="Upgrade your allowance">
    <span className={styles.icon}><Sparkles size={21}/></span>
    <div><small>KEEP YOUR MOMENTUM</small><h2>{ended?"Ready for your next conversation?":`${balance.remaining.toLocaleString()} ${balance.kind==="free"?"free ":""}generations left.`}</h2>
      <p>{balance.kind==="free"?"Choose a plan to keep writing in Workspace, your extension and Mini—all with one shared allowance.":"Your shared allowance is running low. Review your plan before your next busy day."}</p></div>
    <button onClick={onUpgrade}>{balance.canManageBilling?"View plans":"View upgrade options"}<ArrowUpRight size={15}/></button>
  </aside>;
}

export function TrialUpgrade({onUpgrade,centered=false}:{onUpgrade:()=>void;centered?:boolean}) {
  return <section className={`${styles.completion} ${centered?styles.centered:""}`} aria-label="Your free trial is complete">
    <span className={styles.icon}><Sparkles size={24}/></span>
    <small>YOU’VE TRIED OXYYRA</small><h2>Keep the right words coming.</h2>
    <p>Your five free generations are complete. Choose a plan for a fresh monthly allowance across Workspace, the extension and Mini. Your conversations, plugins and settings stay right here.</p>
    <button onClick={onUpgrade}>Explore plans<ArrowUpRight size={15}/></button>
    <span className={styles.note}>Your history is still yours to read. Nothing is charged until you confirm checkout.</span>
  </section>;
}
