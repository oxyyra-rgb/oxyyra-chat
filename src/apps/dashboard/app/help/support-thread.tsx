"use client";
import { useEffect, useRef, useState } from "react";
export type Ticket = {id:string;subject:string;description:string;category:string;status:string;created_at:string;updated_at?:string;email?:string};
export type SupportMessage = {id:string;sequence?:number;author_role:"customer"|"admin";kind:"message"|"status";body:string;created_at:string};
export type ThreadData = {ticket:Ticket;messages:SupportMessage[]};
export default function SupportThread({initial,load,update,admin=false,onChanged,onRead}: {
  initial:Ticket; load:()=>Promise<ThreadData>; update:(action:string,body:string)=>Promise<void>; admin?:boolean; onChanged?:()=>void;onRead?:(ticket:string,message:string|null)=>Promise<void>;
}) {
  const [thread,setThread]=useState<ThreadData>({ticket:initial,messages:[]});
  const [draft,setDraft]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[ready,setReady]=useState(false);
  const messages=useRef<HTMLDivElement>(null),stick=useRef(true),readWatermark=useRef<string|undefined>(undefined);
  useEffect(()=>{
    let canceled=false,pending=false;
    async function refresh(){if(pending)return;pending=true;try{const result=await load();if(!canceled){setThread(result);setReady(true);setError("");}}catch(e){if(!canceled)setError(e instanceof Error?e.message:"Could not load this request.");}finally{pending=false;}}
    void refresh();
    const check=()=>{if(!document.hidden)void refresh();};
    const timer=window.setInterval(check,5000);window.addEventListener("focus",check);document.addEventListener("visibilitychange",check);
    return()=>{canceled=true;window.clearInterval(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check);};
  },[load]);
  const lastMessage=thread.messages.at(-1)?.id??null;
  useEffect(()=>{if(stick.current)messages.current?.scrollTo({top:messages.current.scrollHeight,behavior:"smooth"});},[lastMessage,ready]);
  useEffect(()=>{
    const mark=()=>{const key=lastMessage??"initial";if(!ready||!onRead||document.hidden||!document.hasFocus()||readWatermark.current===key)return;readWatermark.current=key;void onRead(initial.id,lastMessage).catch(()=>{readWatermark.current=undefined;});};
    mark();const timer=window.setInterval(mark,5000);window.addEventListener("focus",mark);document.addEventListener("visibilitychange",mark);
    return()=>{clearInterval(timer);window.removeEventListener("focus",mark);document.removeEventListener("visibilitychange",mark);};
  },[initial.id,lastMessage,ready,onRead]);
  async function act(action:string){setBusy(true);setError("");try{await update(action,draft);if(action==="reply")setDraft("");setThread(await load());onChanged?.();}catch(e){setError(e instanceof Error?e.message:"Request could not be updated.");}finally{setBusy(false);}}
  const closed=["closed","resolved"].includes(thread.ticket.status);
  return <section className={`support-thread ${admin?"is-admin":"is-customer"}`} aria-label="Support conversation">
    <header><div><h3>{thread.ticket.subject}</h3><small>OX-{thread.ticket.id.slice(0,8).toUpperCase()} · {thread.ticket.email ?? thread.ticket.category.replaceAll("_"," ")}</small></div><span className="support-ticket-status">{thread.ticket.status.replaceAll("_"," ")}</span></header>
    <div className="support-thread-messages" aria-live="polite" ref={messages} onScroll={event=>{const el=event.currentTarget;stick.current=el.scrollHeight-el.clientHeight-el.scrollTop<100;}}>
      <article className="support-message customer"><small>Customer · {new Date(thread.ticket.created_at).toLocaleString()}</small><p>{thread.ticket.description}</p></article>
      {thread.messages.map(message=><article key={message.id} className={`support-message ${message.author_role} ${message.kind}`}><small>{message.author_role==="admin"?"Oxyyra support":"Customer"} · {new Date(message.created_at).toLocaleString()}</small><p>{message.body}</p></article>)}
      {!ready && !error && <p>Loading conversation…</p>}
    </div>
    {error && <p className="support-thread-error" role="alert">{error}</p>}
    <div className="support-thread-actions"><button type="button" disabled={busy} onClick={()=>{setBusy(true);void load().then(result=>{setThread(result);setReady(true);setError("");}).catch(()=>setError("Could not refresh this request.")).finally(()=>setBusy(false));}}>Refresh</button><button type="button" disabled={busy||!ready} onClick={()=>void act(closed?"reopen":"close")}>{closed?"Reopen request":"Mark closed"}</button></div>
    {!closed && <form onSubmit={e=>{e.preventDefault();void act("reply");}}><label htmlFor={`support-reply-${initial.id}`}>Your reply</label><textarea id={`support-reply-${initial.id}`} rows={3} maxLength={6000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={admin?"Reply to this customer…":"Add details or reply to support…"} required disabled={busy}/><button type="submit" className="admin-primary" disabled={busy||!ready||!draft.trim()}>{busy?"Saving…":"Send reply"}</button></form>}
  </section>;
}
