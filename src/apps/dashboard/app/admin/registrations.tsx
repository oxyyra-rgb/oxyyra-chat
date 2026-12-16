"use client";

import {useEffect,useState} from "react";
import {ArrowDownWideNarrow,RefreshCw,Search,ShieldCheck,UserRound} from "lucide-react";
import styles from "./registrations.module.css";

export type Registration={id:string;email:string;display_name:string|null;created_at:string;last_sign_in_at:string|null;email_confirmed_at:string|null;provider:"email"|"google"|"other";suspended:boolean;position:number};
type Data={rows:Registration[];total:number};
type Request=<T>(action:string,values?:Record<string,unknown>)=>Promise<T>;
const timestamp=(value:string)=>new Date(value).toLocaleString("en-KE",{timeZone:"Africa/Nairobi",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});

export default function Registrations({request}:{request:Request}){
  const [query,setQuery]=useState(""),[page,setPage]=useState(0),[revision,setRevision]=useState(0);
  const [data,setData]=useState<Data|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
  useEffect(()=>{
    let canceled=false;setLoading(true);setError("");setData(null);
    const timer=window.setTimeout(()=>{void request<Data>("registrations",{search:query.trim(),page}).then(result=>{if(!canceled)setData(result);}).catch(reason=>{if(!canceled)setError(reason instanceof Error?reason.message:"Registrations could not load.");}).finally(()=>{if(!canceled)setLoading(false);});},query?300:0);
    return()=>{canceled=true;window.clearTimeout(timer);};
  },[request,query,page,revision]);
  const verified=data?.rows.filter(row=>row.email_confirmed_at).length;
  return <section className={styles.panel} aria-label="Newest registered users">
    <div className={styles.metrics}>
      <article><small>{query.trim()?"Matching accounts":"Registered accounts"}</small><strong>{data?.total??"—"}</strong><span>Across Oxyyra</span></article>
      <article><small>Email confirmed · this page</small><strong>{verified??"—"}</strong><span>{data?`${data.rows.length-verified!} pending confirmation`:"Checking account status"}</span></article>
      <article><small>Registration order</small><strong className={styles.order}><ArrowDownWideNarrow size={22}/>Newest first</strong><span>#1 is the latest in these results</span></article>
    </div>
    <div className={styles.toolbar}>
      <label className={styles.search}><Search size={17}/><input type="search" aria-label="Search registrations" maxLength={100} placeholder="Search by name or email" value={query} onChange={event=>{setQuery(event.target.value);setPage(0);}}/></label>
      <button type="button" disabled={loading} onClick={()=>setRevision(value=>value+1)}><RefreshCw size={15}/>Refresh</button>
    </div>
    <p className={styles.caption}>New accounts in registration order. Times are shown in EAT. Email confirmation and first sign-in are shown separately.</p>
    {error&&<p className="admin-error" role="alert">{error}</p>}
    <div className={styles.directory} aria-busy={loading}>
      <div className={styles.columns} aria-hidden="true"><span>Position</span><span>Account</span><span>Registered</span><span>Email status</span><span>Sign-in</span></div>
      <ol className={styles.list} start={page*25+1}>{data?.rows.map(row=><li className={styles.row} key={row.id}>
        <span className={styles.rank} aria-label={`Position ${row.position}`}>#{row.position}</span>
        <div className={styles.account}><span className={styles.avatar}><UserRound size={19}/></span><div><strong>{row.display_name||"New account"}</strong><span className={styles.email}>{row.email||"No email address"}</span>{row.suspended&&<small className={styles.pending}>Access suspended</small>}</div></div>
        <div className={styles.registered}><span className={styles.mobileLabel}>Registered</span><time dateTime={row.created_at}>{timestamp(row.created_at)}</time></div>
        <div className={styles.verification}><span className={row.email_confirmed_at?styles.verified:styles.pending}>{row.email_confirmed_at&&<ShieldCheck size={13}/>} {row.email_confirmed_at?"Confirmed":"Pending"}</span>{row.email_confirmed_at&&<small>{timestamp(row.email_confirmed_at)}</small>}</div>
        <div className={styles.signin}><span>{row.provider==="google"?"Google":row.provider==="email"?"Email & password":"Other provider"}</span><small>{row.last_sign_in_at?`Last seen ${timestamp(row.last_sign_in_at)}`:"Not signed in yet"}</small></div>
      </li>)}</ol>
      {loading?<p role="status" className={styles.empty}>Loading registrations…</p>:!error&&!data?.rows.length?<p className={styles.empty}>{query?"No accounts match this search.":"No registrations yet."}</p>:null}
    </div>
    <div className={styles.pagination}><small>{data?.total??0} results · Page {page+1}</small><div><button type="button" disabled={loading||page===0} onClick={()=>setPage(value=>value-1)}>Previous</button><button type="button" disabled={loading||!data||(page+1)*25>=data.total} onClick={()=>setPage(value=>value+1)}>Next</button></div></div>
  </section>;
}
