"use client";

import { useEffect, useRef, useState } from "react";
import { Banknote, Check, ChevronDown, ReceiptText } from "lucide-react";
import SettingsSelect from "../settings/settings-select";
import styles from "./cash-subscription.module.css";

type CashPlan={id:string;name:string;revision:number;amount_cents:number;included_seats:number;generations:number};
type CashWorkspace={id:string;name:string;plan_id:string;status:string;ends_at:string;revision:string;members:number;blocked:"active"|"recurring"|null};
type CashPreview={plans:CashPlan[];workspaces:CashWorkspace[]};
type CashResult={saved:boolean;already_processed:boolean;reference:string;starts_at:string;ends_at:string};
const cashDate=(value:string)=>new Date(value).toLocaleDateString("en-KE",{day:"numeric",month:"short",year:"numeric"});
const cashMoney=(cents:number)=>new Intl.NumberFormat("en-KE",{style:"currency",currency:"KES"}).format(cents/100);

export default function CashSubscription({id,email,request}:{id:string;email:string;request:<T>(action:string,values?:Record<string,unknown>)=>Promise<T>}) {
  const [open,setOpen]=useState(false),[preview,setPreview]=useState<CashPreview|null>(null),[loading,setLoading]=useState(false);
  const [workspaceId,setWorkspaceId]=useState(""),[planId,setPlanId]=useState(""),[amount,setAmount]=useState("");
  const [reference,setReference]=useState(""),[notes,setNotes]=useState(""),[confirmed,setConfirmed]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[result,setResult]=useState<CashResult|null>(null);
  const requestId=useRef<string|null>(null),submitting=useRef(false),generation=useRef(0);
  useEffect(()=>()=>{generation.current++;},[]);
  const workspace=preview?.workspaces.find(item=>item.id===workspaceId);
  const plan=preview?.plans.find(item=>item.id===planId);
  const amountCents=/^\d+(\.\d{1,2})?$/.test(amount)?Math.round(Number(amount)*100):0;
  const problem=workspace?.blocked==="recurring"?"This workspace has provider-managed billing. Manage that subscription before recording a cash month here."
    :workspace?.blocked==="active"?`A paid subscription is already active until ${cashDate(workspace.ends_at)}. Record the next cash month after it ends.`
    :workspace&&plan&&workspace.members>plan.included_seats?"Choose a plan that covers this workspace’s members and invitations.":"";

  async function loadPreview() {
    const current=++generation.current;setLoading(true);setError("");setConfirmed(false);
    try {
      const next=await request<CashPreview>("cash_subscription_preview",{id});
      if(current!==generation.current)return;
      setPreview(next);setWorkspaceId(next.workspaces.length===1?next.workspaces[0].id:"");
      setPlanId(next.plans[0]?.id??"");setAmount(next.plans[0]?String(next.plans[0].amount_cents/100):"");
    } catch(e) {if(current===generation.current)setError(e instanceof Error?e.message:"Could not load cash subscription options.");}
    finally {if(current===generation.current)setLoading(false);}
  }
  async function activate(e:React.FormEvent) {
    e.preventDefault();
    if(submitting.current||!workspace||!plan||problem||!confirmed||!Number.isSafeInteger(amountCents)||amountCents<1||amountCents>100000000)return;
    submitting.current=true;setBusy(true);setError("");const current=generation.current;
    try {
      requestId.current??=crypto.randomUUID();
      const next=await request<CashResult>("cash_subscription_activate",{id,organization_id:workspace.id,plan_id:plan.id,plan_revision:plan.revision,
        subscription_revision:workspace.revision,amount_cents:amountCents,cash_reference:reference.trim(),notes:notes.trim(),confirm:true,request_id:requestId.current});
      if(current===generation.current)setResult(next);
    } catch(e) {if(current===generation.current)setError(e instanceof Error?e.message:"Could not confirm payment. Retry with the same receipt reference.");}
    finally {submitting.current=false;if(current===generation.current)setBusy(false);}
  }

  return <section className={styles.section}>
    <button type="button" className={styles.heading} aria-expanded={open} aria-controls="admin-cash-subscription" onClick={()=>{if(busy)return;setOpen(value=>!value);if(!preview&&!loading&&!result)void loadPreview();}}>
      <span className={styles.icon}><Banknote size={19}/></span><span><strong>Cash subscription</strong><small>Record payment. Activate one month.</small></span><ChevronDown size={16} className={open?styles.flipped:""}/>
    </button>
    {open&&<div id="admin-cash-subscription" className={styles.body}>
      {loading&&<p role="status">Loading subscription options…</p>}
      {error&&<p role="alert" className="admin-error">{error}</p>}
      {result?<div className={styles.success} role="status"><Check size={21}/><h3>Payment recorded.</h3><p>{email} has access until {cashDate(result.ends_at)}.</p><small>Receipt {result.reference}</small><small>No automatic renewal. The payment is in Purchases and the customer’s receipt history.</small></div>
      :!loading&&preview?<form onSubmit={activate}>
        {!preview.workspaces.length?<p>This customer needs an active workspace owner account before a cash subscription can be added.</p>:<>
          <label className="admin-field">Workspace<SettingsSelect label="Cash subscription workspace" value={workspaceId} onChange={value=>{setWorkspaceId(value);setConfirmed(false);}} disabled={busy}>
            <option value="">Select a workspace</option>{preview.workspaces.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
          </SettingsSelect></label>
          <div className="admin-field-grid"><label className="admin-field">Subscription<SettingsSelect label="Cash subscription plan" value={planId} disabled={busy} onChange={value=>{setPlanId(value);const next=preview.plans.find(item=>item.id===value);setAmount(next?String(next.amount_cents/100):"");setConfirmed(false);}}>
            {preview.plans.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
          </SettingsSelect></label><label className="admin-field">Cash received · KES<input aria-label="Cash received in KES" type="number" min="0.01" max="1000000" step="0.01" required disabled={busy} value={amount} onChange={e=>{setAmount(e.target.value);setConfirmed(false);}}/></label></div>
          {plan&&<div className={styles.summary}><ReceiptText size={17}/><div><strong>{plan.name} · one month</strong><small>{plan.generations.toLocaleString()} generations · {plan.included_seats} {plan.included_seats===1?"seat":"seats"} · normal plan limits</small><small>List price {cashMoney(plan.amount_cents)}. Record the amount actually received.</small></div></div>}
          <label className="admin-field">Cash receipt / reference<input aria-label="Cash receipt reference" required minLength={3} maxLength={80} placeholder="e.g. CASH-2026-001" autoComplete="off" disabled={busy} value={reference} onChange={e=>{setReference(e.target.value);setConfirmed(false);}}/></label>
          <label className="admin-field">Internal note <small>Optional</small><textarea aria-label="Cash payment note" rows={2} maxLength={500} disabled={busy} placeholder="For the admin payment record only" value={notes} onChange={e=>setNotes(e.target.value)}/></label>
          {problem&&<p role="status" className={styles.warning}>{problem}</p>}
          <label className={`admin-confirm ${styles.confirm}`}><input type="checkbox" checked={confirmed} disabled={busy||Boolean(problem)} onChange={e=>setConfirmed(e.target.checked)}/><span>I received {amountCents>0?cashMoney(amountCents):"this cash payment"} from {email} and want to activate this plan now.</span></label>
          <div className={styles.actions}><button type="button" disabled={busy} onClick={()=>void loadPreview()}>Refresh details</button><button type="submit" className="admin-primary" disabled={busy||!confirmed||!workspace||!plan||Boolean(problem)||amountCents<1||amountCents>100000000||reference.trim().length<3}>{busy?"Recording…":"Record cash & activate"}</button></div>
          <small className={styles.footnote}>Starts immediately and expires after one month. This does not charge a card or create automatic deductions.</small>
        </>}
      </form>:!loading&&<button type="button" onClick={()=>void loadPreview()}>Try again</button>}
    </div>}
  </section>;
}
