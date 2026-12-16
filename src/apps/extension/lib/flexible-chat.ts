import type { DetectedConversation } from "@oxyyra/shared";
import {chooseReplyEditor,typeReply} from './type-reply';

export type FlexibleOptions = { customerSide: "left" | "right" | "unknown"; newestFirst: boolean };
const clean = (v: string | null | undefined) => v?.replace(/\s+/g, " ").trim() ?? "";
const visible = (e: HTMLElement) => e.getClientRects().length > 0
  && !e.closest('[hidden], [aria-hidden="true"]')
  && getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none";
// aria-hidden affects assistive technology, not necessarily visual rendering.
// A drawn region follows visible text; native adapter visibility is unchanged.
const drawnVisible=(e:HTMLElement)=>e.getClientRects().length>0&&!e.closest('[hidden]')
  &&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';
const excluded = "script,style,textarea,input,select,[contenteditable],button,[role=button],aside,nav,header,footer,time,.timestamp,.message-time,.message-date,.chat-time,.chat-date,.material-icons,.sr-only,[data-oxyyra-picker],[data-timestamp],[class*=timestamp],[class*=message-time],[class*=message_time],[class*=message-date],[class*=message_date],[class*=messageTime],[class*=messageDate]";
// Some chat apps make the whole message clickable. A role=button ancestor is
// not proof that its text is a UI control. Native readers keep their old filter.
const drawnExcluded=excluded.replace(',[role=button]','')+',[role=banner],[role=navigation],[role=toolbar]';
const bodySelector='.bubble,.message-bubble,.message-body,.message-text,.timeline-body,[data-message-body],[data-message-text]';
const nameHint=/(?:^|[\s_-])(?:sender(?:[\s_-]?name)?|author[\s_-]?name|display[\s_-]?name|user[\s_-]?name|participant[\s_-]?name|avatar|profile[\s_-]?link)(?:$|[\s_-])/i;
const statusHint=/(?:^|[\s_-])(?:read[\s_-]?receipt|read[\s_-]?status|message[\s_-]?status|message[\s_-]?actions?|reaction|attachment[\s_-]?title|pin[\s_-]?title)(?:$|[\s_-])/i;
const metadataLine = (value:string) => /^\d{1,2}:\d{2}(?::\d{2})?(?:\s?[ap]m)?$/i.test(value)
  || /^\d{1,2}:\d{2}(?::\d{2})?\s+(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}(?:\s*[—–-]\s*(?:a few|\d+|an?|one)\s+(?:seconds?|minutes?|hours?|days?)\s+ago)?$/i.test(value);
const rootSelectors = '[role="log"], [data-chat-messages], .chat-messages, .message-list, .messages-list, .conversation-messages, .chat-history, .messages-container, .message-container, .chat-messages-container';
const hash = (value: string) => { let h=2166136261;for (let i=0;i<value.length;i++) h=Math.imul(h^value.charCodeAt(i),16777619);return (h>>>0).toString(36); };

