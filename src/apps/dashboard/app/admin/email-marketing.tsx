"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import {Check,Eye,ImagePlus,Mail,Plus,RefreshCw,Save,Send,ShieldCheck,X} from 'lucide-react';
import SettingsSelect from '../settings/settings-select';
import {emptyMarketingDraft,marketingAudiences,marketingTemplate,validateMarketingDraft,type MarketingCampaign,type MarketingDraft} from '../../../../packages/shared/src/email-marketing';
import styles from './email-marketing.module.css';
type Request=<T>(action:string,values?:Record<string,unknown>)=>Promise<T>;
type Data={config:{enabled:boolean;approved:boolean;hourlyLimit:number};rows:MarketingCampaign[]};
type Audience={matched:number;eligible:number;excluded:number;fingerprint:string};
const imageUrl=(path:string)=>path?`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/campaign-images/${path}`:'';
const date=(value:string)=>new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short'});
function asDraft(c:MarketingDraft):MarketingDraft{return {id:c.id,revision:c.revision,subject:c.subject,preheader:c.preheader,heading:c.heading,body:c.body,button_label:c.button_label,button_url:c.button_url,image_path:c.image_path,image_alt:c.image_alt,audience:c.audience};}
export default function EmailMarketing({request}:{request:Request}){
 const [data,setData]=useState<Data|null>(null),[draft,setDraft]=useState<MarketingDraft>(emptyMarketingDraft),[saved,setSaved]=useState('');
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [audience,setAudience]=useState<Audience|null>(null),[confirm,setConfirm]=useState(false),[preview,setPreview]=useState(false);
 const [source,setSource]=useState<string|null>(null),[focus,setFocus]=useState(50);
 const canvas=useRef<HTMLCanvasElement>(null),fileInput=useRef<HTMLInputElement>(null),operation=useRef(false),loadVersion=useRef(0);
 const current=data?.rows.find(c=>c.id===draft.id),readOnly=Boolean(current&&current.status!=='draft');
 const dirty=JSON.stringify(draft)!==saved,allowed=Boolean(data?.config.enabled&&data?.config.approved);
 const refresh=useCallback(async()=>{const version=++loadVersion.current;setLoading(true);try{const result=await request<Data>('marketing_list');if(version===loadVersion.current)setData(result);}finally{if(version===loadVersion.current)setLoading(false);}},[request]);
 useEffect(()=>{void refresh().catch(e=>setError(e.message));return()=>{loadVersion.current++;};},[refresh]);
 useEffect(()=>{return()=>{if(source)URL.revokeObjectURL(source);};},[source]);
 useEffect(()=>{
  if(!source)return;let canceled=false;const img=new Image();img.onload=()=>{if(canceled||!canvas.current)return;
   const ctx=canvas.current.getContext('2d');if(!ctx)return;const w=img.naturalWidth,h=img.naturalHeight;
   const cropW=Math.min(w,h*2),cropH=cropW/2;ctx.fillStyle='#101010';ctx.fillRect(0,0,1200,600);
   ctx.drawImage(img,(w-cropW)*focus/100,(h-cropH)*focus/100,cropW,cropH,0,0,1200,600);
  };img.onerror=()=>setError('This image could not be opened.');img.src=source;return()=>{canceled=true;};
 },[source,focus]);
 async function run(work:()=>Promise<void>){if(operation.current)return;operation.current=true;setBusy(true);setError('');setNotice('');try{await work();}catch(e){setError(e instanceof Error?e.message:'Email campaign unavailable.');}finally{operation.current=false;setBusy(false);}}
 function update<K extends keyof MarketingDraft>(key:K,value:MarketingDraft[K]){setDraft(d=>({...d,[key]:value}));setAudience(null);setConfirm(false);setNotice('');}
 function choose(c?:MarketingCampaign){if(busy)return;if(dirty&&draft.subject&&!window.confirm('Discard unsaved email changes?'))return;const d=c?asDraft(c):emptyMarketingDraft();setDraft(d);setSaved(c?JSON.stringify(d):'');setAudience(null);setConfirm(false);setError('');setNotice('');setSource(null);}
 async function save(){await run(async()=>{const d=validateMarketingDraft(draft);const result=await request<MarketingCampaign>('marketing_save',{draft:d});const next=asDraft(result);setDraft(next);setSaved(JSON.stringify(next));setAudience(null);setConfirm(false);await refresh();setNotice('Draft saved. No emails sent.');});}
 async function review(){await run(async()=>{if(!draft.id||dirty)throw Error('Save your draft before reviewing recipients.');setAudience(await request<Audience>('marketing_audience',{id:draft.id}));setConfirm(false);});}
 async function queue(){await run(async()=>{if(!allowed||!confirm||!audience||dirty)throw Error('Review and confirm the saved campaign first.');const result=await request<{queued:number}>('marketing_queue',{id:draft.id,confirm:true,fingerprint:audience.fingerprint});setAudience(null);setConfirm(false);await refresh();setNotice(`${result.queued} emails queued. Accepted delivery will be tracked here.`);});}
 async function upload(){await run(async()=>{if(!canvas.current)throw Error('Choose an image first.');let base64='';for(const quality of [.86,.7,.5]){base64=canvas.current.toDataURL('image/jpeg',quality).split(',')[1];if(base64.length<530000)break;}if(base64.length>=530000)throw Error('Try a simpler or smaller image.');const result=await request<{path:string}>('marketing_image',{base64});update('image_path',result.path);setSource(null);setNotice('Image cropped to 1200 × 600 and attached to this draft.');});}
 function pick(file?:File){if(!file)return;if(file.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('Choose JPG, PNG or WebP under 8 MB.');return;}setSource(URL.createObjectURL(file));setFocus(50);setError('');}
 const displayDraft={...draft,subject:draft.subject||'Your next great reply',heading:draft.heading||'Something good is coming.',body:draft.body||'Your message will appear here.',image_alt:draft.image_alt||'Promotional image'};
 let html='';try{html=marketingTemplate(displayDraft,imageUrl(draft.image_path),'https://chat.oxyyra.com/email/unsubscribe').html;}catch{/* Invalid fields show validation on save, never arbitrary HTML. */}
 return <section className={styles.root} aria-label="Email marketing">
  <div className={styles.intro} style={{justifyContent:'flex-end'}}><button onClick={()=>choose()} disabled={busy}><Plus size={15}/>New email</button></div>
  <div className={styles.provider}><ShieldCheck size={19}/><div><strong>{allowed?'Marketing delivery ready':'Sending is paused · provider setup needed'}</strong><p>{allowed?`Up to ${data?.config.hourlyLimit} sends/hour, paced separately from receipts and account emails.`:'Truehost shared/cPanel mail cannot be used for bulk promotions. Drafts and previews work now; connect an approved marketing sender before sending.'}</p></div></div>
  {error&&<p className={styles.error} role="alert">{error}</p>}{notice&&<p className={styles.notice} role="status"><Check size={14}/>{notice}</p>}
  <div className={styles.layout}>
   <aside className={styles.library}><div className={styles.sectionTitle}><strong>Your emails</strong><button aria-label="Refresh campaigns" disabled={busy||loading} onClick={()=>void run(refresh)}><RefreshCw size={14}/></button></div>
    {loading&&!data?<p role="status">Loading campaigns…</p>:!data?.rows.length?<div className={styles.empty}><Mail size={25}/><strong>Your first campaign starts here.</strong><p>Save a draft. Nothing sends automatically.</p></div>:data.rows.map(c=><button className={`${styles.campaign} ${draft.id===c.id?styles.selected:''}`} onClick={()=>choose(c)} key={c.id} disabled={busy}><span>{c.subject}</span><small>{c.status==='queued'?(c.counts.pending||c.counts.processing?'Sending / queued':'Finished'):c.status} · {date(c.updated_at)}</small>{c.status!=='draft'&&<small>{c.counts.sent??0} accepted · {c.counts.failed??0} failed · {c.counts.uncertain??0} uncertain · {c.counts.canceled??0} skipped</small>}</button>)}
   </aside>
   <div className={styles.editor}>
    <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>{readOnly?'CAMPAIGN RECORD':'THE COMPOSE STUDIO'}</span><h3>{readOnly?'Your campaign':'Write something worth opening.'}</h3></div><button onClick={()=>setPreview(v=>!v)} aria-expanded={preview}><Eye size={15}/>{preview?'Hide preview':'Preview'}</button></div>
    {!readOnly&&<button className={styles.starter} disabled={busy} onClick={()=>{setDraft(d=>({...d,subject:'Your next great reply starts here',preheader:'Make room for more natural conversations.',heading:'Less overthinking. More you.',body:'The right words are closer than you think.\n\nOpen Oxyyra to explore your reply tools, find a plugin that fits your style, and keep your conversations moving.',button_label:'Explore Oxyyra',button_url:'https://chat.oxyyra.com/pricing'}));setAudience(null);setConfirm(false);}}>Start with a promotion <Plus size={13}/></button>}
    <fieldset disabled={busy||readOnly} className={styles.fields}>
     <label>Subject<input maxLength={120} value={draft.subject} onChange={e=>update('subject',e.target.value)} placeholder="Give them a reason to open"/></label>
     <label>Preview text<input maxLength={180} value={draft.preheader} onChange={e=>update('preheader',e.target.value)} placeholder="The short line beside your subject"/></label>
     <div className={styles.imageArea}>{draft.image_path?<><img src={imageUrl(draft.image_path)} alt={draft.image_alt||'Campaign image'}/>{!readOnly&&<button type="button" onClick={()=>update('image_path','')} aria-label="Remove campaign image"><X size={15}/></button>}</>:<button type="button" onClick={()=>fileInput.current?.click()}><ImagePlus size={24}/><strong>Add a campaign image</strong><small>Every email uses the same 2:1 crop · optional</small></button>}<input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>{pick(e.target.files?.[0]);e.target.value='';}}/></div>
     {source&&<div className={styles.crop}><canvas ref={canvas} width={1200} height={600}/><label>Adjust crop<input type="range" min="0" max="100" value={focus} onChange={e=>setFocus(Number(e.target.value))}/></label><div><button onClick={()=>setSource(null)}>Cancel</button><button onClick={()=>void upload()}><Check size={14}/>Use this crop</button></div></div>}
     {draft.image_path&&<label>Image description<input maxLength={160} value={draft.image_alt} onChange={e=>update('image_alt',e.target.value)} placeholder="Describe the image for screen readers"/></label>}
     <label>Headline<input maxLength={120} value={draft.heading} onChange={e=>update('heading',e.target.value)} placeholder="A strong, simple message"/></label>
     <label>Message<textarea rows={7} maxLength={6000} value={draft.body} onChange={e=>update('body',e.target.value)} placeholder="Tell them what’s new…"/></label>
     <div className={styles.pair}><label>Button text<input maxLength={40} value={draft.button_label} onChange={e=>update('button_label',e.target.value)}/></label><label>Oxyyra link<input type="url" maxLength={500} value={draft.button_url} onChange={e=>update('button_url',e.target.value)}/></label></div>
     <label>Send to<SettingsSelect label="Campaign audience" value={draft.audience} onChange={v=>update('audience',v as MarketingDraft['audience'])}>{marketingAudiences.map(a=><option key={a.value} value={a.value} data-detail={a.description}>{a.label}</option>)}</SettingsSelect></label>
    </fieldset>
    {preview&&<div className={styles.preview}><div><span>EMAIL PREVIEW</span><small>Image embedded as an attachment · 1200 × 600</small></div>{html?<iframe title="Promotional email preview" sandbox="" srcDoc={html}/>:<p>Complete the fields with a valid Oxyyra link to preview.</p>}</div>}
    {!readOnly?<><div className={styles.actions}><button disabled={busy||!dirty} onClick={()=>void save()}><Save size={15}/>{busy?'Working…':'Save draft'}</button><button disabled={busy||dirty||!draft.id} onClick={()=>void review()}>Review audience <Send size={14}/></button></div>
     <p className={styles.footnote}>Only verified, opted-in users qualify. “All users” never overrides consent. Receipts and security emails are unaffected.</p>
     {audience&&<div className={styles.review}><div className={styles.numbers}><div><strong>{audience.matched}</strong><small>Matched</small></div><div><strong>{audience.eligible}</strong><small>Opted in</small></div><div><strong>{audience.excluded}</strong><small>Excluded</small></div></div><p>Checkout starters began a subscription checkout but have no completed payment. Recipients are checked again before delivery.</p><label><input type="checkbox" checked={confirm} disabled={!allowed||busy||!audience.eligible} onChange={e=>setConfirm(e.target.checked)}/>I reviewed this email and its {audience.eligible} recipients.</label><button className={styles.send} disabled={!allowed||!confirm||!audience.eligible||busy||dirty} onClick={()=>void queue()}><Send size={15}/>Queue {audience.eligible} emails</button>{!allowed&&<small>Sending stays disabled until an approved marketing provider is connected.</small>}</div>}
    </>:current?.status==='queued'&&Boolean(current.counts.pending)&&<button disabled={busy} onClick={()=>void run(async()=>{if(!window.confirm('Stop this campaign’s unsent emails? Already accepted emails cannot be recalled.'))return;await request('marketing_cancel',{id:draft.id});await refresh();setNotice('Unsent emails stopped.');})}>Stop unsent emails</button>}
   </div>
  </div>
 </section>;
}
