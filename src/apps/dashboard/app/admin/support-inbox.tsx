"use client";
import { useCallback, useState } from "react";
import SupportThread, {type Ticket,type ThreadData} from "../help/support-thread";
import SettingsSelect from "../settings/settings-select";
import ChatPopup from "../help/chat-popup";
import {UnreadBadge,type SupportNotifications} from "../support-notifications";
export default function SupportInbox({rows,total,page,setPage,filter,setFilter,request,refresh,notifications,onRead}: {
  rows:Ticket[];total:number;page:number;setPage:(page:number)=>void;filter:string;setFilter:(filter:string)=>void;
  request:<T>(action:string,values?:Record<string,unknown>)=>Promise<T>;refresh:()=>Promise<void>;
  notifications:SupportNotifications;onRead:(ticket:string,message:string|null)=>Promise<void>;
}) {
  const [selected,setSelected]=useState<Ticket|null>(null);
  const load=useCallback(()=>request<ThreadData>("support_thread",{id:selected!.id}),[request,selected?.id]);
  const update=useCallback(async(action:string,body:string)=>{await request("support_update",{id:selected!.id,operation:action,body});},[request,selected?.id]);
  return <><div className="admin-toolbar"><p>Private customer requests, replies and resolution history.</p><SettingsSelect label="Support status" value={filter} onChange={v=>{setFilter(v);setPage(0);}}><option value="">All requests</option><option value="open">Open</option><option value="waiting_for_user">Waiting for customer</option><option value="closed">Closed</option></SettingsSelect><button onClick={()=>void refresh()}>Refresh inbox</button></div>
    <div className="admin-table-wrap"><table><thead><tr><th>Request</th><th>Customer</th><th>Status</th><th>Updated</th><th/></tr></thead><tbody>{rows.map(ticket=><tr key={ticket.id}><td><strong>{ticket.subject} <UnreadBadge count={notifications.tickets.find(item=>item.id===ticket.id)?.unread??0}/></strong><small>OX-{ticket.id.slice(0,8).toUpperCase()}</small></td><td>{ticket.email}</td><td><span className="admin-badge">{ticket.status.replaceAll("_"," ")}</span></td><td>{new Date(ticket.updated_at??ticket.created_at).toLocaleString()}</td><td><button onClick={()=>setSelected(ticket)}>Open chat</button></td></tr>)}</tbody></table>{!rows.length && <p className="admin-empty">No requests in this view.</p>}</div>
    <div className="admin-pagination"><small>{total} requests · Page {page+1}</small><div><button disabled={page===0} onClick={()=>setPage(page-1)}>Previous</button><button disabled={(page+1)*25>=total} onClick={()=>setPage(page+1)}>Next</button></div></div>
    {selected && <ChatPopup title="Customer support chat" onClose={()=>setSelected(null)}><SupportThread key={selected.id} initial={selected} load={load} update={update} admin onRead={onRead} onChanged={()=>void refresh()}/></ChatPopup>}
  </>;
}
