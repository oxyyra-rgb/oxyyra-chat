"use client";
import {useEffect,useState} from "react";
import {ArrowLeft,ArrowUpRight,RefreshCw,Search} from "lucide-react";
import type {AiCreditBalance} from "@oxyyra/shared";
import styles from "./usage-panel.module.css";

export type UsageAccount={id:string;email:string;name:string|null;workspace:string|null;plan:string|null;balance:AiCreditBalance|null;usage:{input:number;cached:number;output:number;reasoning:number;costMicros:number;generations:number;requests:number}};
type UsageEvent={id:string;source:string;model:string;input_tokens:number;cached_input_tokens:number;output_tokens:number;reasoning_tokens:number;estimated_cost_micros:number;action_units:number;allowance_kind:string;successful:boolean|null;created_at:string};
type Request=<T>(action:string,values?:Record<string,unknown>)=>Promise<T>;
const number=(value:number)=>value.toLocaleString();
const cost=(micros:number)=>new Intl.NumberFormat("en",{style:"currency",currency:"USD",minimumFractionDigits:2,maximumFractionDigits:6}).format(micros/1e6);

export default function UsagePanel({rows,total,page,setPage,search,setSearch,loading,request,refresh}:{rows:UsageAccount[];total:number;page:number;setPage:(value:number)=>void;search:string;setSearch:(value:string)=>void;loading:boolean;request:Request;refresh:()=>Promise<void>}){
 const [account,setAccount]=useState<UsageAccount|null>(null),[eventPage,setEventPage]=useState(0);
 const [events,setEvents]=useState<{rows:UsageEvent[];total:number}|null>(null),[pending,setPending]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  if(!account)return;let canceled=false;setPending(true);setEvents(null);setError("");
  void request<{rows:UsageEvent[];total:number}>("usage_events",{id:account.id,page:eventPage}).then(value=>{if(!canceled)setEvents(value);}).catch(e=>{if(!canceled)setError(e instanceof Error?e.message:"Usage records could not load.");}).finally(()=>{if(!canceled)setPending(false);});
  return()=>{canceled=true;};
 },[account,eventPage,request]);
 const b=account?.balance;
 return <section className={styles.panel} aria-label="AI usage and remaining allowance">
  {account?<>
   <button className={styles.back} onClick={()=>{setAccount(null);setEvents(null);setError("");}}><ArrowLeft size={15}/>All accounts</button>
   <div className={styles.heading}><div><h2>{account.name||"Client"}</h2><span className={styles.email}>{account.email}</span></div><span>{account.workspace||"No active workspace"}</span></div>
   <div className={styles.metrics}>
    <article><small>{b?.kind==="subscription"?"Shared period generations left":"Lifetime free generations left"}</small><strong>{b?b.unlimited?"Unlimited":number(b.remaining):"—"}</strong><span>{b?`${number(b.used)} used · ${number(b.pending)} processing`:"No active workspace"}</span></article>
    <article><small>Account tokens · all time</small><strong>{number(account.usage.input+account.usage.output)}</strong><span>Input + output, not generation credits</span></article>
    <article><small>Account generations · all time</small><strong>{number(account.usage.generations)}</strong><span>{number(account.usage.requests)} recorded requests</span></article>
    <article><small>Estimated AI cost · all time</small><strong>{cost(account.usage.costMicros)}</strong><span>USD provider estimate, not a customer bill</span></article>
   </div>
   <p className={styles.explanation}>Cached input ({number(account.usage.cached)}) is included in input tokens; reasoning ({number(account.usage.reasoning)}) is included in output. Records cover Workspace and reply tools together. Legacy records may not include an outcome.</p>
   <div className={styles.tableWrap}><table><thead><tr><th>When / source</th><th>Outcome</th><th>Input tokens</th><th>Output tokens</th><th>Credit used</th><th>Estimated USD</th></tr></thead><tbody>{events?.rows.map(event=><tr key={event.id}>
    <td><strong>{event.source==="workspace_chat"?"AI workspace":"Extension / Mini / reply tools"}</strong><small>{new Date(event.created_at).toLocaleString()} · {event.model}</small></td>
    <td><span className={`${styles.badge} ${event.successful===false?styles.failed:""}`}>{event.successful===null?"Legacy record":event.successful?"Completed":"Failed · no credit"}</span><small>{event.allowance_kind==="free"?"Free trial":"Plan allowance"}</small></td>
    <td>{number(event.input_tokens)}<small>{number(event.cached_input_tokens)} cached</small></td><td>{number(event.output_tokens)}<small>{number(event.reasoning_tokens)} reasoning</small></td>
    <td>{event.action_units}</td><td>{cost(event.estimated_cost_micros)}</td></tr>)}</tbody></table>
    {pending?<p role="status" className={styles.empty}>Loading usage records…</p>:!events?.rows.length&&!error?<p className={styles.empty}>No recorded AI usage yet.</p>:null}
   </div>
   {error&&<p role="alert">{error}</p>}
   <div className={styles.pagination}><small>{events?.total??0} records · Page {eventPage+1}</small><div><button disabled={eventPage===0||pending} onClick={()=>setEventPage(p=>p-1)}>Previous</button><button disabled={pending||!events||(eventPage+1)*25>=events.total} onClick={()=>setEventPage(p=>p+1)}>Next</button></div></div>
  </>:<>
   <p className={styles.explanation}>Five lifetime free generations are shared across every tool. Paid remaining allowance is shared by the workspace for its current billing period. Token totals below are each account’s recorded input + output, all time—not a separate token balance.</p>
   <div className={styles.toolbar}><label className={styles.search}><Search size={16}/><input aria-label="Search AI usage accounts" placeholder="Search name or email" maxLength={100} value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}}/></label><button disabled={loading} onClick={()=>void refresh()} aria-label="Refresh AI usage"><RefreshCw size={15}/><span>Refresh</span></button></div>
   <div className={styles.tableWrap} aria-busy={loading}><table><thead><tr><th>Account</th><th>Allowance</th><th>Generations left</th><th>Tokens · all time</th><th>Estimated cost</th><th/></tr></thead><tbody>{rows.map(row=><tr key={row.id}>
    <td><strong>{row.name||"Client"}</strong><span className={styles.email}>{row.email}</span></td>
    <td><span className={styles.badge}>{row.balance?.kind==="free"?"Free trial":row.balance?.kind==="testing"?"Testing":row.plan||"No workspace"}</span><small>{row.balance?.kind==="free"?"5 total · lifetime":row.workspace}</small></td>
    <td><strong>{row.balance?row.balance.unlimited?"Unlimited":number(row.balance.remaining):"—"}</strong><small>{row.balance?`${number(row.balance.used)} used · ${number(row.balance.pending)} processing`:"No active workspace"}</small></td>
    <td>{number(row.usage.input+row.usage.output)}<small>{number(row.usage.generations)} generations</small></td><td>{cost(row.usage.costMicros)}</td>
    <td><button aria-label={`View usage for ${row.email}`} onClick={()=>{setEventPage(0);setAccount(row);}}>Details<ArrowUpRight size={13}/></button></td></tr>)}</tbody></table>{!loading&&!rows.length&&<p className={styles.empty}>No matching accounts.</p>}</div>
   <div className={styles.pagination}><small>{total} accounts · Page {page+1}</small><div><button disabled={page===0||loading} onClick={()=>setPage(page-1)}>Previous</button><button disabled={loading||(page+1)*25>=total} onClick={()=>setPage(page+1)}>Next</button></div></div>
  </>}
 </section>;
}
