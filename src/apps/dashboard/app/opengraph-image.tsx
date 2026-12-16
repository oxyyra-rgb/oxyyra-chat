import {ImageResponse} from "next/og";

export const alt="Oxyyra Chat — Think less. Reply better.";
export const size={width:1200,height:630};
export const contentType="image/png";

export default function OpenGraphImage(){
  return new ImageResponse(
    <div style={{display:"flex",flexDirection:"column",justifyContent:"space-between",width:"100%",height:"100%",padding:"64px 76px",color:"#f4f4ed",background:"linear-gradient(135deg, #080908 35%, #11291b 100%)"}}>
      <div style={{display:"flex",alignItems:"center",gap:18,fontSize:38,fontWeight:700}}><svg width="60" height="60" viewBox="0 0 128 128"><rect width="128" height="128" rx="30" fill="#080706"/><path fill="#F7F2EC" d="M63.5 22C38.7 22 20 38.8 20 61.5S38.7 101 63.5 101c6.3 0 12.2-1.1 17.7-3.3L103 107l-6.4-21.4c6.5-6.7 10.4-15 10.4-24.1C107 38.8 88.3 22 63.5 22Zm0 22c12.2 0 21.5 7.5 21.5 17.5S75.7 79 63.5 79 42 71.5 42 61.5 51.3 44 63.5 44Z"/><circle cx="98" cy="29" r="10" fill="#35D07F"/></svg>Oxyyra Chat</div>
      <div style={{display:"flex",flexDirection:"column",gap:18}}><div style={{fontSize:82,fontWeight:700,letterSpacing:-3}}>Think less. Reply better.</div><div style={{fontSize:29,color:"#b9c7bd"}}>Your AI reply assistant. Your voice. Your final say.</div></div>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:23,color:"#91a698"}}><span>Workspace · Browser extension · Windows Mini</span><span>chat.oxyyra.com</span></div>
    </div>,size,
  );
}
