import {useId,useRef,useState} from 'react';
import {Download,ShieldCheck} from 'lucide-react';
import {PageAccessError,pageOrigin,pageAccessReport,requestPageAccess} from '../../lib/page-access';

export default function PageAccessCard({issue,onRetry,variant='diagnostics'}:{issue:PageAccessError;onRetry:()=>Promise<void>;variant?:'diagnostics'|'drawing'}){
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[manual,setManual]=useState(false),[address,setAddress]=useState('');
 const pending=useRef(false);const origin=pageOrigin(issue.target.url),canRequest=issue.code==='INSPECT_PERMISSION';
 const addressId=useId();
 function allow(){
  if(pending.current)return;pending.current=true;setBusy(true);setNotice('');
  // Start the browser prompt in this click event, before any async query/render.
  const request=requestPageAccess(issue.target,address.trim());
  void request.then(async result=>{
   if(result.status==='granted'){setNotice(variant==='drawing'?'Website allowed. Choose Manual to draw.':'Website access granted. Checking this tab…');await onRetry();}
   else if(result.status==='pending'){setManual(true);setNotice(variant==='drawing'?'Approve Chrome’s access request, then choose Manual. If no prompt appears, enter this website’s address below.':'Approve Chrome’s site-access request beside the address bar if it appears, then Retry inspection. If no request appears, enter this tab’s website address below to request that website only.');}
   else if(result.status==='denied')setNotice('Website access was not granted. Nothing was scanned. You can approve it later.');
   else if(result.status==='changed')setNotice(variant==='drawing'?'The tab changed. Return to the intended website and choose Manual again. Nothing was read.':'The tab changed while access was requested. Inspect the current tab again; no different page was scanned.');
   else if(result.status==='manual'){setManual(true);setNotice('This Chrome version cannot identify the site for the prompt. Enter only this tab’s website address below; Oxyyra will request that website, not all sites.');}
   else setNotice('Chrome could not grant access. Check this extension’s Site access setting or ask your browser administrator. Reloading an updated extension may also be required.');
  }).catch(()=>setNotice(variant==='drawing'?'Access check failed. Try Allow this website again.':'The access check could not finish. Retry inspection on the current tab.')).finally(()=>{pending.current=false;setBusy(false);});
 }
 async function download(){
  const report=await pageAccessReport(issue),url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`oxyyra-access-${report.inspectedAt.replace(/[:.]/g,'-')}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <div className="page-access-card" data-variant={variant} aria-label="Website access">
  <div className="access-heading"><strong title={origin??undefined}><ShieldCheck size={15}/><span>Website access{origin&&<small className="access-origin">{new URL(origin).hostname}</small>}</span></strong>{canRequest&&<button className="access-allow" type="button" disabled={busy||manual&&!pageOrigin(address.trim())} onClick={allow}>{busy?'Checking…':'Allow this website'}</button>}</div>
  {canRequest&&<><p>{variant==='drawing'?'Access is requested for this website only. Nothing is sent automatically.':'Allow Oxyyra to inspect this website. This does not enable automatic chat reading or sending. You can revoke site access in Chrome’s extension settings.'}</p>
   <button className="access-address-toggle" type="button" aria-expanded={manual} aria-controls={addressId} disabled={busy} onClick={()=>{setManual(v=>!v);setAddress('');}}>{manual?'Use current website':'Use a website link'}</button>
   {manual&&<div className="access-address" id={addressId}><label htmlFor={`${addressId}-input`}>Website address</label><input id={`${addressId}-input`} aria-label="Website address for access" type="url" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://your-chat-website.com" value={address} onChange={e=>setAddress(e.target.value)} disabled={busy}/><small>Only this website. No all-sites access.</small></div>}
  </>}
  {notice&&<p role="status">{notice}</p>}
  {variant==='diagnostics'&&<><div className="page-access-actions"><button type="button" disabled={busy} onClick={()=>void onRetry()}>Retry inspection</button><button type="button" disabled={busy} onClick={()=>void download().catch(()=>setNotice('The report could not be downloaded. Please retry.'))}><Download size={13}/>Download access report</button></div>
  <small>Report: website origin, access status and diagnostic code only. No chat text, full page address, cookies or login details.</small></>}
 </div>;
}
