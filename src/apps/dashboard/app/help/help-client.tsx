"use client";

import { BookOpen, Bot, Check, ChevronDown, Clock3, CreditCard, Gauge, LayoutDashboard, LifeBuoy, LockKeyhole, MessageSquareText, MonitorSmartphone, Search, Send, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import Link from "next/link";
import {useRouter,useSearchParams} from "next/navigation";
import {
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createClient } from "../../lib/supabase/client";
import MobileDashboardMenu from "../mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "../sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "../sidebar-recent-chats";
import SupportThread, {type ThreadData} from "./support-thread";
import SupportRequestForm from "./support-request-form";
import ChatPopup from "./chat-popup";
import {UnreadBadge,useSupportNotifications} from "../support-notifications";

type SupportCategory =
  | "extension"
  | "ai_workspace"
  | "billing"
  | "team"
  | "account"
  | "privacy"
  | "other";

type SupportTicket = {
  id: string;
  category: SupportCategory;
  subject: string;
  description:string;
  status: string;
  created_at: string;
};

type Guide = {
  id: string;
  category: string;
  question: string;
  answer: string;
  tags: string;
};

export type HelpUser = {
  userId: string;
  organizationId: string;
  displayName: string;
  email: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
  roleLabel: string;
  adminAccess?: boolean;
};

const guides: Guide[] = [
  {
    id: "extension-not-detecting",
    category: "Extension",
    question: "The extension is not detecting my open conversation",
    answer:
      "Open a supported chat website, select the conversation itself, then refresh the website and reopen the Oxyyra side panel. In Chrome’s extension details, make sure Site access is allowed for that website. Oxyyra needs a visible conversation containing at least one received text message.",
    tags: "whatsapp connect conversation missing site access incoming message",
  },
  {
    id: "incoming-zero",
    category: "Extension",
    question: "Oxyyra says incoming messages are zero",
    answer:
      "Keep the conversation pane on your chat moderation platform open and wait until its messages are visible. Refresh the chat page and reopen Oxyyra if the layout changed. You can also choose Manual and draw around the message and recent context.",
    tags: "whatsapp incoming zero messages conversation pane",
  },
  {
    id: "generation-failed",
    category: "AI replies",
    question: "AI replies are not generating",
    answer:
      "First confirm that you are signed in. Open Billing and check whether the workspace still has AI actions available. Then refresh the dashboard or extension and try once more. If it still fails, create a support request below and include the website, approximate time, and the message shown by Oxyyra.",
    tags: "ai generation failed error oxyyra quota actions",
  },
  {
    id: "insert-reply",
    category: "Extension",
    question: "How does inserting a reply work?",
    answer:
      "Choose one of the three suggestions and insert it into the active chat composer. Oxyyra does not press Send—the moderator can edit and review every response before sending it. If you change conversations first, Oxyyra blocks the insertion to avoid placing a reply in the wrong chat.",
    tags: "insert send suggestion edit composer safety",
  },
  {
    id: "workspace-history",
    category: "AI workspace",
    question: "Where are my previous AI Workspace conversations?",
    answer:
      "Open the History panel on the right of AI Workspace to search and continue a conversation. You can also rename, archive or delete saved chats there. Refreshing the page starts a new conversation without deleting your history.",
    tags: "workspace conversation history previous archive rename delete",
  },
  {
    id: "reply-history",
    category: "AI workspace",
    question: "What is stored in Reply history?",
    answer:
      "Reply history combines AI Workspace answers and chat moderation suggestions. Each person or conversation appears once; select it to open the complete chronological prompt-and-reply log.",
    tags: "reply history moderation log workspace conversation",
  },
  {
    id: "ai-actions",
    category: "Billing",
    question: "What counts as one AI action?",
    answer:
      "One moderation request that produces three suggestions counts as one action. One answer inside AI Workspace also counts as one action. Editing, copying, or inserting an already-generated reply does not create another action.",
    tags: "billing actions usage limit three suggestions answer",
  },
  {
    id: "device-limit",
    category: "Account",
    question: "Why am I seeing a device-limit message?",
    answer:
      "Each plan limits the number of registered browsers per user. Open Billing and remove a browser you no longer use, then try again. IP address changes, mobile networks, office Wi-Fi, and VPNs do not automatically lock the account.",
    tags: "device limit browser ip vpn account sharing",
  },
  {
    id: "team-invite",
    category: "Teams",
    question: "How do I invite another moderator?",
    answer:
      "Team invitations are available on the Team plan. An owner or admin creates a private link from Team members and sends it to the invited email address. The recipient signs in with that exact email and accepts the link within seven days.",
    tags: "team invite seat member email link role",
  },
  {
    id: "privacy",
    category: "Privacy",
    question: "Does Oxyyra automatically send or read every message?",
    answer:
      "Oxyyra never automatically sends a message. The extension works with the active supported conversation to prepare suggestions and keeps the moderator in control. The current conversation context is sent only when a reply generation is requested.",
    tags: "privacy messages automatic send read conversation data",
  },
  {
    id: "supported-platforms",
    category: "Platforms",
    question: "Which chat platforms are supported?",
    answer:
      "Oxyyra is built for human moderators on chat moderation platforms. ChatTool has a built-in reader. On other websites, you can choose Manual and draw around visible messages; compatibility varies by site. WhatsApp Web also has a built-in reader, but Oxyyra is not a WhatsApp-only assistant. No support is guaranteed for every platform or layout.",
    tags: "supported chat moderation platforms chattool manual drawing whatsapp",
  },
  {
    id: "password",
    category: "Account",
    question: "I forgot my password",
    answer:
      "Use Forgot password on the sign-in page and follow the secure reset link sent to your account email. Oxyyra support should never ask you to send your password or authentication tokens.",
    tags: "forgot reset password email login account security",
  },
];

const quickHelp = [
  {
    icon: MonitorSmartphone,
    title: "Chat not detected",
    description: "Reconnect the extension to an open conversation.",
    guideId: "extension-not-detecting",
  },
  {
    icon: Bot,
    title: "Replies not generating",
    description: "Check login, usage, and generation errors.",
    guideId: "generation-failed",
  },
  {
    icon: CreditCard,
    title: "Billing or account",
    description: "Understand actions, limits, and devices.",
    guideId: "ai-actions",
  },
];

function categoryLabel(category: string) {
  return category
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function HelpClient({ data }: { data: HelpUser }) {
  const router=useRouter(),incomingTicket=useSearchParams().get("ticket");
  const supabase = useMemo(() => createClient(), []);
  const [query, setQuery] = useState("");
  const [openGuide, setOpenGuide] = useState("");
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketsReady, setTicketsReady] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [selected,setSelected]=useState<SupportTicket|null>(null);
  const [inboxOpen,setInboxOpen]=useState(false);
  const [composing,setComposing]=useState(false);
  const [subject,setSubject]=useState(""),[description,setDescription]=useState("");
  const submitLock=useRef(false);
  const {notifications,markRead}=useSupportNotifications();
  const [ticketPage,setTicketPage]=useState(0);
  const [category,setCategory]=useState("extension"),[platform,setPlatform]=useState("whatsapp-web");
  const loadThread=useCallback(async()=>{
    const [ticket,messages]=await Promise.all([supabase.from("support_tickets").select("id,category,subject,description,status,created_at").eq("id",selected!.id).eq("created_by",data.userId).single(),supabase.from("support_messages").select("id,sequence,author_role,kind,body,created_at").eq("ticket_id",selected!.id).order("sequence").limit(1000)]);
    if(ticket.error||messages.error)throw new Error("Could not load this conversation. Try again shortly.");
    return {ticket:ticket.data,messages:messages.data} as ThreadData;
  },[selected?.id,supabase,data.userId]);
  const updateThread=useCallback(async(action:string,body:string)=>{const {error}=await supabase.rpc("support_customer_update",{p_ticket:selected!.id,p_action:action,p_body:body});if(error)throw new Error(error.message);},[selected?.id,supabase]);
  useEffect(()=>{
    const id=incomingTicket;if(!id||!/^[a-f0-9-]{36}$/i.test(id))return;
    let canceled=false;void supabase.from("support_tickets").select("id,category,subject,description,status,created_at").eq("id",id).eq("created_by",data.userId).single().then(({data:row})=>{if(!canceled&&row){setInboxOpen(false);setSelected(row as SupportTicket);}});
    return()=>{canceled=true;};
  },[supabase,data.userId,incomingTicket]);
  function closeChat(){setSelected(null);if(incomingTicket)router.replace("/help",{scroll:false});}

  useEffect(() => {
    async function loadTickets() {
      const { data: rows, error } = await supabase
        .from("support_tickets")
        .select("id,category,subject,description,status,created_at")
        .eq("created_by", data.userId)
        .order("created_at", { ascending: false })
        .range(ticketPage*25,ticketPage*25+24);
      if (error) {
        setTicketsReady(false);
        return;
      }
      setTickets((rows ?? []) as SupportTicket[]);
      setTicketsReady(true);
    }
    void loadTickets();
    const timer=window.setInterval(()=>{if(!document.hidden)void loadTickets();},10000);
    return()=>window.clearInterval(timer);
  }, [data.userId, supabase,ticketPage]);

  const matchingGuides = guides.filter((guide) => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return true;
    return [
      guide.category,
      guide.question,
      guide.answer,
      guide.tags,
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(search);
  });

  function showGuide(guideId: string) {
    const guide = guides.find((item) => item.id === guideId);
    if (!guide) return;
    setQuery(guide.question);
    setOpenGuide(guideId);
    window.setTimeout(
      () =>
        document
          .getElementById("support-guides")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      20,
    );
  }

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current || !ticketsReady || !data.organizationId) return;
    submitLock.current=true;
    const formElement = event.currentTarget;
    setSubmitting(true);
    setNotice("");
    const form = new FormData(formElement);
    const summary = String(form.get("subject") ?? "").trim();
    const details = String(form.get("description") ?? "").trim();
    try {
    if(summary.length<3||details.length<10)throw new Error("Invalid request");
    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .insert({
        organization_id: data.organizationId,
        created_by: data.userId,
        category,
        subject:summary,
        description:details,
        platform: platform || null,
        browser:
          typeof navigator === "undefined"
            ? null
            : navigator.userAgent.slice(0, 500),
        status: "open",
        needs_human: true,
      })
      .select("id,category,subject,description,status,created_at")
      .single();

    if (error || !ticket) {
      throw new Error("Request unavailable");
    }
    setTickets((current) => [ticket as SupportTicket, ...current].slice(0, 25));
    setInboxOpen(false);setComposing(false);
    setSelected(ticket as SupportTicket);setTicketPage(0);
    setNotice("Support request created. Its reference is shown below.");
    setSubject("");setDescription("");
    } catch {
      setNotice("We couldn’t confirm your request was created. Check Your requests before retrying. Your draft is still here. You can also email support@oxyyra.com.");
    } finally {
      submitLock.current=false;setSubmitting(false);
    }
  }

  const requestFormProps={category,platform,subject,description,onCategory:setCategory,onPlatform:setPlatform,onSubject:setSubject,onDescription:setDescription,onSubmit:createTicket,submitting,available:ticketsReady&&Boolean(data.organizationId),notice};

  return (
    <main className="app-shell support-shell">
      <MobileDashboardMenu />
      <aside className="sidebar">
        <div className="brand">
          <img src="/oxyyra-mark.svg" alt="" />
          <strong>Oxyyra</strong>
          <span className="product-pill">Chat</span>
        </div>

        <SidebarIdentityMenu workspace initials={data.organizationInitials} name={data.organizationName} detail="Primary workspace" />

        

        <SearchButton />
        <nav>
          <div className="nav-group">
            <p>Workspace</p>
            <Link className="nav-item" href="/">
              <LayoutDashboard size={17} />
              <span>Overview</span>
            </Link>
            <Link className="nav-item" href="/workspace">
              <Sparkles size={17} />
              <span>AI workspace</span>
            </Link>
            <Link className="nav-item" href="/history">
              <MessageSquareText size={17} />
              <span>Reply history</span>
            </Link>
          </div>
          <SidebarRecentChats />
        </nav>

        <div className="sidebar-bottom">
          <SidebarSupportLink />
          <SidebarIdentityMenu initials={data.initials} name={data.displayName} detail={data.roleLabel} adminAccess={data.adminAccess} />
        </div>
      </aside>

      <section className="main-panel support-main">
        <header className="topbar">
          <div className="breadcrumb">
            <LifeBuoy size={15} />
            <span>/</span>
            <strong>Help & support</strong>
          </div>
          <span className="support-online">
            <i /> Support center online
          </span>
        </header>

        <div className="support-content">
          <section className="support-hero">
            <p className="eyebrow">OXYYRA SUPPORT</p>
            <h1>What can we help you solve?</h1>
            <p>
              Search the guides or choose a common problem. If the steps do not
              solve it, create a support request below.
            </p>
            <label>
              <Search size={18} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search extension, AI replies, billing, teams, or account"
              />
              {query && (
                <button onClick={() => setQuery("")}>Clear</button>
              )}
            </label>
          </section>

          <section className="support-quick-grid">
            {quickHelp.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.title} onClick={() => showGuide(item.guideId)}>
                  <span>
                    <Icon size={19} />
                  </span>
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                  <b>View steps</b>
                </button>
              );
            })}
          </section>

          <div className="support-layout">
            <section className="support-guides" id="support-guides">
              <header>
                <div>
                  <p className="eyebrow">SELF-SERVICE GUIDES</p>
                  <h2>Answers and troubleshooting</h2>
                </div>
                <span>{matchingGuides.length} guides</span>
              </header>

              {matchingGuides.length === 0 ? (
                <div className="support-no-results">
                  <BookOpen size={21} />
                  <strong>No guide matched that search</strong>
                  <span>Create a support request and include the exact error.</span>
                </div>
              ) : (
                matchingGuides.map((guide) => {
                  const isOpen = openGuide === guide.id;
                  return (
                    <article className={isOpen ? "open" : ""} key={guide.id}>
                      <button
                        onClick={() => setOpenGuide(isOpen ? "" : guide.id)}
                      >
                        <span>
                          <small>{guide.category}</small>
                          <strong>{guide.question}</strong>
                        </span>
                        <ChevronDown size={16} />
                      </button>
                      {isOpen && <p>{guide.answer}</p>}
                    </article>
                  );
                })
              )}
            </section>

            <aside className="support-status-panel">
              <p className="eyebrow">CURRENT ACCESS</p>
              <h2>Workspace checks</h2>
              <div>
                <span>
                  <Gauge size={15} />
                  <b>Dashboard</b>
                  <small>Connected</small>
                </span>
                <span>
                  <LockKeyhole size={15} />
                  <b>Account</b>
                  <small>Signed in</small>
                </span>
                <span>
                  <MonitorSmartphone size={15} />
                  <b>Chat moderation</b>
                  <small>Site-dependent</small>
                </span>
                <span>
                  <ShieldCheck size={15} />
                  <b>Support requests</b>
                  <small>{ticketsReady ? "Ready" : "Plugin needed"}</small>
                </span>
              </div>
              <p>
                Oxyyra never automatically sends messages. You review every
                suggested response before it leaves the chat composer.
              </p>
            </aside>
          </div>

          <section className="support-contact-section">
            <div className="support-contact-copy">
              <span>
                <Wrench size={20} />
              </span>
              <p className="eyebrow">STILL NEED HELP?</p>
              <h2>Create a support request</h2>
              <p>
                Include the exact message you saw and what you were doing just
                before it appeared. Never include your password or API keys.
              </p>
              <div>
                <Bot size={16} />
                <span>
                  <strong>AI troubleshooting is coming later</strong>
                  <small>
                    It will suggest safe steps first and escalate unresolved
                    cases to human support.
                  </small>
                </span>
              </div>
            </div>

            <SupportRequestForm {...requestFormProps}/>
          </section>

          {inboxOpen && <ChatPopup title={composing?"New support request":"Your support messages"} onClose={()=>setInboxOpen(false)}>
          <div className="support-request-toolbar">
            <button type="button" aria-pressed={composing} onClick={()=>{setComposing(true);setNotice("");}}>New request</button>
            <button type="button" aria-pressed={!composing} onClick={()=>setComposing(false)}>Your requests</button>
          </div>
          {composing ? <section className="support-request-composer"><p>Tell us what’s happening. Our support team will reply here, and we’ll notify you by email.</p><SupportRequestForm {...requestFormProps}/></section> : <><section className="support-ticket-history">
            <header>
              <div>
                <p className="eyebrow">YOUR REQUESTS</p>
                <h2>Recent support activity</h2>
              </div>
              <small>{data.email}</small>
            </header>
            {tickets.length === 0 ? (
              <div className="support-ticket-empty">
                <MessageSquareText size={19} />
                <span>No support requests from this account yet.</span>
              </div>
            ) : (
              tickets.map((ticket) => (
                <button key={ticket.id} type="button" className="support-ticket-row" aria-label={`Open support conversation: ${ticket.subject}`} onClick={()=>{setInboxOpen(false);setSelected(ticket);}}>
                  <span className="support-ticket-icon">
                    <Clock3 size={15} />
                  </span>
                  <span className="support-ticket-summary">
                    <strong>{ticket.subject}</strong>
                    <small>
                      {categoryLabel(ticket.category)} · OX-
                      {ticket.id.slice(0, 8).toUpperCase()}
                    </small>
                  </span>
                  <b className={`support-ticket-status ${ticket.status}`}>
                    {ticket.status.replaceAll("_", " ")}
                  </b>
                  <time>{new Date(ticket.created_at).toLocaleDateString()}</time>
                  <UnreadBadge count={notifications.tickets.find(item=>item.id===ticket.id)?.unread??0}/>
                </button>
              ))
            )}
          </section>
          <div className="support-thread-actions"><button disabled={ticketPage===0} onClick={()=>setTicketPage(p=>p-1)}>Previous requests</button><span>Page {ticketPage+1}</span><button disabled={tickets.length<25} onClick={()=>setTicketPage(p=>p+1)}>Next requests</button></div>
          </>}
          </ChatPopup>}
          {selected && <ChatPopup title="Support chat" onClose={closeChat}><SupportThread key={selected.id} initial={selected} load={loadThread} update={updateThread} onRead={markRead}/></ChatPopup>}

          <footer className="support-footer-note">
            <Check size={14} />
            <span>
              For security, support will never ask for your password, Supabase
              secret, xAI key, or full payment details.
            </span>
          </footer>
        </div>
      </section>
      <button type="button" className="support-chat-launcher" aria-label="Open support messages" onClick={()=>{setSelected(null);setComposing(tickets.length===0);setInboxOpen(true);setNotice("");}}><MessageSquareText size={23}/><span>Support chat</span><UnreadBadge count={notifications.total}/></button>
    </main>
  );
}
