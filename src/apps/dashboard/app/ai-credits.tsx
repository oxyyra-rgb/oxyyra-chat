"use client";

import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {usePathname} from "next/navigation";
import {X,Sparkles,ArrowUpRight} from "lucide-react";
import type {AiCreditBalance} from "@oxyyra/shared";
import {createClient} from "../lib/supabase/client";
import styles from "./ai-credits.module.css";
import SubscriptionPlanCard, {type SubscriptionCardPlan} from "../../../packages/shared/ui/subscription-plan-card";

type CreditsContextValue={balance:AiCreditBalance|null;refresh:()=>Promise<AiCreditBalance|null>;subscribe:()=>void};
const CreditsContext=createContext<CreditsContextValue>({balance:null,refresh:async()=>null,subscribe:()=>{}});
export const useAiCredits=()=>useContext(CreditsContext);
type Plan=SubscriptionCardPlan & {additional_seat_price_cents:number};
type Quote={amount_cents:number;promotion_name?:string;percent_off?:number};
const excluded=(path:string)=>["/admin","/auth","/login","/signup","/onboarding","/desktop","/extension/connect","/suspended","/reset-password","/forgot-password"].some(prefix=>path.startsWith(prefix));

export default function AiCreditsProvider({children}:{children:React.ReactNode}){
 const supabase=useMemo(()=>createClient(),[]),path=usePathname();
 const [balance,setBalance]=useState<AiCreditBalance|null>(null),[open,setOpen]=useState(false),[userId,setUserId]=useState("");
 const last=useRef<AiCreditBalance|null>(null),pending=useRef(false),version=useRef(0),identity=useRef("");
 const subscribe=useCallback(()=>setOpen(true),[]);
 const close=useCallback(()=>setOpen(false),[]);
 const refresh=useCallback(async()=>{
  if(pending.current)return last.current;
  pending.current=true;const revision=version.current;
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session){last.current=null;identity.current="";setBalance(null);setUserId("");setOpen(false);return null;}
   identity.current=session.user.id;
   const {data,error}=await supabase.functions.invoke<AiCreditBalance>("credit-balance",{body:{}});
   if(revision!==version.current)return null;
   if(error||!data||!Number.isFinite(data.remaining)){last.current=null;setBalance(null);return null;}
   last.current=data;setBalance(data);setUserId(session.user.id);
   return data;
  }catch{if(revision===version.current){last.current=null;setBalance(null);}return null;}
  finally{pending.current=false;if(revision!==version.current)window.setTimeout(()=>void refresh(),0);}
 },[supabase]);
 useEffect(()=>{
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   if(event==="SIGNED_OUT"||session?.user.id!==identity.current){
    version.current++;last.current=null;setBalance(null);setOpen(false);setUserId("");
    identity.current=session?.user.id??"";
   }
   // Avoid calling Auth APIs synchronously from inside their state-change lock.
   window.setTimeout(()=>void refresh(),0);
  });
  const check=()=>{if(document.visibilityState!=="hidden")void refresh();};
  check();const timer=window.setInterval(check,10000);window.addEventListener("focus",check);document.addEventListener("visibilitychange",check);
  return()=>{version.current++;subscription.unsubscribe();clearInterval(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check);};
 },[refresh,supabase]);
 useEffect(()=>{void refresh();},[path,refresh]);
 useEffect(()=>{
  // Billing already presents plans (or the chosen plan's review); don't cover it
  // with a second automatic picker. The credit-counter button still works.
  if(!balance||!userId||excluded(path)||["/billing","/pricing","/how-it-works"].includes(path))return;
  if(balance.kind==="free"&&balance.used>=balance.limit&&path!=="/workspace"){
   const key=`oxyyra:trial-ended:${userId}`;
   try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,"1");}catch{}
   setOpen(true);
  }
 },[balance,userId,path]);
 useEffect(()=>{const show=()=>setOpen(true);window.addEventListener("oxyyra:subscribe",show);return()=>window.removeEventListener("oxyyra:subscribe",show);},[]);
 useEffect(()=>{if(new URLSearchParams(window.location.search).has("subscribe"))setOpen(true);},[path]);
 const value=useMemo(()=>({balance,refresh,subscribe}),[balance,refresh,subscribe]);
 return <CreditsContext.Provider value={value}>{children}<SubscriptionPicker open={open&&!excluded(path)} onClose={close} balance={balance}/></CreditsContext.Provider>;
}

export function CreditCounter(){
 const {balance,subscribe}=useAiCredits(),path=usePathname();const [target,setTarget]=useState<Element|null>(null);
 useEffect(()=>{setTarget(document.querySelector(".topbar-actions, .workspace-topbar-actions")??document.querySelector(".topbar"));},[path]);
 if(!target)return null;
 const label=balance?.kind==="free"?"free credits":balance?.kind==="testing"?"test credits":"credits";
 return createPortal(<div className={styles.headerAccount}>
  {balance&&<button className={styles.counter} onClick={subscribe} aria-label={balance.unlimited?"Unlimited AI access. View subscriptions.":`${balance.remaining} ${label} remaining. View subscriptions.`}><Sparkles size={13}/><span>{balance.unlimited?"Unlimited":<><strong>{balance.remaining.toLocaleString()}</strong> {label}</>}</span></button>}
  <a href="/" className={styles.mobileLogo} aria-label="Oxyyra Chat home"><img src="/oxyyra-mark.svg" alt="" width={27} height={27}/></a>
 </div>,target);
}