// Opt-in, page-memory only. No all-sites permission, durable message cache,
// automatic scrolling, screenshots, frame access, or automatic sending.
export function createFlexibleReader() {
  const pageKey=crypto.randomUUID();
  let enabled=false, root: HTMLElement | null=null, epoch=0;
  let options: FlexibleOptions={customerSide:"left",newestFirst:false};
  let previousKeys=new Set<string>();
  let previousIdentity="";
  let cancelPick: (()=>void) | undefined;
  type Bounds={left:number;top:number;right:number;bottom:number;width:number;height:number};
  let drawn: {left:number;top:number;width:number;height:number;viewportWidth:number;viewportHeight:number;scrollX:number;scrollY:number;anchorWidth:number}|null=null;

  function areaBounds():Bounds|null {
    if(!drawn)return null;
    if(!root?.isConnected||innerWidth!==drawn.viewportWidth||innerHeight!==drawn.viewportHeight
      ||scrollX!==drawn.scrollX||scrollY!==drawn.scrollY){setRoot(null);return null;}
    const anchor=root.getBoundingClientRect();
    if(Math.abs(anchor.width-drawn.anchorWidth)>2){setRoot(null);return null;}
    const left=anchor.left+drawn.left,top=anchor.top+drawn.top;
    return {left,top,right:left+drawn.width,bottom:top+drawn.height,width:drawn.width,height:drawn.height};
  }
  function containsText(node:Node,area:Bounds) {
    const range=document.createRange();range.selectNodeContents(node);
    const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
    if(!rects.length)return false;
    let left=Math.max(0,area.left),right=Math.min(innerWidth,area.right),top=Math.max(0,area.top),bottom=Math.min(innerHeight,area.bottom);
    // getClientRects alone includes offscreen text in scroll containers. Honour
    // their clipping, so a drawn box never captures hidden/unloaded history.
    for(let p=node.parentElement;p&&p!==document.documentElement;p=p.parentElement){
      const style=getComputedStyle(p),box=p.getBoundingClientRect();
      if(/auto|scroll|hidden|clip/.test(style.overflowX)){left=Math.max(left,box.left);right=Math.min(right,box.right);}
      if(/auto|scroll|hidden|clip/.test(style.overflowY)){top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);}
    }
    return rects.every(r=>r.left>=left-1&&r.right<=right+1&&r.top>=top-1&&r.bottom<=bottom+1);
  }

  function validRoot(e: HTMLElement) {
    const box=e.getBoundingClientRect();
    return visible(e) && !e.matches("html,body,aside,nav,form") && !e.closest("aside,nav")
      && !e.querySelector('textarea,input,select,[contenteditable],aside,nav,form')
      && box.width>=180 && box.height>=80;
  }
  function text(e: HTMLElement,area?:Bounds) {
    const parts:string[]=[];let n:Node|null,count=0,length=0;
    const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
    while ((n=walker.nextNode()) && count++<600 && length<4000) {
      const p=n.parentElement;
      if (!p || p.closest(excluded) || !visible(p) || area&&!containsText(n,area)) continue;
      const part=clean(n.textContent);parts.push(part);length+=part.length;
    }
    return clean(parts.join(" ")).slice(0,4000);
  }
  function bubbles(selected: HTMLElement,area?:Bounds) {
    const anchor=selected.getBoundingClientRect();
    const bounds=area?{left:Math.max(anchor.left,area.left),right:Math.min(anchor.right,area.right),width:Math.min(anchor.right,area.right)-Math.max(anchor.left,area.left)}:anchor;
    const found:Array<{node:HTMLElement;side:"left"|"right";text:string}>=[];
    let visited=0,exhausted=false;
    function walk(e: HTMLElement,depth:number) {
      if (++visited>2500 || depth>7 || found.length>=250) {exhausted=true;return;}
      if (!visible(e) || e.matches(excluded)) return;
      const box=e.getBoundingClientRect();
      if(area&&(box.right<=area.left||box.left>=area.right||box.bottom<=area.top||box.top>=area.bottom))return;
      const left=box.left-bounds.left,right=bounds.right-box.right;
      const offset=Math.max(12,bounds.width*.035);
      // Position is a user-confirmed convention, not an inferred sender name.
      // Full-width rows, centered metadata and tiny warning icons are excluded.
      if (box.width>=40 && box.height>=12 && box.width<bounds.width*.94
        && Math.abs(left-right)>offset && Math.min(left,right)<bounds.width*.3) {
        const value=text(e,area);
        if (value && !metadataLine(value) && /\p{L}|\p{N}|\p{Extended_Pictographic}/u.test(value) && !e.querySelector('textarea,input,select,[contenteditable]')) {
          found.push({node:e,side:left<right?"left":"right",text:value});return;
        }
      }
      for (const child of [...e.children]) walk(child as HTMLElement,depth+1);
    }
    const children=[...selected.children];
    // Prefer the newest end of long direct-row histories. A deeply nested
    // transcript that exceeds the hard limits fails closed, not on old context.
    for (const child of (options.newestFirst?children.slice(0,200):children.slice(-200))) walk(child as HTMLElement,0);
    return exhausted?[]:found;
  }
  // A user-drawn box is not a two-column chat detector. Read bounded text blocks
  // even if there is just one message, or all messages are centred/full-width.
  function drawnMessages(selected:HTMLElement,area:Bounds) {
    type Row={node:HTMLElement;side:'left'|'right'|null;text:string;top:number;body:boolean;font:number};
    const groups=new Map<HTMLElement,Row>(),names=new Set<string>();let n:Node|null,count=0;
    function hints(e:HTMLElement){return [e.className,e.getAttribute('data-testid'),e.getAttribute('data-test-id'),e.getAttribute('aria-label')].filter(v=>typeof v==='string').join(' ').replace(/([a-z])([A-Z])/g,'$1-$2');}
    function metadata(parent:HTMLElement,value:string){
      for(let p:HTMLElement|null=parent;p&&selected.contains(p);p=p.parentElement){
        const hint=hints(p);
        if(nameHint.test(hint)){names.add(value);return true;}
        if(statusHint.test(hint))return true;
        if(p.tagName==='A'&&p.querySelector('img,video,canvas'))return true;
        // Ignore icon-sized role buttons, but allow a large clickable bubble.
        if(p.getAttribute('role')==='button'){
          const r=p.getBoundingClientRect();
          if(r.width<=48&&r.height<=48&&!p.matches(bodySelector)&&!bodyUnit(parent))return true;
        }
        if(p===selected)break;
      }
      return false;
    }
    function bodyUnit(parent:HTMLElement){
      for(let p:HTMLElement|null=parent;p&&selected.contains(p);p=p.parentElement){
        const style=getComputedStyle(p),r=p.getBoundingClientRect(),hint=hints(p);
        if(p.matches(bodySelector)||/(?:^|[\s_-])message[\s_-]?(?:body|text|content)(?:$|[\s_-])/i.test(hint))return p;
        const radius=parseFloat(style.borderTopLeftRadius)||0;
        const circle=r.width<=64&&r.height<=64&&radius>=Math.min(r.width,r.height)*.45&&/^[\p{L}]$/u.test(clean(p.textContent));
        if(!circle&&radius>=8&&parseFloat(style.paddingLeft)>=4&&r.width>=40
          &&style.backgroundColor!=='rgba(0, 0, 0, 0)'&&style.backgroundColor!=='transparent'
          &&!p.querySelector('img,video,canvas,iframe,textarea,input,[contenteditable]'))return p;
        if(p===selected)break;
      }
      return null;
    }
    const walker=document.createTreeWalker(selected,NodeFilter.SHOW_TEXT);
    while((n=walker.nextNode())){
      if(++count>6000)return [];
      const parent=n.parentElement;
      if(!parent||parent.closest(drawnExcluded)||!drawnVisible(parent)||!containsText(n,area))continue;
      const value=clean(n.textContent);
      if(!value||metadataLine(value)||metadata(parent,value))continue;
      const body=bodyUnit(parent);
      let unit=body??parent.closest<HTMLElement>('.message,.chat-message,.message-in,.message-out,.timeline-panel,[data-message-id],[data-message-author],[data-chat-message],[role="listitem"]');
      if(!body&&unit!==parent&&unit?.querySelector(`${bodySelector},[role="button"]`))unit=null;
      if(!unit||!selected.contains(unit)){
        unit=parent;
        while(unit!==selected&&unit.parentElement&&selected.contains(unit.parentElement)
          && getComputedStyle(unit).display==='inline')unit=unit.parentElement;
      }
      const existing=groups.get(unit);
      if(existing){existing.text=clean(`${existing.text} ${value}`).slice(0,4000);continue;}
      if(groups.size>=250)return [];
      const box=unit.getBoundingClientRect(),left=box.left-area.left,right=area.right-box.right;
      const aligned=box.width<area.width*.94&&Math.abs(left-right)>Math.max(12,area.width*.035);
      const range=document.createRange();range.selectNodeContents(n);
      groups.set(unit,{node:unit,side:aligned?(left<right?'left':'right'):null,text:value.slice(0,4000),top:range.getBoundingClientRect().top,body:Boolean(body),font:parseFloat(getComputedStyle(parent).fontSize)||14});
    }
    const rows=[...groups.values()],bodies=rows.filter(r=>r.body);
    // Small labels immediately above a real bubble are probable sender labels,
    // not one-word messages. Never blacklist a person's actual name globally.
    for(const row of rows){
      if(row.body)continue;
      const r=row.node.getBoundingClientRect();
      const label=/^[\p{Lu}][\p{L}\p{M}'’-]*(?:\s+[\p{Lu}][\p{L}\p{M}'’-]*){0,2}$/u.test(row.text);
      if(label&&bodies.some(b=>{const box=b.node.getBoundingClientRect();return row.font<=b.font-1&&box.top-r.bottom>=-2&&box.top-r.bottom<=28&&Math.abs(r.left-box.left)<=40;}))names.add(row.text);
    }
    return rows.filter(row=>{
      if(row.body)return true;
      if(names.has(row.text))return false;
      if(/^(?:seen|read|delivered|sent)$/i.test(row.text)&&bodies.some(b=>row.font<b.font))return false;
      const r=row.node.getBoundingClientRect(),radius=parseFloat(getComputedStyle(row.node).borderTopLeftRadius)||0;
      return !(bodies.length&&/^[\p{L}]$/u.test(row.text)&&r.width<=64&&r.height<=64&&radius>=Math.min(r.width,r.height)*.45);
    });
  }
  function setRoot(next: HTMLElement | null) {
    drawn=null;
    if (root===next) return;
    root=next;epoch++;previousKeys.clear();previousIdentity="";
  }
  function autoRoot() {
    // Only a unique, explicit transcript container is eligible for auto-selection.
    const candidates=[...document.querySelectorAll<HTMLElement>(rootSelectors)].slice(0,100)
      .filter(e=>validRoot(e) && bubbles(e).length>=2);
    const innermost=candidates.filter(e=>!candidates.some(other=>other!==e && e.contains(other)));
    return innermost.length===1?(innermost[0]??null):null;
  }
  function identity(selected:HTMLElement) {
    const keyed=selected.closest<HTMLElement>('[data-conversation-id],[data-chat-id],[data-session-id]');
    const key=keyed?.getAttribute("data-conversation-id")??keyed?.getAttribute("data-chat-id")??keyed?.getAttribute("data-session-id")??"";
    const parent=selected.parentElement;
    const titles=parent?[...parent.querySelectorAll<HTMLElement>('[data-chat-title],.chat-title,.conversation-title')]
      .filter(e=>!selected.contains(e)&&visible(e)).map(e=>clean(e.textContent)).filter(Boolean):[];
    return hash([location.origin,location.pathname,location.hash,key,titles.length===1?titles[0]:""].join("|"));
  }
  function getConversation():DetectedConversation|null {
    if (!enabled || !root || !root.isConnected || (drawn?!areaBounds():!validRoot(root))) return null;
    const isDrawn=Boolean(drawn);
    const all=isDrawn?drawnMessages(root,areaBounds()!):bubbles(root);
    if (!all.length) return null;
    // Visual order avoids nested wrapper order. Reverse only when the user says
    // the page places its newest messages at the top.
    all.sort((a,b)=>('top' in a?a.top:a.node.getBoundingClientRect().top)-('top' in b?b.top:b.node.getBoundingClientRect().top));
    if (options.newestFirst) all.reverse();
    const repeats=new Map<string,number>();
    const messages=all.map((b,index)=>{
      const target=(isDrawn||options.customerSide==='unknown')&&index===all.length-1;
      const speakerUnknown=!target&&(b.side===null||options.customerSide==='unknown');
      const author=target||speakerUnknown||b.side===options.customerSide?"customer" as const:"moderator" as const;
      const key=hash(author+"|"+b.text),occurrence=repeats.get(key)??0;repeats.set(key,occurrence+1);
      return {id:`flex-message-${key}-${occurrence}`,author,text:b.text,...(speakerUnknown?{speakerUnknown:true}:{})};
    });
    const keys=new Set(messages.map(m=>m.id));
    const currentIdentity=identity(root);
    if ((previousIdentity && previousIdentity!==currentIdentity)
      || (previousKeys.size && ![...keys].some(k=>previousKeys.has(k)))) epoch++;
    previousIdentity=currentIdentity;previousKeys=keys;
    const recentMessages=messages.slice(-8);
    const latest=isDrawn||options.customerSide==='unknown'?recentMessages.at(-1):[...recentMessages].reverse().find(m=>m.author==="customer");
    if (!latest) return null;
    return {platform:"flexible-chat",conversationId:`flex-${pageKey}-${currentIdentity}-${epoch}`,
      conversationLabel:"Selected chat",messageId:`${latest.id}-ctx-${hash(JSON.stringify(recentMessages.map(m=>[m.id,m.author,m.text])))}`,latestCustomerMessage:latest.text,
      recentMessages,detectedAt:Date.now()};
  }
  function getDiagnostics() {
    const selected=Boolean(enabled&&root?.isConnected&&(drawn?areaBounds():validRoot(root)));
    const rows=selected?(drawn?drawnMessages(root!,areaBounds()!):bubbles(root!)):[];
    const targetIndex=options.newestFirst?0:rows.length-1;
    return {platform:"flexible-chat" as const,enabled,rootFound:selected,
      selection:drawn?'rectangle' as const:'container' as const,
      messageNodes:rows.length,incomingNodes:rows.filter((b,index)=>Boolean(drawn)&&index===targetIndex||b.side===options.customerSide).length,
      outgoingNodes:rows.filter((b,index)=>!(drawn&&index===targetIndex)&&b.side!==null&&options.customerSide!=='unknown'&&b.side!==options.customerSide).length,
      unlabelledNodes:rows.filter((b,index)=>!(drawn&&index===targetIndex)&&(b.side===null||options.customerSide==='unknown')).length};
  }
  function configure(action:"enable"|"configure"|"disable",next:FlexibleOptions) {
    cancelPick?.();
    if (action==="disable") {enabled=false;setRoot(null);return getDiagnostics();}
    enabled=true;
    if (next.customerSide!==options.customerSide || next.newestFirst!==options.newestFirst) {
      epoch++;previousKeys.clear();previousIdentity="";
    }
    options=next;
    if (!root?.isConnected && action==='enable') setRoot(autoRoot());
    return getDiagnostics();
  }
  async function pick() {
    cancelPick?.();enabled=true;
    setRoot(null);
    return new Promise<ReturnType<typeof getDiagnostics>>(resolve=>{
      const overlay=document.createElement("div");
      overlay.setAttribute("data-oxyyra-picker","");
      overlay.style.cssText="position:fixed;inset:0;z-index:2147483647;cursor:crosshair;touch-action:none;user-select:none;background:#0003;box-sizing:border-box";
      const hint=document.createElement('div');hint.setAttribute('role','status');hint.setAttribute('aria-live','polite');
      hint.textContent="Oxyyra · draw around the message to reply to; include earlier text for context · Esc cancels";
      hint.style.cssText="position:absolute;top:16px;left:50%;transform:translateX(-50%);max-width:calc(100% - 32px);padding:12px 16px;border-radius:12px;background:#101010;color:#fff;font:13px/1.5 system-ui,sans-serif;pointer-events:none;box-shadow:0 8px 30px #0005;text-align:center";
      const box=document.createElement('div');box.setAttribute('data-oxyyra-draw-box','');
      box.style.cssText="position:absolute;display:none;pointer-events:none;border:2px solid #35d07f;border-radius:7px;background:#35d07f0d;box-sizing:border-box;box-shadow:0 0 0 9999px #0003";
      overlay.append(box,hint);
      document.documentElement.append(overlay);
      function candidate(area:Bounds) {
        let common:HTMLElement|null=null,n:Node|null,count=0;
        const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
        while((n=walker.nextNode())){
          if(++count>6000)return null;
          const p=n.parentElement;
          if(!p||p.closest(drawnExcluded)||!drawnVisible(p)||!containsText(n,area)||!clean(n.textContent))continue;
          if(!common)common=p;
          else while(common&&!common.contains(p))common=common.parentElement;
        }
        if(!common||common.closest('aside,nav'))return null;
        // Anchor a one-message box to its chat scroller, not the individual
        // paragraph which moves when the user scrolls to newer messages.
        for(let p:HTMLElement|null=common;p&&p!==document.body;p=p.parentElement){
          if(p.matches(rootSelectors)||/(auto|scroll)/.test(getComputedStyle(p).overflowY))return p;
        }
        return common;
      }
      let start:{x:number;y:number}|null=null,pointer:number|null=null;
      function rectangle(event:PointerEvent):Bounds {
        const x=Math.max(0,Math.min(innerWidth,event.clientX)),y=Math.max(0,Math.min(innerHeight,event.clientY));
        const left=Math.min(start!.x,x),top=Math.min(start!.y,y),right=Math.max(start!.x,x),bottom=Math.max(start!.y,y);
        return {left,top,right,bottom,width:right-left,height:bottom-top};
      }
      function suppress(event:Event){event.preventDefault();event.stopImmediatePropagation();}
      function down(event:PointerEvent) {
        suppress(event);if(event.button!==0||pointer!==null)return;
        pointer=event.pointerId;start={x:event.clientX,y:event.clientY};overlay.setPointerCapture(pointer);
        Object.assign(box.style,{display:'block',left:`${start.x}px`,top:`${start.y}px`,width:'0px',height:'0px'});
      }
      function move(event:PointerEvent) {
        suppress(event);if(!start||pointer!==event.pointerId)return;
        const r=rectangle(event);Object.assign(box.style,{left:`${r.left}px`,top:`${r.top}px`,width:`${r.width}px`,height:`${r.height}px`});
      }
      function up(event:PointerEvent) {
        suppress(event);if(!start||pointer!==event.pointerId)return;
        const area=rectangle(event);overlay.releasePointerCapture(pointer);pointer=null;start=null;
        if(area.width<32||area.height<18){hint.textContent='Draw a larger box around the message · Esc cancels';return;}
        const selected=candidate(area);
        const rows=selected?drawnMessages(selected,area):[];
        if(!selected||!rows.length){
          hint.textContent='No readable page text in that box. Include the message text and try again · Esc cancels';return;
        }
        const anchor=selected.getBoundingClientRect();setRoot(selected);
        drawn={left:area.left-anchor.left,top:area.top-anchor.top,width:area.width,height:area.height,
          viewportWidth:innerWidth,viewportHeight:innerHeight,scrollX,scrollY,anchorWidth:anchor.width};
        finish();
      }
      function finish() {
        clearTimeout(timer);overlay.remove();document.removeEventListener('keydown',key,true);
        document.removeEventListener('click',suppress,true);window.removeEventListener('resize',finish);
        cancelPick=undefined;resolve(getDiagnostics());
      }
      function key(event:KeyboardEvent) {if(event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();finish();}}
      const timer=setTimeout(finish,30000);cancelPick=finish;
      overlay.addEventListener('pointerdown',down);overlay.addEventListener('pointermove',move);overlay.addEventListener('pointerup',up);
      overlay.addEventListener('pointercancel',()=>{pointer=null;start=null;box.style.display='none';});
      document.addEventListener('click',suppress,true);document.addEventListener('keydown',key,true);window.addEventListener('resize',finish);
    });
  }
  async function insertReply(conversationId:string,value:string,wpm=0) {
    const current=getConversation();
    if(!current||current.conversationId!==conversationId)return {ok:false,reason:"conversation_changed" as const};
    const isCurrent=()=>{const next=getConversation();return next?.conversationId===conversationId&&next.messageId===current.messageId;};
    // Drawing selects messages, not the composer. Ask for a deliberate field
    // click before inserting rather than guess among profile/search fields.
    if(drawn){const editor=await chooseReplyEditor();return editor?typeReply(editor,value,isCurrent,wpm):{ok:false,reason:'cancelled' as const};}
    // An unknown editor is never guessed. Copy remains available when there are
    // several possible composers, a draft, a profile form, or a rich-text editor.
    const candidates=[...document.querySelectorAll<HTMLTextAreaElement>("textarea")].filter(e=>visible(e)&&!e.disabled&&!e.readOnly
      &&!e.closest("aside,nav")&&!root?.contains(e)
      &&/reply|message|resposta|mensagem/i.test(`${e.id} ${e.name} ${e.placeholder} ${e.getAttribute("aria-label")??""}`)
      &&!/notes?|description|profile|search/i.test(`${e.id} ${e.name} ${e.placeholder} ${e.getAttribute("aria-label")??""}`));
    const composer=candidates.length===1?candidates[0]:null;
    if(!composer)return {ok:false,reason:"composer_missing" as const};
    // Require a shared non-page ancestor to keep insertion in this chat panel.
    let related=false;
    for(let p=root?.parentElement,depth=0;p&&p!==document.body&&depth<4;p=p.parentElement,depth++)if(p.contains(composer)){related=true;break;}
    if(!related)return {ok:false,reason:"composer_missing" as const};
    return typeReply(composer,value,isCurrent,wpm);
  }
  return {getConversation,getDiagnostics,insertReply,configure,pick};
}
