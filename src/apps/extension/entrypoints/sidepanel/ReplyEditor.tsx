import {useLayoutEffect,useRef} from 'react';

export default function ReplyEditor({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){
  const field=useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(()=>{
    const resize=()=>{if(field.current){field.current.style.height='auto';field.current.style.height=`${Math.min(320,Math.max(42,field.current.scrollHeight))}px`;}};
    resize();window.addEventListener('resize',resize);
    return()=>window.removeEventListener('resize',resize);
  },[value]);
  return <textarea ref={field} className="reply-editor" aria-label={label} value={value} onChange={event=>onChange(event.target.value)}/>;
}
