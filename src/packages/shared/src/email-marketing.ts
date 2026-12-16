export const marketingAudiences = [
  {value:'all',label:'All users',description:'Every verified account'},
  {value:'subscribers',label:'Active subscribers',description:'An active, paid subscription'},
  {value:'initializers',label:'Checkout starters',description:'Started checkout, no completed payment'},
  {value:'free',label:'Free users',description:'No active paid subscription'},
] as const;
export type MarketingAudience = typeof marketingAudiences[number]['value'];
export type MarketingDraft = {id?:string;revision:number;subject:string;preheader:string;heading:string;body:string;button_label:string;button_url:string;image_path:string;image_alt:string;audience:MarketingAudience};
export type MarketingCampaign = MarketingDraft & {id:string;status:'draft'|'queued'|'canceled';created_at:string;updated_at:string;queued_at:string|null;counts:Record<string,number>};
export const emptyMarketingDraft = ():MarketingDraft => ({revision:0,subject:'',preheader:'',heading:'',body:'',button_label:'Explore Oxyyra',button_url:'https://chat.oxyyra.com/pricing',image_path:'',image_alt:'',audience:'all'});
const fields={subject:120,preheader:180,heading:120,body:6000,button_label:40,button_url:500,image_path:100,image_alt:160} as const;
export function validateMarketingDraft(value:unknown):MarketingDraft {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid email draft.');
  const draft=value as MarketingDraft;
  if(!Number.isSafeInteger(draft.revision)||draft.revision<0||draft.id!==undefined&&!/^[a-f0-9-]{36}$/i.test(draft.id))throw Error('Invalid draft revision.');
  for(const [field,max] of Object.entries(fields)){
    const v=draft[field as keyof typeof fields];
    if(typeof v!=='string'||v.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v))throw Error(`Check ${field.replaceAll('_',' ')}.`);
  }
  if(/[\r\n]/.test(draft.subject)||!draft.subject.trim()||!draft.heading.trim()||!draft.body.trim())throw Error('Add a subject, headline and message.');
  if(!marketingAudiences.some(a=>a.value===draft.audience))throw Error('Choose an audience.');
  if(draft.image_path&&!/^email\/[a-f0-9-]{36}\.jpg$/.test(draft.image_path))throw Error('Upload the email image first.');
  if(draft.image_path&&!draft.image_alt.trim())throw Error('Describe the image for accessibility.');
  if(Boolean(draft.button_label)!==Boolean(draft.button_url))throw Error('Add both button text and link, or leave both empty.');
  if(draft.button_url){let url:URL;try{url=new URL(draft.button_url);}catch{throw Error('Use an Oxyyra HTTPS link.');}
    if(url.protocol!=='https:'||!['chat.oxyyra.com','oxyyra.com','pay.oxyyra.com'].includes(url.hostname)||url.username||url.password)throw Error('Use an Oxyyra HTTPS link.');}
  return Object.fromEntries([...Object.keys(fields),'id','revision','audience'].filter(k=>draft[k as keyof MarketingDraft]!==undefined).map(k=>[k,draft[k as keyof MarketingDraft]])) as MarketingDraft;
}
export function emailJpegSize(bytes:Uint8Array):{width:number;height:number}|null{
  if(bytes.length<12||bytes[0]!==255||bytes[1]!==216)return null;
  let offset=2;
  while(offset+4<bytes.length){
    if(bytes[offset++]!==255)return null;
    while(bytes[offset]===255)offset++;
    const marker=bytes[offset++];if(marker===217||marker===218)return null;
    const length=bytes[offset]*256+bytes[offset+1];if(length<2||offset+length>bytes.length)return null;
    if([192,193,194].includes(marker)&&length>=8)return {height:bytes[offset+3]*256+bytes[offset+4],width:bytes[offset+5]*256+bytes[offset+6]};
    offset+=length;
  }return null;
}
const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
// Shared by the preview and sender: no arbitrary HTML, scripts or remote-image URLs.
export function marketingTemplate(draft:MarketingDraft,imageUrl:string,unsubscribeUrl:string){
  const d=validateMarketingDraft(draft);
  const text=[d.heading,d.body,d.button_url?`${d.button_label}: ${d.button_url}`:'',`Unsubscribe from promotions: ${unsubscribeUrl}`,'Oxyyra · https://chat.oxyyra.com · support@oxyyra.com'].filter(Boolean).join('\n\n');
  const html=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#090909;color:#f5f3ee;font-family:Arial,Helvetica,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${escape(d.preheader)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px"><tr><td style="padding:0 8px 24px;font-size:24px;font-weight:bold">Oxyyra<span style="color:#62dc91">.</span></td></tr><tr><td style="background:#151513;border:0;border-radius:22px;overflow:hidden">${d.image_path?`<img src="${escape(imageUrl)}" alt="${escape(d.image_alt)}" width="600" height="300" style="display:block;width:100%;height:auto;aspect-ratio:2/1;border:0;border-radius:22px 22px 0 0">`:''}<div style="padding:28px"><p style="margin:0 0 14px;font-size:10px;letter-spacing:2px;color:#91b69b">A LITTLE MORE OXYYRA</p><h1 style="margin:0 0 20px;font-size:29px;line-height:1.2">${escape(d.heading)}</h1><div style="color:#c1c1b7;font-size:15px;line-height:1.8;white-space:pre-wrap">${escape(d.body)}</div>${d.button_url?`<p style="margin:26px 0 4px"><a href="${escape(d.button_url)}" style="display:inline-block;padding:14px 24px;border-radius:30px;background:#62dc91;color:#000000!important;-webkit-text-fill-color:#000000;font-weight:bold;font-size:14px;text-decoration:none">${escape(d.button_label)} &rarr;</a></p>`:''}</div></td></tr><tr><td style="padding:24px 8px;font-size:11px;line-height:1.8;color:#8f8f85">You opted in to Oxyyra promotions. <a href="${escape(unsubscribeUrl)}" style="color:#bdbdb4">Unsubscribe</a> anytime; account and payment emails will continue.<br>Oxyyra · <a href="https://chat.oxyyra.com/privacy" style="color:#bdbdb4">Privacy</a> · support@oxyyra.com</td></tr></table></td></tr></table></body></html>`;
  return {subject:d.subject,text,html};
}
