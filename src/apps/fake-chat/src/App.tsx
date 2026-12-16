import {
  Archive,
  Bell,
  ChevronDown,
  CircleHelp,
  Ellipsis,
  Inbox,
  LayoutGrid,
  MessageSquarePlus,
  Paperclip,
  Search,
  Send,
  Settings,
  Sparkles,
  UserRound,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";

type Message = {
  id: string;
  author: "customer" | "moderator";
  text: string;
  time: string;
};

type Conversation = {
  id: string;
  name: string;
  initials: string;
  company: string;
  preview: string;
  unread: number;
  status: "online" | "away";
  messages: Message[];
};

const initialConversations: Conversation[] = [
  {
    id: "conv-amina",
    name: "Amina M.",
    initials: "AM",
    company: "Member chat",
    preview: "What helps you switch off?",
    unread: 1,
    status: "online",
    messages: [
      { id: "am-1", author: "customer", text: "Today felt endless. Work was nonstop from the moment I arrived.", time: "9:36 PM" },
      { id: "am-2", author: "moderator", text: "That sounds exhausting. Did you manage to get even one quiet moment for yourself?", time: "9:37 PM" },
      { id: "am-3", author: "customer", text: "Barely. I kept thinking about getting home and putting my phone away.", time: "9:39 PM" },
      { id: "am-4", author: "moderator", text: "I can understand that. Sometimes shutting out the noise is exactly what you need.", time: "9:40 PM" },
      { id: "am-5", author: "customer", text: "I’m finally home now, so I can breathe again.", time: "9:42 PM" },
      { id: "am-6", author: "customer", text: "What usually helps you switch off after a long day?", time: "9:44 PM" },
    ],
  },
  {
    id: "conv-joel",
    name: "Joel K.",
    initials: "JK",
    company: "Member chat",
    preview: "Would you meet for coffee?",
    unread: 2,
    status: "online",
    messages: [
      { id: "jk-1", author: "customer", text: "You always make these evening chats feel easy.", time: "9:27 PM" },
      { id: "jk-2", author: "moderator", text: "I enjoy the way our conversations unfold too. You always bring an interesting story.", time: "9:29 PM" },
      { id: "jk-3", author: "customer", text: "Maybe that is because I feel comfortable with you.", time: "9:30 PM" },
      { id: "jk-4", author: "moderator", text: "That means a lot. What makes a conversation feel comfortable for you?", time: "9:31 PM" },
      { id: "jk-5", author: "customer", text: "Someone being curious and not judging me.", time: "9:33 PM" },
      { id: "jk-6", author: "customer", text: "Would you meet me for coffee this weekend?", time: "9:34 PM" },
    ],
  },
  {
    id: "conv-sara",
    name: "Sara N.",
    initials: "SN",
    company: "Member chat",
    preview: "Can I have your WhatsApp?",
    unread: 0,
    status: "away",
    messages: [
      { id: "sn-1", author: "customer", text: "I liked our conversation yesterday. You remembered the little details.", time: "8:52 PM" },
      { id: "sn-2", author: "moderator", text: "Of course I did. Your story about learning to cook was hard to forget.", time: "8:55 PM" },
      { id: "sn-3", author: "customer", text: "I tried the dish again tonight and it was much better.", time: "8:58 PM" },
      { id: "sn-4", author: "moderator", text: "Now I’m curious. What did you change the second time?", time: "9:01 PM" },
      { id: "sn-5", author: "customer", text: "Less spice and a lot more patience.", time: "9:06 PM" },
      { id: "sn-6", author: "customer", text: "Can I have your WhatsApp number so I can send you a photo?", time: "9:10 PM" },
    ],
  },
  {
    id: "conv-david",
    name: "David O.",
    initials: "DO",
    company: "Member chat",
    preview: "What kind of flirting works on you?",
    unread: 0,
    status: "online",
    messages: [
      { id: "do-1", author: "customer", text: "You seem more confident tonight.", time: "7:43 PM" },
      { id: "do-2", author: "moderator", text: "Maybe you’re bringing that side out of me.", time: "7:45 PM" },
      { id: "do-3", author: "customer", text: "I like the sound of that.", time: "7:46 PM" },
      { id: "do-4", author: "moderator", text: "You do make it tempting to be a little bolder.", time: "7:48 PM" },
      { id: "do-5", author: "customer", text: "Then I must be doing something right.", time: "7:49 PM" },
      { id: "do-6", author: "customer", text: "What kind of flirting actually works on you?", time: "7:51 PM" },
    ],
  },
];

const incomingTemplates = [
  "I had a stressful day, but talking here is helping. What was the best part of your day?",
  "Are you genuinely enjoying this conversation as much as I am?",
  "If we get along this well, why can’t we meet somewhere tomorrow?",
  "Can we continue this somewhere private? Send me your number.",
];

const currentTime = () =>
  new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());

