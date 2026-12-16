"use client";
import {useEffect,useRef,type ReactNode} from "react";
import {X} from "lucide-react";
export default function ChatPopup({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const before=document.activeElement as HTMLElement|null;dialog.current?.showModal();return()=>{dialog.current?.close();before?.focus({preventScroll:true});};},[]);
 return <dialog ref={dialog} className="support-chat-popup" aria-label={title} onCancel={onClose} onClick={event=>{if(event.target===event.currentTarget){const rect=event.currentTarget.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)onClose();}}}>
  <header className="support-popup-heading"><div><small>OXYYRA SUPPORT</small><h2>{title}</h2></div><button type="button" aria-label="Close support chat" onClick={onClose}><X size={18}/></button></header>
  {children}
 </dialog>;
}
