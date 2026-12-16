export type EmailKind = 'welcome'|'receipt'|'payment_notice'|'support_ack'|'support_notice'|'support_reply'|'support_status';
export type EmailJob = {id:string;lease:string;kind:EmailKind;recipient:string;name?:string;payload:Record<string,unknown>};
const site='https://chat.oxyyra.com';
const escape=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const val=(job:EmailJob,key:string)=>String(job.payload[key]??'');
export function emailTemplate(job:EmailJob){
 let title='',intro='',body='',label='',url=site,details:[string,string][]=[];
 const support=job.kind.startsWith('support_');
 if(job.kind==='welcome'){
  title='Welcome to Oxyyra';intro=`${job.name?`Hi ${job.name}, welcome`:'Welcome'}—you’re all set.`;
  body='Make your next reply feel like you. Start in AI Workspace or connect the browser extension to draft replies in supported chats. Your account includes five free generations shared across Oxyyra’s tools.';
  label='Open AI Workspace';url=`${site}/workspace`;
 }else if(job.kind==='receipt'||job.kind==='payment_notice'){
  const cents=Number(job.payload.amount_cents),currency=val(job,'currency');
  if(!Number.isSafeInteger(cents)||cents<=0||!['KES','USD'].includes(currency))throw Error('Invalid receipt amount');
  const amount=new Intl.NumberFormat('en',{style:'currency',currency}).format(cents/100);
  const paid=new Date(val(job,'paid_at'));if(Number.isNaN(paid.getTime()))throw Error('Invalid receipt date');
  title=job.kind==='receipt'?'Payment successful':'New successful payment';
  intro=job.kind==='receipt'?`Thank you—your payment of ${amount} was successful.`:`Oxyyra received a verified payment of ${amount}.`;
  body=job.kind==='receipt'?'Your purchase is confirmed. Keep this email for your records.':'A successful payment has been recorded. Open the admin area to review the purchase.';
  details=[['Purchase',val(job,'product')],['Amount paid',amount],['Payment reference',val(job,'reference')],['Receipt',`OX-${val(job,'receipt_id').toUpperCase()}`],['Paid on',`${paid.toLocaleString('en',{timeZone:'Africa/Nairobi'})} EAT`]];
  label=job.kind==='receipt'?'View receipt':'View purchases';url=job.kind==='receipt'?`${site}/billing/receipts/${encodeURIComponent(val(job,'reference'))}`:`${site}/admin`;
 }else{
  details=[['Subject',val(job,'subject')],['Request reference',val(job,'ticket_id')]];
  if(job.kind==='support_ack'){
   title='We received your support request';intro='Thanks for reaching out. Your request is in our support inbox.';
   body='You can add details and follow the conversation in Oxyyra. We’ll email you when the team replies.';
  }else if(job.kind==='support_notice'){
   title='New customer support message';intro='A customer needs your attention in Oxyyra Support.';body=val(job,'body');
  }else if(job.kind==='support_reply'){
   title='Oxyyra support replied';intro='There’s a new reply to your support request.';body=val(job,'body');
  }else{title='Your support request was updated';intro='The team updated your request.';body=val(job,'body');}
  label=job.kind==='support_notice'?'Open support inbox':'View conversation';
  url=job.kind==='support_notice'?`${site}/admin`:`${site}/help?ticket=${encodeURIComponent(val(job,'ticket_id'))}`;
 }
 const note=support?'To keep everything together, send your next reply using the conversation button above. Replies to this email reach support@oxyyra.com, but are not automatically added to the in-app conversation.':job.kind==='receipt'?'This confirms a verified payment; it is not a tax invoice. Questions? Contact support@oxyyra.com.':'Need a hand? Contact support@oxyyra.com.';
 const text=[title,intro,body,...details.map(([k,v])=>`${k}: ${v}`),`${label}: ${url}`,note,'Oxyyra Chat · https://chat.oxyyra.com'].join('\n\n');
 const html=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"></head><body style="margin:0;background:#0a0a09;color:#f4f2ed;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:40px 20px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px"><tr><td style="padding:0 0 30px;font-size:23px;font-weight:700">Oxyyra<span style="color:#57dc8f">.</span></td></tr><tr><td style="background:#151513;border:0;border-radius:22px;padding:32px"><p style="margin:0 0 12px;color:#6ee7a0;font-size:11px;letter-spacing:2px">OXYYRA CHAT</p><h1 style="font-size:27px;line-height:1.2;margin:0 0 22px">${escape(title)}</h1><p style="font-size:16px;line-height:1.7;margin:0 0 15px">${escape(intro)}</p><p style="font-size:14px;line-height:1.8;color:#bebeb5;white-space:pre-wrap;margin:0 0 24px">${escape(body)}</p>${details.length?`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:26px">${details.map(([k,v])=>`<tr><td style="padding:12px 12px 12px 0;border-top:1px solid #30302b;color:#aaa99f;font-size:12px;vertical-align:top">${escape(k)}</td><td style="padding:12px 0;border-top:1px solid #30302b;font-size:13px;word-break:break-word">${escape(v)}</td></tr>`).join('')}</table>`:''}<a href="${escape(url)}" style="display:inline-block;background:#62dc91;color:#000000!important;-webkit-text-fill-color:#000000;text-decoration:none;font-size:14px;font-weight:700;border-radius:30px;padding:14px 23px"><span style="color:#000000!important">${escape(label)} &rarr;</span></a></td></tr><tr><td style="padding:24px 8px;color:#96968c;font-size:12px;line-height:1.7">${escape(note)}<br><br>Oxyyra Chat · <a href="${site}/privacy" style="color:#aaa99f">Privacy policy</a></td></tr></table></td></tr></table></body></html>`;
 return {subject:title,html,text,sender:support?'support' as const:'info' as const};
}