function SubscriptionPicker({open,onClose,balance}:{open:boolean;onClose:()=>void;balance:AiCreditBalance|null}){
 const dialog=useRef<HTMLDialogElement>(null),supabase=useMemo(()=>createClient(),[]);
 const [plans,setPlans]=useState<Plan[]>([]),[quotes,setQuotes]=useState<Record<string,Quote>>({}),[currency,setCurrency]=useState<"USD"|"KES">("USD");
 const [seatPrices,setSeatPrices]=useState<Record<string,number>>({});
 const [error,setError]=useState(""),[busy,setBusy]=useState(""),[loading,setLoading]=useState(false);
 useEffect(()=>{
  if(open&&!dialog.current?.open)dialog.current?.showModal();else if(!open&&dialog.current?.open)dialog.current?.close();
 },[open]);
 useEffect(()=>{
  if(!open)return;let stopped=false;setLoading(true);setError("");
  void Promise.all([supabase.from("subscription_plans").select("id,name,billing_interval,monthly_action_limit,included_seats,device_limit_per_user,features,additional_seat_price_cents").eq("is_public",true).order("display_order"),supabase.rpc("my_commerce_quotes",{p_scope:"billing"}),supabase.from("subscription_plan_prices").select("plan_id,currency,additional_seat_price_cents")])
   .then(([p,q,s])=>{if(stopped)return;if(p.error||q.error||s.error)setError("Subscriptions could not load. Please try again.");else{setPlans((p.data??[]).filter(plan=>plan.id!=="day"));setQuotes(q.data??{});setSeatPrices(Object.fromEntries((s.data??[]).map(row=>[`${row.plan_id}:${row.currency}`,row.additional_seat_price_cents])));}setLoading(false);})
   .catch(()=>{if(!stopped){setError("Subscriptions could not load. Please try again.");setLoading(false);}});
  return()=>{stopped=true;};
 },[open,supabase]);
 async function choose(id:string){
  setBusy(id);setError("");try{
   const r=await fetch("/api/billing/session",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({planId:id,currency})});
   const data=await r.json();if(r.ok&&data.activated===true){await onClose();window.location.assign("/billing?testPlan=active");return;}if(!r.ok||!data.checkoutUrl)throw new Error(data.error??"Checkout could not start.");
   await onClose();
   window.location.assign(data.checkoutUrl);
  }catch(e){setError(e instanceof Error?e.message:"Checkout could not start.");setBusy("");}
 }
 return <dialog ref={dialog} className={styles.dialog} onCancel={onClose} onClose={onClose} aria-labelledby="subscribe-title" onClick={e=>{if(e.target===e.currentTarget){const rect=e.currentTarget.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)onClose();}}}>
  <button className={styles.close} onClick={onClose} aria-label="Close subscription picker"><X size={18}/></button>
  <p className={styles.eyebrow}>OXYYRA CHAT</p><h2 id="subscribe-title">{balance?.kind==="free"&&balance.used>=balance.limit?"Your free replies are complete.":"Keep the conversation going."}</h2>
  <p className={styles.description}>{balance?.kind==="free"?"5 free generations, shared across all tools. Upgrade for a monthly allowance.":"A monthly allowance for all your Oxyyra tools."}</p>
  {balance?.kind==="free"&&balance.used<balance.limit&&<button className={styles.continueFree} onClick={onClose}>Continue free for now <span>· {balance.remaining} generations left across all tools</span></button>}
  <div className={styles.currencies} aria-label="Display currency">{(["USD","KES"] as const).map(c=><button key={c} aria-pressed={currency===c} onClick={()=>setCurrency(c)}>{c}</button>)}</div>
  {loading?<p className={styles.description}>Loading subscriptions…</p>:<div className={styles.plans}>{plans.map(plan=>{const quote=quotes[plan.id];if(!quote)return null;const amount=quote.amount_cents/100/(currency==="USD"?130:1);return <SubscriptionPlanCard key={plan.id} plan={plan} price={new Intl.NumberFormat("en",{style:"currency",currency,minimumFractionDigits:0,maximumFractionDigits:2}).format(amount)} promotion={quote.promotion_name?`${quote.promotion_name} · ${quote.percent_off}% off · ${plan.billing_interval==="monthly"?"recurring price for this new subscription":"one-time discount"}`:undefined} additionalSeats={(seatPrices[`${plan.id}:${currency}`]??0)>0?new Intl.NumberFormat("en",{style:"currency",currency,minimumFractionDigits:0,maximumFractionDigits:2}).format(seatPrices[`${plan.id}:${currency}`]/100):undefined} action={<button disabled={Boolean(busy)||balance?.canManageBilling===false} onClick={()=>void choose(plan.id)}>{busy===plan.id?"Opening checkout…":<>Choose {plan.name}<ArrowUpRight size={14}/></>}</button>}/>;})}</div>}
  {balance?.canManageBilling===false&&<p className={styles.description}>Ask your workspace owner or admin to subscribe.</p>}
  {error&&<p role="alert" className={styles.error}>{error}</p>}
  <p className={styles.footnote}>M-PESA: renew manually. Card: automatic monthly renewal. Charged in KES.</p>
 </dialog>;
}