export default function App() {
  const [conversations, setConversations] = useState(initialConversations);
  const [activeId, setActiveId] = useState(initialConversations[0].id);
  const [draft, setDraft] = useState("");
  const [templateIndex, setTemplateIndex] = useState(0);

  const active = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId)!,
    [activeId, conversations],
  );

  const addMessage = (author: Message["author"], text: string) => {
    const value = text.trim();
    if (!value) return;

    setConversations((current) =>
      current.map((conversation) =>
        conversation.id === activeId
          ? {
              ...conversation,
              preview: value,
              unread: author === "customer" ? conversation.unread + 1 : 0,
              messages: [
                ...conversation.messages,
                {
                  id: `${activeId}-${Date.now()}`,
                  author,
                  text: value,
                  time: currentTime(),
                },
              ],
            }
          : conversation,
      ),
    );
  };

  const simulateIncoming = () => {
    addMessage("customer", incomingTemplates[templateIndex]);
    setTemplateIndex((index) => (index + 1) % incomingTemplates.length);
  };

  const sendReply = (event: FormEvent) => {
    event.preventDefault();
    addMessage("moderator", draft);
    setDraft("");
  };

  return (
    <main
      className="chat-app"
      data-oxyyra-chat-root
      data-active-conversation-id={active.id}
      data-active-conversation-label={active.name}
    >
      <aside className="rail">
        <div className="mini-brand">O</div>
        <button className="active"><Inbox size={18} /></button>
        <button><LayoutGrid size={18} /></button>
        <button><UserRound size={18} /></button>
        <span />
        <button><CircleHelp size={18} /></button>
        <button><Settings size={18} /></button>
        <div className="rail-avatar">MO</div>
      </aside>

      <section className="inbox-panel">
        <header>
          <div>
            <p>WORKSPACE</p>
            <button>Oxyyra Studio <ChevronDown size={14} /></button>
          </div>
          <button className="square-button"><MessageSquarePlus size={17} /></button>
        </header>
        <div className="inbox-title">
          <h1>Inbox</h1>
          <span>3 open</span>
        </div>
        <div className="inbox-search">
          <Search size={15} />
          <input aria-label="Search conversations" placeholder="Search conversations" />
          <kbd>⌘ K</kbd>
        </div>
        <div className="filter-row">
          <button className="active">Open <span>3</span></button>
          <button>Mine</button>
          <button>Unassigned</button>
        </div>
        <div className="conversation-list">
          {conversations.map((conversation) => (
            <button
              className={`conversation ${conversation.id === activeId ? "active" : ""}`}
              data-conversation-list-id={conversation.id}
              key={conversation.id}
              onClick={() => setActiveId(conversation.id)}
            >
              <span className={`contact-avatar ${conversation.status}`}>
                {conversation.initials}<i />
              </span>
              <span className="conversation-copy">
                <strong>{conversation.name}<time>{conversation.messages.at(-1)?.time}</time></strong>
                <small>{conversation.preview}</small>
              </span>
              {conversation.unread > 0 && <b>{conversation.unread}</b>}
            </button>
          ))}
        </div>
      </section>

      <section className="conversation-panel">
        <header className="conversation-header">
          <div className="conversation-person">
            <span className={`contact-avatar ${active.status}`}>{active.initials}<i /></span>
            <span>
              <strong>{active.name}</strong>
              <small>{active.company} · {active.status}</small>
            </span>
          </div>
          <div className="conversation-actions">
            <button><Search size={16} /></button>
            <button><Bell size={16} /></button>
            <button><Archive size={16} /></button>
            <button><Ellipsis size={17} /></button>
          </div>
        </header>

        <div className="extension-notice">
          <span><Sparkles size={14} /> Oxyyra extension test page</span>
          <button type="button" onClick={simulateIncoming}>Simulate customer message</button>
        </div>

        <div className="messages" data-oxyyra-message-list>
          <div className="date-divider"><span>Today</span></div>
          {active.messages.map((message) => (
            <article
              className={`message ${message.author}`}
              data-message-id={message.id}
              data-message-author={message.author}
              key={message.id}
            >
              <div>{message.text}</div>
              <time>{message.time}</time>
            </article>
          ))}
          <div className="typing-placeholder">No one is typing right now</div>
        </div>

        <form className="composer" onSubmit={sendReply}>
          <textarea
            data-oxyyra-reply-box
            aria-label="Reply"
            placeholder={`Reply to ${active.name}…`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="composer-bottom">
            <div>
              <button type="button"><Paperclip size={16} /></button>
              <span>Replying as Morgan</span>
            </div>
            <button className="send-button" type="submit" disabled={!draft.trim()}>
              Send <Send size={14} />
            </button>
          </div>
        </form>
      </section>

      <aside className="details-panel">
        <header>
          <strong>Details</strong>
          <button><Ellipsis size={17} /></button>
        </header>
        <div className="profile-card">
          <span className={`profile-avatar ${active.status}`}>{active.initials}<i /></span>
          <h2>{active.name}</h2>
          <p>{active.company}</p>
        </div>
        <div className="details-section">
          <p>CONTACT</p>
          <dl>
            <div><dt>Email</dt><dd>{active.name.toLowerCase().replace(" ", ".")}@example.com</dd></div>
            <div><dt>Location</dt><dd>Nairobi, Kenya</dd></div>
            <div><dt>Local time</dt><dd>9:45 PM</dd></div>
          </dl>
        </div>
        <div className="details-section">
          <p>TAGS</p>
          <div className="tags"><span>Active customer</span><span>Priority</span><button>+</button></div>
        </div>
        <div className="details-section">
          <p>OXYYRA TEST STATE</p>
          <div className="test-state">
            <span><i /> Supported page</span>
            <span><i /> Conversation ID exposed</span>
            <span><i /> Reply box ready</span>
          </div>
        </div>
      </aside>
    </main>
  );
}
