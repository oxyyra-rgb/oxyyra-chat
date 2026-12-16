"use client";
import {createContext,useCallback,useContext,useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {MessageSquareText,X} from "lucide-react";
import {createClient} from "../lib/supabase/client";
export type SupportNotice={id:string;subject:string;status:string;unread:number;latestMessageId:string|null;updatedAt:string};
export type SupportNotifications={total:number;tickets:SupportNotice[]};
const empty:SupportNotifications={total:0,tickets:[]};
const Context=createContext({notifications:empty,refresh:async()=>{},markRead:async(_ticket:string,_message:string|null)=>{}});
export const useSupportNotifications=()=>useContext(Context);
export function UnreadBadge({count}:{count:number}){return count>0?<span className="support-unread-badge" aria-label={`${count} unread support messages`}>{count>99?"99+":count}</span>:null;}
export default function SupportNotificationsProvider({children}:{children:ReactNode}){
 const supabase=useMemo(()=>createClient(),[]),path=usePathname();
 const [notifications,setNotifications]=useState(empty),[toast,setToast]=useState<SupportNotice|null>(null);
 const pending=useRef(false),queued=useRef(false),revision=useRef(0),previous=useRef<SupportNotifications|null>(null),identity=useRef("");
 const refresh=useCallback(async()=>{
  if(pending.current){queued.current=true;return;}pending.current=true;const version=revision.current;
  try{
   const {data:{session}}=await supabase.auth.getSession();
   if(!session){previous.current=null;identity.current="";setNotifications(empty);setToast(null);return;}
   if(identity.current!==session.user.id){identity.current=session.user.id;previous.current=null;setToast(null);}
   const {data,error}=await supabase.rpc("my_support_notifications");
   if(version!==revision.current||error||!data||!Array.isArray(data.tickets))return;
   const next=data as SupportNotifications;
   if(previous.current){const incoming=next.tickets.find(t=>t.latestMessageId&&previous.current!.tickets.find(old=>old.id===t.id)?.latestMessageId!==t.latestMessageId);if(incoming)setToast(incoming);}
   previous.current=next;setNotifications(next);
  }catch{/* Keep the last known count during a temporary connection problem. */}
  finally{pending.current=false;if(queued.current||version!==revision.current){queued.current=false;window.setTimeout(()=>void refresh(),0);}}
 },[supabase]);
 const markRead=useCallback(async(ticket:string,message:string|null)=>{
  const {error}=await supabase.rpc("mark_my_support_read",{p_ticket:ticket,p_message:message});
  if(error)throw new Error("Read status could not save. It will retry.");
  setToast(current=>current?.id===ticket?null:current);await refresh();
 },[supabase,refresh]);
 useEffect(()=>{
  const check=()=>{if(!document.hidden)void refresh();};
  const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{revision.current++;previous.current=null;setNotifications(empty);setToast(null);window.setTimeout(check,0);});
  check();const timer=window.setInterval(check,10000);window.addEventListener("focus",check);document.addEventListener("visibilitychange",check);
  return()=>{revision.current++;subscription.unsubscribe();clearInterval(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check);};
 },[supabase,refresh]);
 const value=useMemo(()=>({notifications,refresh,markRead}),[notifications,refresh,markRead]);
 const showToast=toast&&!/^\/(admin|login|signup|auth|reset-password|forgot-password|desktop|extension\/connect)/.test(path);
 return <Context.Provider value={value}>{children}
  {showToast&&<aside className="support-incoming-toast" role="status"><MessageSquareText size={19}/><Link href={`/help?ticket=${toast.id}`} onClick={()=>setToast(null)}><strong>New support message</strong><span>{toast.subject}</span></Link><button aria-label="Dismiss support notification" onClick={()=>setToast(null)}><X size={15}/></button></aside>}
 </Context.Provider>;
}
