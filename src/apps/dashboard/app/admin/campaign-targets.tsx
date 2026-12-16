"use client";
import {campaignScreens} from "../../../../packages/shared/src/commerce";
export default function CampaignTargets({screens,onChange}:{screens:string[];onChange:(value:string[])=>void}){
 return <fieldset className="admin-campaign-targets"><legend>Show on these screens</legend><p>Authentication, account recovery and admin pages never show campaigns.</p><div className="admin-screen-options"><label><input type="checkbox" checked={screens.includes("*")} onChange={e=>onChange(e.target.checked?["*"]:["/"])}/>All eligible screens</label>{campaignScreens.map(([path,label])=><label key={path}><input type="checkbox" checked={screens.includes(path)} disabled={screens.includes("*")} onChange={e=>{const next=e.target.checked?[...screens,path]:screens.filter(p=>p!==path);onChange(next.length?next:["/"]);}}/>{label}</label>)}</div></fieldset>;
}
