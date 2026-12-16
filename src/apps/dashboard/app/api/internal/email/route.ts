import {timingSafeEqual,randomUUID} from 'node:crypto';
import {drainEmailQueue,emailRpc,mailTransport,sendEmail} from '../../../../lib/email/delivery';
import type {EmailKind} from '../../../../lib/email/templates';
import {confirmationTemplate} from '../../../../lib/email/confirmation-template';
import {drainMarketingQueue} from '../../../../lib/email/marketing-delivery';
export const maxDuration=180;
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function POST(request:Request){
 const expected=process.env.OXYYRA_EMAIL_WORKER_SECRET,provided=request.headers.get('authorization')??'';
 if(!expected||!/^[a-f0-9]{64}$/.test(expected)||!/^Bearer [a-f0-9]{64}$/.test(provided)||!timingSafeEqual(Buffer.from(provided.slice(7)),Buffer.from(expected)))return reply({error:'Unauthorized'},401);
 let step='request';
 try{
  const reader=request.body?.getReader();let raw='';
  if(reader){let size=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>256){await reader.cancel();return reply({error:'Request too large'},413);}chunks.push(value);}raw=Buffer.concat(chunks).toString('utf8');}
  const mode=raw?JSON.parse(raw).mode:undefined;
  if(mode==='marketing'){step='marketing';return reply(await drainMarketingQueue());}
  if(mode==='verify'){
   step='queue';const state=await emailRpc('health');
   step='smtp_info';await mailTransport('info').verify();step='smtp_support';await mailTransport('support').verify();
   return reply({smtp:'verified',queue:state});
  }
  if(mode==='test-confirmation'){
   // Exactly one internal preview; no customer account, OTP or payment is created.
   step='confirmation_preview';
   const template=confirmationTemplate('123456',true);
   const result=await mailTransport('info').sendMail({from:{name:'Oxyyra',address:'info@oxyyra.com'},to:{name:'Oxyyra verification test',address:'info@oxyyra.com'},replyTo:'support@oxyyra.com',subject:template.subject,html:template.html,text:template.text,messageId:`<verification-preview-${randomUUID()}@mail.oxyyra.com>`,headers:{'Auto-Submitted':'auto-generated'}});
   if(!result.accepted?.length)throw new Error('Preview not accepted');
   return reply({testEmails:1,smtp:'accepted',validAccountCode:false});
  }
  if(mode==='test'){
   // Hard-coded internal recipients; never accept arbitrary email/content through this endpoint.
   const kinds:EmailKind[]=['welcome','receipt','support_ack','support_notice'];
   for(const kind of kinds)await sendEmail({id:randomUUID(),lease:randomUUID(),kind,recipient:kind==='support_notice'?'support@oxyyra.com':'info@oxyyra.com',name:'Oxyyra test',payload:{reference:'TEST-NOT-A-PAYMENT',receipt_id:'TEST',product:'Preview only — no subscription created',amount_cents:250000,currency:'KES',paid_at:new Date().toISOString(),ticket_id:'TEST-NOT-A-TICKET',subject:'Email integration test',body:'This is a delivery test. No customer support request or payment was created.'}},true);
   return reply({testEmails:4});
  }
  if(mode!==undefined)return reply({error:'Invalid operation'},400);
  return reply(await drainEmailQueue());
 }catch(error){
  const rawCode=(error as {code?:string})?.code??'UNAVAILABLE';
  const code=/^[A-Z0-9_]{1,32}$/.test(rawCode)?rawCode:'UNAVAILABLE';
  console.error('[Oxyyra email] Configuration/delivery failure',{step,code});
  return reply({error:'Email delivery unavailable. Check configuration or delivery status.',step,code},503);
 }
}
