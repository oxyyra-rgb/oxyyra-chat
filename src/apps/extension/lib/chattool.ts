import type { DetectedConversation } from "@oxyyra/shared";
import {typeReply} from './type-reply';

// ChatTool's Material timeline: face = customer; extension = moderator.
// Never infer authors from profile forms or screen position (mobile stacks both sides).
const clean = (text: string | null | undefined) => text?.replace(/\s+/g, " ").trim() ?? "";
const visible = (node: HTMLElement) => node.getClientRects().length > 0
  && getComputedStyle(node).visibility !== "hidden" && getComputedStyle(node).display !== "none";
const timelineRoot = () => {
  const roots = [...document.querySelectorAll<HTMLElement>(".timeline, #timeline")].filter(visible);
  return roots.length === 1 ? roots[0] : null;
};

function sessionId(root: HTMLElement): string | null {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  let length = 0;
  let count = 0;
  let node: Node | null;
  while ((node = walker.nextNode()) && count++ < 6000 && length < 80000) {
    const parent = node.parentElement;
    if (!parent || root.contains(parent) || parent.closest("script, style, textarea, input, select, [contenteditable]")) continue;
    if (!visible(parent)) continue;
    const text = clean(node.textContent);
    parts.push(text);
    length += text.length;
  }
  const ids = new Set([...parts.join(" ").matchAll(/\b(?:DEFAULT\s*)?(?:Session|Sessão|Sitzung)\s*:\s*#?\s*(\d{5,30})\b/gi)].map(match => match[1]));
  return ids.size === 1 ? [...ids][0] ?? null : null;
}

function timelineMessages(root: HTMLElement) {
  const rows = [...root.querySelectorAll<HTMLElement>(":scope > li, :scope > .timeline-item")].filter(visible);
  const seen = new Set<string>();
  const messages: DetectedConversation["recentMessages"] = [];
  for (const row of rows.slice(0, 250)) {
    const panel = row.querySelector<HTMLElement>(".timeline-panel");
    const body = panel?.querySelector<HTMLElement>(".timeline-body");
    if (!panel || !body || !visible(body)) continue;
    const badge = clean(row.querySelector(".timeline-badge .material-icons, .timeline-badge .material-icons-outlined")?.textContent);
    // Unknown or contradictory author signals are not safe context.
    const author = badge === "face" ? "customer" : badge === "extension" ? "moderator" : null;
    if (!author) continue;
    const heading = clean(panel.querySelector(".timeline-heading")?.textContent);
    const id = heading.match(/#(\d{6,30})\b/)?.[1];
    if (!id || seen.has(id)) continue;
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const parts: string[] = [];
    let child: Node | null;
    let count = 0;
    let length = 0;
    while ((child = walker.nextNode()) && count++ < 1000 && length < 4000) {
      const parent = child.parentElement;
      if (!parent || !visible(parent) || parent.closest("script, style, video, audio, button, input, textarea, select, .material-icons, .timeline-heading, .badge, time, .sr-only, [hidden], [aria-hidden=true]")) continue;
      const part = clean(child.textContent);
      parts.push(part);
      length += part.length;
    }
    const text = clean(parts.join(" "));
    if (!text || /^\(?\s*(?:Leere Nachricht|Empty message|Mensagem vazia)\s*\)?$/i.test(text)) continue;
    seen.add(id);
    messages.push({ id, author, text: text.slice(0, 4000) });
  }
  // The supplied page has newest first, including equal timestamps. Numeric message IDs
  // establish chronology without locale-dependent dates or unsafe Number precision.
  messages.sort((a, b) => a.id.length - b.id.length || a.id.localeCompare(b.id));
  return messages.slice(-8).map(message => ({ ...message, id: `chattool-message-${message.id}` }));
}

export function getChatToolConversation(): DetectedConversation | null {
  if (location.origin !== "https://agents.moderationinterface.com" || !location.pathname.startsWith("/chat/")) return null;
  const root = timelineRoot();
  if (!root) return null;
  const session = sessionId(root);
  if (!session) return null;
  const recentMessages = timelineMessages(root);
  const latest = [...recentMessages].reverse().find(message => message.author === "customer");
  if (!latest) return null;
  return { platform: "chattool", conversationId: `chattool-session-${session}`,
    conversationLabel: `ChatTool session #${session}`, messageId: latest.id,
    latestCustomerMessage: latest.text, recentMessages, detectedAt: Date.now() };
}

export function getChatToolDiagnostics() {
  const root = timelineRoot();
  const messages = root ? timelineMessages(root) : [];
  return { platform: "chattool" as const, rootFound: Boolean(root),
    sessionFound: Boolean(root && sessionId(root)), composerFound: Boolean(replyComposer()),
    messageNodes: messages.length, incomingNodes: messages.filter(message => message.author === "customer").length,
    outgoingNodes: messages.filter(message => message.author === "moderator").length };
}

// On-demand diagnostics only. Fixed vocabulary + numbers/booleans; never export
// raw classes, attributes, tag names, IDs, form values, HTML, or message text.
export function getChatToolStructure() {
  const root = timelineRoot();
  if (!root) return null;
  const safeTags = new Set("ul ol li div span p i section article header footer time h1 h2 h3 h4 h5 h6 strong b small a img button timeline timeline-event timeline-badge timeline-panel timeline-heading timeline-body timeline-content".split(" "));
  const safeClasses = ["timeline", "timeline-item", "timeline-panel", "timeline-heading", "timeline-body", "timeline-badge", "timeline-inverted", "material-icons", "material-icons-outlined", "material-symbols-outlined", "badge", "label", "card", "card-body", "content", "message", "message-body", "text-muted", "pull-right", "pull-left", "media", "media-body"];
  const entries: Array<{ path: string; tag: string; knownClasses: string[]; visible: boolean;
    children: number; directNumber: boolean; descendantNumber: boolean; icon: "face" | "extension" | "other" | null }> = [];
  let truncated = false;
  const walk = (node: HTMLElement, path: string, depth: number) => {
    if (entries.length >= 200 || depth > 7) { truncated = true; return; }
    const allowed = visible(node) && !node.closest("script, style, textarea, input, select, [contenteditable], [hidden], [aria-hidden=true]");
    const ownText = allowed ? [...node.childNodes].filter(child => child.nodeType === Node.TEXT_NODE).map(child => child.textContent ?? "").join(" ") : "";
    const text = allowed ? clean(node.textContent).slice(0, 12000) : "";
    const isIcon = node.matches("i, .material-icons, .material-icons-outlined, .material-symbols-outlined");
    const icon = allowed && isIcon ? (text === "face" ? "face" : text === "extension" ? "extension" : "other") : null;
    entries.push({ path, tag: safeTags.has(node.localName) ? node.localName : "*",
      knownClasses: safeClasses.filter(name => node.classList.contains(name)), visible: visible(node),
      children: node.childElementCount, directNumber: /#\s*\d{6,30}\b/.test(ownText),
      descendantNumber: /#\s*\d{6,30}\b/.test(text), icon });
    if (node.matches("script, style, textarea, input, select, [contenteditable]")) return;
    for (let i = 0; i < node.children.length; i++) {
      if (entries.length >= 200) { truncated = true; break; }
      walk(node.children[i] as HTMLElement, `${path}.${i}`, depth + 1);
    }
  };
  walk(root, "0", 0);
  const rows = [...root.querySelectorAll<HTMLElement>(":scope > li, :scope > .timeline-item")].filter(visible);
  return { version: 1, expectedSelectorCounts: {
    rows: rows.length, panels: root.querySelectorAll(".timeline-panel").length,
    headings: root.querySelectorAll(".timeline-heading").length,
    bodies: root.querySelectorAll(".timeline-body").length,
    badgeIcons: root.querySelectorAll(".timeline-badge .material-icons, .timeline-badge .material-icons-outlined").length,
    knownAuthors: entries.filter(entry => entry.icon === "face" || entry.icon === "extension").length,
  }, entries, truncated };
}

function replyComposer() {
  const candidates = [...document.querySelectorAll<HTMLTextAreaElement>("textarea")]
    .filter(node => visible(node) && !node.disabled && !node.readOnly && !node.closest(".timeline"));
  const named = candidates.filter(node => /^(?:message|reply|chat[_-]?message|message[_-]?text|chat[_-]?text)$/i.test(node.id)
    || /^(?:message|reply|chat[_-]?message|message[_-]?text|chat[_-]?text)$/i.test(node.name));
  if (named.length === 1) return named[0];
  if (named.length > 1) return null;
  // A single textarea in the same card as the explicit Send message control.
  const buttons = [...document.querySelectorAll<HTMLElement>("button, input[type=submit], a.btn")]
    .filter(node => visible(node) && /^(?:send message|enviar mensagem)$/i.test(clean(node instanceof HTMLInputElement ? node.value : node.textContent)));
  const matches = candidates.filter(node => buttons.some(button => {
    const card = button.closest(".card, .panel");
    return card?.contains(node) && candidates.filter(candidate => card.contains(candidate)).length === 1;
  }));
  return matches.length === 1 ? matches[0] : null;
}

export async function insertChatToolReply(conversationId: string, text: string,wpm=0) {
  const current = getChatToolConversation();
  if (!current || current.conversationId !== conversationId) return { ok: false, reason: "conversation_changed" as const };
  const composer = replyComposer();
  if (!composer) return { ok: false, reason: "composer_missing" as const };
  return typeReply(composer,text,()=>{const next=getChatToolConversation();return next?.conversationId===conversationId&&next.messageId===current.messageId;},wpm);
}
