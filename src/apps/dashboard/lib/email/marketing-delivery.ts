import nodemailer from 'nodemailer';
import {createClient} from '@supabase/supabase-js';
import {emailJpegSize,marketingTemplate,type MarketingDraft} from '../../../../packages/shared/src/email-marketing';
import {deliveryOutcome} from './delivery';
type Job={id:string;lease:string;recipient:string;token:string;draft:MarketingDraft;skipped?:boolean};
export function marketingTransport(){
 const host=process.env.OXYYRA_MARKETING_SMTP_HOST,user=process.env.OXYYRA_MARKETING_SMTP_USER,pass=process.env.OXYYRA_MARKETING_SMTP_PASSWORD;
 const port=Number(process.env.OXYYRA_MARKETING_SMTP_PORT??465);
 if(!host||!user||!pass||![465,587].includes(port)||host==='mail.oxyyra.com'||/truehost|localhost|^127\.|^10\.|^192\.168\./i.test(host))throw Error('Approved marketing sender not configured');
 return nodemailer.createTransport({host,port,secure:port===465,requireTLS:true,auth:{user,pass},tls:{minVersion:'TLSv1.2',rejectUnauthorized:true},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:15000,disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
}
export async function marketingRpc(action:string,values:Record<string,unknown>={}){
 const token=process.env.OXYYRA_EMAIL_WORKER_SECRET;if(!token)throw Error('Worker unavailable');
 const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(15000)})}});
 const {data,error}=await client.rpc('marketing_worker',{p_token:token,p_action:action,...values});if(error)throw Error('Marketing queue unavailable');return data;
}
export async function sendMarketing(job:Job,transport:ReturnType<typeof marketingTransport>){
 if(!/^[^\s<>@\r\n]+@[^\s<>@\r\n]+\.[^\s<>@\r\n]+$/.test(job.recipient)||!/^[a-f0-9]{64}$/.test(job.token))throw Error('Invalid recipient');
 const unsubscribe=`https://chat.oxyyra.com/email/unsubscribe?token=${job.token}`;
 const oneClick=`https://chat.oxyyra.com/api/email/unsubscribe?token=${job.token}`;
 const template=marketingTemplate(job.draft,'cid:promotion@oxyyra.com',unsubscribe);
 const attachments:{filename:string;content:Buffer;contentType:string;cid:string;contentDisposition:'inline'}[]=[];
 if(job.draft.image_path){
  const response=await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/campaign-images/${job.draft.image_path}`,{signal:AbortSignal.timeout(10000)});
  if(!response.ok||Number(response.headers.get('content-length')??0)>400000)throw Error('Campaign image unavailable');
  const reader=response.body?.getReader();if(!reader)throw Error('Campaign image unavailable');let length=0;const chunks:Uint8Array[]=[];
  while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>400000){await reader.cancel();throw Error('Campaign image too large');}chunks.push(value);}
  const content=Buffer.concat(chunks),size=emailJpegSize(content);
  if(size?.width!==1200||size.height!==600)throw Error('Campaign image size invalid');
  attachments.push({filename:'oxyyra-promotion.jpg',content,contentType:'image/jpeg',cid:'promotion@oxyyra.com',contentDisposition:'inline'});
 }
 const sender=process.env.OXYYRA_MARKETING_FROM??'info@oxyyra.com';if(!/^[a-z0-9._-]+@oxyyra\.com$/i.test(sender))throw Error('Invalid marketing sender');
 const result=await transport.sendMail({from:{name:'Oxyyra',address:sender},to:{address:job.recipient,name:''},replyTo:'support@oxyyra.com',subject:template.subject,html:template.html,text:template.text,attachments,messageId:`<marketing-${job.id}@oxyyra.com>`,headers:{'List-Unsubscribe':`<${oneClick}>`,'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}});
 if(!result.accepted?.length)throw Object.assign(Error('Recipient rejected'),{code:'EENVELOPE'});
}
export async function drainMarketingQueue(){
 // No fallback to transactional Truehost credentials. Check provider before claiming any job.
 const state=await marketingRpc('health');if(!state.enabled||!state.approved)return {sent:0,paused:true};
 const transport=marketingTransport();const job=await marketingRpc('claim') as Job|null;
 if(!job||job.skipped)return {sent:0};let outcome:'sent'|'retry'|'failed'|'uncertain'='sent';
 try{await sendMarketing(job,transport);}catch(error){outcome=deliveryOutcome(error);}
 const result=await marketingRpc('finish',{p_id:job.id,p_lease:job.lease,p_result:outcome});if(!result?.updated)throw Error('Marketing acknowledgement failed');
 return {sent:outcome==='sent'?1:0,outcome};
}
