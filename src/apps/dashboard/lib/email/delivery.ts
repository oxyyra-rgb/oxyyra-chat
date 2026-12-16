import nodemailer from 'nodemailer';
import {createClient} from '@supabase/supabase-js';
import {emailTemplate,type EmailJob} from './templates';

export function mailTransport(sender:'info'|'support'){
 const pass=process.env[sender==='info'?'OXYYRA_SMTP_INFO_PASSWORD':'OXYYRA_SMTP_SUPPORT_PASSWORD'];
 if(!pass)throw Error('Email credentials unavailable');
 return nodemailer.createTransport({host:'mail.oxyyra.com',port:465,secure:true,
  auth:{user:`${sender}@oxyyra.com`,pass},tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},
  connectionTimeout:8000,greetingTimeout:8000,socketTimeout:15000,
  disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
}
export async function sendEmail(job:EmailJob,test=false){
 if(!/^[^\s<>@\r\n]+@[^\s<>@\r\n]+\.[^\s<>@\r\n]+$/.test(job.recipient))throw Error('Invalid email recipient');
 const template=emailTemplate(job),transport=mailTransport(template.sender);
 const result=await transport.sendMail({from:{name:template.sender==='support'?'Oxyyra Support':'Oxyyra',address:`${template.sender}@oxyyra.com`},
  to:{address:job.recipient,name:''},replyTo:{name:'Oxyyra Support',address:'support@oxyyra.com'},
  subject:`${test?'[TEST — no purchase] ':''}${template.subject}`,html:template.html,text:template.text,
  messageId:`<${job.id}@mail.oxyyra.com>`,headers:{'Auto-Submitted':'auto-generated','X-Auto-Response-Suppress':'All'}});
 if(!result.accepted?.length)throw Object.assign(Error('Recipient rejected'),{code:'EENVELOPE'});
}
export function deliveryOutcome(error:unknown):'retry'|'failed'|'uncertain'{
 const e=error as {code?:string;command?:string;responseCode?:number};
 if(e.responseCode&&e.responseCode>=500)return 'failed';
 if(e.responseCode&&e.responseCode>=400)return 'retry';
 // Once DATA may have been transferred, an interrupted response is ambiguous.
 if(e.command==='DATA'&&(!e.responseCode||e.responseCode<400))return 'uncertain';
 if(['EAUTH','ECONNECTION','ECONNREFUSED','EDNS','ESOCKET','ETIMEDOUT','ETLS'].includes(e.code??''))return e.command==='DATA'?'uncertain':'retry';
 return 'failed';
}
export async function emailRpc(action:string,values:Record<string,unknown>={}){
 const token=process.env.OXYYRA_EMAIL_WORKER_SECRET;if(!token)throw Error('Email worker unavailable');
 const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
  auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(15000)})}});
 const {data,error}=await client.rpc('email_worker',{p_token:token,p_action:action,...values});
 if(error)throw Object.assign(Error('Email queue unavailable'),{code:error.code||'QUEUE_UNAVAILABLE'});return data;
}
export async function drainEmailQueue(){
 const started=Date.now();let sent=0,failed=0;
 for(let i=0;i<8&&Date.now()-started<125000;i++){
  const job=await emailRpc('claim') as (EmailJob&{skipped?:boolean})|null;
  if(!job)break;if(job.skipped)continue;
  let outcome:'sent'|'retry'|'failed'|'uncertain'='sent';
  try{await sendEmail(job);sent++;}catch(error){outcome=deliveryOutcome(error);failed++;}
  // An acknowledgement failure leaves the lease for manual reconciliation, not automatic resending.
  const result=await emailRpc('finish',{p_id:job.id,p_lease:job.lease,p_result:outcome});
  if(!result?.updated)throw Error('Email delivery acknowledgement failed');
 }
 return {sent,failed};
}
