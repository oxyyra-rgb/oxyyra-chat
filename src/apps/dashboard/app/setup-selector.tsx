"use client";
import {useCallback,useEffect,useId,useRef,useState} from "react";
import SettingsSelect from "./settings/settings-select";
import {Check,SlidersHorizontal,X} from "lucide-react";
export type SetupState={active:string;source:"default"|"custom"|"purchased";name:string;revision:number;options:{key:string;name:string}[]};
export type SetupClient={functions:{invoke:(name:string,options:{body:Record<string,unknown>})=>Promise<{data:any;error:any}>}};
export async function requestSetupState(client:SetupClient,key?:string,profile=false){
 const result=await client.functions.invoke("ai-setups",{body:{action:key?"select":"state",key,profile}});
 if(result.error||!result.data?.active)throw new Error("Could not confirm your active plugin. Refresh and try again.");
 return result.data as SetupState;
}
export default function SetupSelector({client,beforeChange,onChanged,onExternalChanged,disabled=false,compact=false,composer=false}:{
 client:SetupClient;beforeChange?:()=>boolean;onChanged?:(state:SetupState)=>void;onExternalChanged?:(state:SetupState)=>void;disabled?:boolean;compact?:boolean;composer?:boolean;
}){
 const [state,setState]=useState<SetupState|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [expanded,setExpanded]=useState(false),[page,setPage]=useState(0);
 const panelId=useId(),trigger=useRef<HTMLButtonElement>(null);
 const pageSize=6;
 useEffect(()=>{if(disabled)setExpanded(false);},[disabled]);
 const sequence=useRef(0);
 const current=useRef<SetupState|null>(null),external=useRef(onExternalChanged);
 useEffect(()=>{external.current=onExternalChanged;},[onExternalChanged]);
 const refresh=useCallback(async(notify=true)=>{
  const revision=++sequence.current;
  try{const next=await requestSetupState(client);if(revision===sequence.current){const previous=current.current;current.current=next;setState(next);setError("");if(notify&&previous&&(previous.active!==next.active||previous.revision!==next.revision))external.current?.(next);}}
  catch{if(revision===sequence.current)setError("Plugin unavailable. Try again.");}
 },[client]);
 useEffect(()=>{
  void refresh();const check=()=>{if(document.visibilityState==="visible")void refresh();};const local=()=>void refresh(false);
  const timer=window.setInterval(check,30000);
  window.addEventListener("focus",check);window.addEventListener("oxyyra-setup-changed",local);
  return()=>{++sequence.current;clearInterval(timer);window.removeEventListener("focus",check);window.removeEventListener("oxyyra-setup-changed",local);};
 },[refresh]);
 async function choose(key:string){
  if(busy||disabled)return;
  if(key===state?.active){setExpanded(false);trigger.current?.focus();return;}
  if(beforeChange?.()===false)return;
  setBusy(true);setError("");++sequence.current;
  try{const next=await requestSetupState(client,key);current.current=next;setState(next);setExpanded(false);trigger.current?.focus();onChanged?.(next);window.dispatchEvent(new Event("oxyyra-setup-changed"));}
  catch(e){setError(e instanceof Error?e.message:"Could not switch plugin.");}
  finally{setBusy(false);}
 }
 if(composer)return <>
  <div className="ai-setup-selector composer-setup" aria-busy={busy}>
   <button ref={trigger} type="button" className="composer-setup-toggle" aria-label="Choose AI Plugin" aria-expanded={expanded} aria-controls={panelId} disabled={disabled||busy||!state} onClick={()=>{setPage(0);setExpanded(!expanded);}} title={state?.name??"Loading plugins"}><SlidersHorizontal size={16} aria-hidden="true"/></button>
   <span className="composer-setup-name" aria-live="polite">{state?.name??"Loading plugins…"}</span>
   {error&&<small role="status" className="ai-setup-selector-error">{error} {!state&&<button type="button" onClick={()=>void refresh()}>Retry</button>}</small>}
  </div>
  <div className={`composer-setup-expansion ${expanded?"is-open":""}`} id={panelId} inert={!expanded} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setExpanded(false);trigger.current?.focus();}}}>
   <section className="composer-setup-library" aria-label="Your AI Plugins">
    <header><span>Choose your plugin</span><button type="button" aria-label="Close plugin selection" onClick={()=>{setExpanded(false);trigger.current?.focus();}}><X size={15}/></button></header>
    <div className="composer-setup-options" role="group" aria-label="Available AI Plugins">
     {state?.options.slice(page*pageSize,(page+1)*pageSize).map(option=><button type="button" key={option.key} aria-pressed={option.key===state.active} disabled={disabled||busy} onClick={()=>void choose(option.key)}><span>{option.name}</span>{option.key===state.active&&<Check size={15} aria-hidden="true"/>}</button>)}
    </div>
    {state&&state.options.length>pageSize&&<nav aria-label="Plugin pages"><button type="button" disabled={page===0||busy} onClick={()=>setPage(page-1)}>Previous</button><span>{page+1} / {Math.ceil(state.options.length/pageSize)}</span><button type="button" disabled={(page+1)*pageSize>=state.options.length||busy} onClick={()=>setPage(page+1)}>More plugins</button></nav>}
   </section>
  </div>
 </>;
 return <div className={`ai-setup-selector ${compact?"compact":""}`} aria-busy={busy}>
  {!compact&&!composer&&<span className="ai-setup-selector-label">Active plugin</span>}
  {state?<SettingsSelect label="Active AI Plugin" value={state.active} disabled={disabled||busy} onChange={key=>void choose(key)} icon={composer?<SlidersHorizontal size={17} aria-hidden="true"/>:undefined} menuWidth={composer?280:undefined} placement={composer?"above":"auto"} menuClassName={composer?"setup-picker-menu":""}>
   {state.options.map(option=><option key={option.key} value={option.key}>{option.name}</option>)}
  </SettingsSelect>:<button type="button" className="ai-setup-retry" disabled={busy} onClick={()=>void refresh()}>{error?"Retry plugin selector":"Loading plugin…"}</button>}
  {composer&&state&&<span className="composer-setup-name" aria-live="polite">{state.name}</span>}
  {!compact&&!composer&&state&&<button type="button" className="ai-setup-reset" disabled={disabled||busy||state.active==="default"} onClick={()=>void choose("default")}>Use default plugin</button>}
  {error&&<small role="status" className="ai-setup-selector-error">{error}</small>}
 </div>;
}
