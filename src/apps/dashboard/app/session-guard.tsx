"use client";
import {useEffect} from "react";
import {createClient} from "../lib/supabase/client";
export default function SessionGuard(){
 useEffect(()=>{let disposed=false,pending=false;const controller=new AbortController(),client=createClient();
  const check=async()=>{if(pending||disposed||document.visibilityState==="hidden")return;pending=true;
   try{const {data:{session}}=await client.auth.getSession();if(!session)return;
    const r=await fetch("/api/session-status",{cache:"no-store",signal:controller.signal});
    if(r.status===401&&!disposed){await client.auth.signOut({scope:"local"});window.location.replace("/login?notice=session-ended");}
   }catch{/* Network errors do not log a customer out. Protected requests fail closed. */}finally{pending=false;}};
  const timer=window.setInterval(()=>void check(),15000),focus=()=>void check();window.addEventListener("focus",focus);document.addEventListener("visibilitychange",focus);void check();
  return()=>{disposed=true;controller.abort();clearInterval(timer);window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",focus);};
 },[]);return null;
}
