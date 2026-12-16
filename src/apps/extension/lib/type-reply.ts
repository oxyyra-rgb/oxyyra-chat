import {typingIntervalMs} from './typing-speed';
export type InsertResult = {ok:boolean;reason?:'conversation_changed'|'composer_missing'|'draft_exists'|'insert_blocked'|'insertion_busy'|'cancelled'};
const activeEditors=new WeakSet<HTMLElement>();
const plain=(element:HTMLElement)=>element instanceof HTMLTextAreaElement||element instanceof HTMLInputElement?element.value:(element.innerText??element.textContent??'').replace(/\r/g,'').replace(/\u00a0/g,' ');
export function replyEditor(element:Element|null):HTMLElement|null{
  const editor=element?.closest<HTMLElement>('textarea,input,[contenteditable="true"],[contenteditable="plaintext-only"]');
  if(!editor||!editor.isConnected||!editor.getClientRects().length||editor.closest('[hidden],[aria-hidden="true"],[inert]')||getComputedStyle(editor).visibility==='hidden')return null;
  if(editor instanceof HTMLInputElement&&!['text',''].includes(editor.type))return null;
  if((editor instanceof HTMLInputElement||editor instanceof HTMLTextAreaElement)&&(editor.disabled||editor.readOnly))return null;
  if(editor.getAttribute('aria-disabled')==='true'||editor.getAttribute('aria-readonly')==='true')return null;
  return editor;
}

// This is incremental editor input, never clipboard/paste, Enter or submit.
// Scripted events are not hardware keystrokes. A site may reject them; stop
// rather than bypass its input policy or overwrite/retry a partial draft.
export async function typeReply(editor:HTMLElement,text:string,isCurrent:()=>boolean,wpm=0):Promise<InsertResult>{
  if(activeEditors.has(editor))return {ok:false,reason:'insertion_busy'};
  if(!replyEditor(editor)||!text||text.length>12000)return {ok:false,reason:'composer_missing'};
  if(!isCurrent())return {ok:false,reason:'conversation_changed'};
  if(plain(editor).trim())return {ok:false,reason:'draft_exists'};
  activeEditors.add(editor);
  const interval=typingIntervalMs(wpm);
  let expected=plain(editor),interrupted=false,cancelled=false;
  const interrupt=(event:Event)=>{if(event.isTrusted)interrupted=true;};
  const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){interrupted=true;cancelled=true;}};
  editor.addEventListener('beforeinput',interrupt);document.addEventListener('keydown',escape,true);
  try{
    editor.focus({preventScroll:true});
    for(const character of text.replace(/\r\n?/g,'\n')){
      if(cancelled)return {ok:false,reason:'cancelled'};
      if(!isCurrent())return {ok:false,reason:'conversation_changed'};
      if(interrupted||!replyEditor(editor)||document.activeElement!==editor||plain(editor)!==expected)return {ok:false,reason:'insert_blocked'};
      const before=new InputEvent('beforeinput',{bubbles:true,composed:true,cancelable:true,inputType:'insertText',data:character});
      if(!editor.dispatchEvent(before))return {ok:false,reason:'insert_blocked'};
      // Event handlers may navigate, change a draft or replace the editor.
      if(!isCurrent())return {ok:false,reason:'conversation_changed'};
      if(!replyEditor(editor)||plain(editor)!==expected||document.activeElement!==editor)return {ok:false,reason:'insert_blocked'};
      const next=expected+character;
      if(editor instanceof HTMLTextAreaElement||editor instanceof HTMLInputElement){
        if(editor.maxLength>=0&&next.length>editor.maxLength)return {ok:false,reason:'insert_blocked'};
        const prototype=editor instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(prototype,'value')?.set?.call(editor,next);
        editor.setSelectionRange(next.length,next.length);
        editor.dispatchEvent(new InputEvent('input',{bubbles:true,composed:true,inputType:'insertText',data:character}));
      }else{
        const selection=window.getSelection(),range=document.createRange();
        range.selectNodeContents(editor);range.collapse(false);selection?.removeAllRanges();selection?.addRange(range);
        // Browser editing preserves supported rich-editor state; no textContent
        // fallback that would destroy editor markup or silently overwrite text.
        if(!document.execCommand('insertText',false,character))return {ok:false,reason:'insert_blocked'};
      }
      expected=next;
      await new Promise(resolve=>setTimeout(resolve,interval));
      if(cancelled)return {ok:false,reason:'cancelled'};
      if(plain(editor)!==expected)return {ok:false,reason:'insert_blocked'};
    }
    if(!isCurrent())return {ok:false,reason:'conversation_changed'};
    return {ok:true};
  }catch{return {ok:false,reason:'insert_blocked'};}
  finally{activeEditors.delete(editor);editor.removeEventListener('beforeinput',interrupt);document.removeEventListener('keydown',escape,true);}
}

let picking=false;
// Explicit target selection for arbitrary/drawn sites: no guessed textarea.
export function chooseReplyEditor():Promise<HTMLElement|null>{
  if(picking)return Promise.resolve(null);picking=true;
  return new Promise(resolve=>{
    const notice=document.createElement('div');notice.dataset.oxyyraPicker='composer';notice.setAttribute('role','status');
    Object.assign(notice.style,{position:'fixed',top:'16px',left:'50%',transform:'translateX(-50%)',zIndex:'2147483647',maxWidth:'calc(100vw - 32px)',padding:'13px 16px',borderRadius:'14px',background:'#181a16',color:'#f2f1e7',font:'13px/1.6 system-ui',boxShadow:'0 8px 40px #0007',display:'flex',gap:'16px',alignItems:'center'});
    const label=document.createElement('span');label.textContent='Click the empty reply field · Esc to cancel';
    const cancel=document.createElement('button');cancel.textContent='Cancel';Object.assign(cancel.style,{border:'0',borderRadius:'8px',padding:'7px 10px',background:'#34372c',color:'#eee',cursor:'pointer'});
    notice.append(label,cancel);document.documentElement.append(notice);
    const finish=(editor:HTMLElement|null)=>{clearTimeout(timer);notice.remove();document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);picking=false;resolve(editor);};
    const click=(event:MouseEvent)=>{
      if(notice.contains(event.target as Node))return;
      event.preventDefault();event.stopImmediatePropagation();
      const editor=replyEditor(event.target instanceof Element?event.target:null);
      if(!editor){label.textContent='Choose a visible text field · Esc to cancel';return;}
      if(plain(editor).trim()){label.textContent='That field has a draft. Choose an empty reply field.';return;}
      finish(editor);
    };
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();finish(null);}};
    const timer=setTimeout(()=>finish(null),20000);cancel.onclick=()=>finish(null);
    document.addEventListener('click',click,true);document.addEventListener('keydown',key,true);
  });
}
