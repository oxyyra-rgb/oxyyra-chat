import Link from "next/link";
import Image from "next/image";
import {notFound,redirect} from "next/navigation";
import {createClient} from "../../../../lib/supabase/server";
import ReceiptActions from "./receipt-actions";
import styles from "./receipt.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Payment receipt · Oxyyra",robots:{index:false,follow:false}};
export default async function ReceiptPage({params}:{params:Promise<{reference:string}>}){
  const {reference}=await params;
  if(!/^[a-zA-Z0-9._=-]{1,200}$/.test(reference))notFound();
  const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect(`/login?next=${encodeURIComponent(`/billing/receipts/${reference}`)}`);
  // RLS permits only the payer or this workspace's billing managers, not reference holders.
  const {data:r,error}=await supabase.from("payment_receipts").select("id,source,reference,product_name,amount_cents,currency,paid_at").eq("reference",reference).maybeSingle();
  if(error)throw new Error("Receipt temporarily unavailable.");
  if(!r)notFound();
  const ledger=r.source==="setup"?"ai_setup_checkouts":"payment_transactions";
  const {data:payment}=await supabase.from(ledger).select("status").eq("reference",reference).maybeSingle();
  return <main className={styles.page}><div className={styles.actions}><Link href="/billing">Back to billing</Link><ReceiptActions/></div><article className={styles.receipt}><header><Image src="/oxyyra-mark.svg" alt="Oxyyra" width={34} height={34}/><strong>Oxyyra Chat</strong><span>Payment receipt</span></header><p className={styles.paid}>{payment?.status==="refunded"?"Refunded":payment?.status==="reversed"?"Reversed":"Payment verified"}</p><h1>{new Intl.NumberFormat("en",{style:"currency",currency:r.currency}).format(r.amount_cents/100)}</h1><dl><div><dt>Receipt number</dt><dd>OX-{r.id.toUpperCase()}</dd></div><div><dt>Paid on</dt><dd>{new Date(r.paid_at).toLocaleString("en",{timeZone:"Africa/Nairobi"})} EAT</dd></div><div><dt>Purchase</dt><dd>{r.product_name}</dd></div><div><dt>Type</dt><dd>{r.source==="setup"?"AI Plugin":"Subscription / access pass"}</dd></div><div><dt>Payment processor</dt><dd>Paystack</dd></div><div><dt>Payment reference</dt><dd>{r.reference}</dd></div><div><dt>Total paid</dt><dd>{new Intl.NumberFormat("en",{style:"currency",currency:r.currency}).format(r.amount_cents/100)}</dd></div></dl><footer>Thank you for choosing Oxyyra. This confirms a verified payment; it is not a tax invoice. Contact support at oxyyra@gmail.com with your payment reference.</footer></article></main>;
}
