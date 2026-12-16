"use client";
import Link from "next/link";
import {useEffect,useMemo,useState} from "react";
import {createClient} from "../../lib/supabase/client";
type Receipt={id:string;reference:string;product_name:string;amount_cents:number;currency:string;paid_at:string};
export default function ReceiptHistory(){
  const supabase=useMemo(()=>createClient(),[]),[rows,setRows]=useState<Receipt[]>([]),[error,setError]=useState(false),[loading,setLoading]=useState(true),[limit,setLimit]=useState(25),[more,setMore]=useState(false);
  useEffect(()=>{let canceled=false;setLoading(true);void(async()=>{try{const r=await supabase.from("payment_receipts").select("id,reference,product_name,amount_cents,currency,paid_at").order("paid_at",{ascending:false}).limit(limit+1);if(canceled)return;setError(Boolean(r.error));setRows((r.data??[]).slice(0,limit));setMore((r.data?.length??0)>limit);}catch{if(!canceled)setError(true);}finally{if(!canceled)setLoading(false);}})();return()=>{canceled=true;};},[supabase,limit]);
  return <section className="receipt-history"><div className="section-title"><h2>Receipts</h2><p>Verified plugin purchases, subscriptions and renewals. Open a receipt to print it or save it as a PDF.</p></div>{loading?<p role="status">Loading receipts…</p>:error?<p role="alert">Receipts could not be loaded. Please refresh and try again.</p>:!rows.length?<p>No successful payments yet.</p>:<><div className="receipt-history-list">{rows.map(r=><article key={r.id}><div><strong>{r.product_name}</strong><small>{new Date(r.paid_at).toLocaleDateString()} · {new Intl.NumberFormat("en",{style:"currency",currency:r.currency}).format(r.amount_cents/100)}</small></div><Link href={`/billing/receipts/${encodeURIComponent(r.reference)}`}>View receipt</Link></article>)}</div>{more&&<button onClick={()=>setLimit(n=>n+25)}>Show more receipts</button>}</>}</section>;
}
