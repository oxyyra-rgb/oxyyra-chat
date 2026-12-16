"use client";
import {useCallback,useEffect,useState} from 'react';
import {RefreshCw} from 'lucide-react';
type Row={id:string;kind:string;recipient:string|null;status:string;attempts:number;created_at:string;accepted_at:string|null;last_error:string|null};
type Data={rows:Row[];total:number;summary:Record<string,number>};
type Request=<T>(action:string,values?:Record<string,unknown>)=>Promise<T>;
export default function EmailDeliveries({request}:{request:Request}){
 const [page,setPage]=useState(0),[data,setData]=useState<Data|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [revision,setRevision]=useState(0);
 const refresh=useCallback(()=>setRevision(value=>value+1),[]);
 useEffect(()=>{let canceled=false;setBusy(true);setError('');
  void request<Data>('emails',{page}).then(result=>{if(!canceled)setData(result);}).catch(e=>{if(!canceled)setError(e instanceof Error?e.message:'Email deliveries could not load.');}).finally(()=>{if(!canceled)setBusy(false);});
  return()=>{canceled=true;};
 },[request,page,revision]);
 return <section aria-label="Transactional email deliveries">
  <div className="admin-metrics">{[['Accepted by mail server','sent'],['Queued','pending'],['Needs attention','failed'],['Delivery uncertain','uncertain']].map(([label,key])=><article key={key}><small>{label}</small><strong>{data?.summary[key]??0}</strong></article>)}</div>
  <div className="admin-toolbar"><p>Welcome, verified-payment and support emails. Accepted means Truehost accepted the email—not that it reached the inbox or was opened.</p><button disabled={busy} onClick={refresh}><RefreshCw size={14}/>Refresh</button></div>
  <p className="admin-notice">Temporary connection failures retry automatically. Interrupted deliveries are held for review to avoid duplicate emails. Reply to support inside Oxyyra; email replies reach your mailbox but do not sync into the conversation.</p>
  {error&&<p role="alert" className="admin-error">{error}</p>}
  <div className="admin-table-wrap" aria-busy={busy}><table><thead><tr><th>Email</th><th>Recipient</th><th>Status</th><th>Attempts</th><th>Time</th></tr></thead><tbody>{data?.rows.map(row=><tr key={row.id}><td><strong>{row.kind.replaceAll('_',' ')}</strong></td><td>{row.recipient||'Account removed'}</td><td><span className={`admin-badge ${['failed','uncertain'].includes(row.status)?'paused':''}`}>{row.status==='sent'?'Accepted':row.status}</span>{row.last_error&&<small>{row.last_error}</small>}</td><td>{row.attempts}</td><td>{new Date(row.created_at).toLocaleString()}{row.accepted_at&&<small>Accepted {new Date(row.accepted_at).toLocaleString()}</small>}</td></tr>)}</tbody></table>{busy?<p role="status" className="admin-empty">Loading delivery records…</p>:!data?.rows.length?<p className="admin-empty">No new email events yet. Previous accounts and purchases are not backfilled.</p>:null}</div>
  <div className="admin-toolbar"><small>{data?.total??0} records · Page {page+1}</small><div><button disabled={busy||page===0} onClick={()=>setPage(value=>value-1)}>Previous</button><button disabled={busy||!data||(page+1)*25>=data.total} onClick={()=>setPage(value=>value+1)}>Next</button></div></div>
 </section>;
}
