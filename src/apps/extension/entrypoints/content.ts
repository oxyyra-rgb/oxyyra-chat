import type {
  DetectedConversation,
  ExtensionMessage,
} from "@oxyyra/shared";
import { getChatToolConversation, getChatToolDiagnostics, getChatToolStructure, insertChatToolReply } from "../lib/chattool";
import { collectPageStructure, type PageInspection } from "../lib/page-inspection";
import { conversationSignature } from "../lib/conversation-context";
import { createFlexibleReader, type FlexibleOptions } from "../lib/flexible-chat";
import {typeReply,type InsertResult} from '../lib/type-reply';
import {readTypingSpeed} from '../lib/typing-speed';

const DETECTION_DELAY_MS = 1_200;

type AdapterDiagnostics = {
  platform: "fake-chat" | "whatsapp-web" | "chattool" | "flexible-chat";
  enabled?: boolean;
  fallbackAvailable?: boolean;
  rootFound: boolean;
  messageNodes: number;
  incomingNodes: number;
  outgoingNodes: number;
};

type ConversationAdapter = {
  getConversation: () => DetectedConversation | null;
  getDiagnostics: () => AdapterDiagnostics;
  insertReply: (
    conversationId: string,
    text: string,
    wpm?:number,
  ) => InsertResult | Promise<InsertResult>;
};

type ReaderResponse = InsertResult | { page: PageInspection } | {
  ok: true; conversation: DetectedConversation | null; diagnostics: AdapterDiagnostics;
};

const stableHash = (value: string) => {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(36);
};

const cleanText = (value: string | null | undefined) =>
  value?.trim().replace(/\s+/g, " ") ?? "";

const createFakeChatAdapter = (): ConversationAdapter => ({
  getDiagnostics() {
    const root = document.querySelector<HTMLElement>(
      "[data-oxyyra-chat-root]",
    );
    return {
      platform: "fake-chat",
      rootFound: Boolean(root),
      messageNodes:
        root?.querySelectorAll("[data-message-id][data-message-author]")
          .length ?? 0,
      incomingNodes:
        root?.querySelectorAll('[data-message-author="customer"]').length ??
        0,
      outgoingNodes:
        root?.querySelectorAll('[data-message-author="moderator"]').length ??
        0,
    };
  },
  getConversation() {
    const root = document.querySelector<HTMLElement>(
      "[data-oxyyra-chat-root]",
    );
    if (!root) return null;

    const conversationId = root.dataset.activeConversationId;
    const conversationLabel =
      root.dataset.activeConversationLabel || "Active conversation";
    if (!conversationId) return null;

    const messageNodes = Array.from(
      root.querySelectorAll<HTMLElement>(
        "[data-message-id][data-message-author]",
      ),
    );
    const recentMessages = messageNodes
      .map((node) => {
        const author = node.dataset.messageAuthor;
        const id = node.dataset.messageId;
        const text = cleanText(
          node.querySelector<HTMLElement>(":scope > div")?.textContent,
        );
        if (
          !id ||
          !text ||
          (author !== "customer" && author !== "moderator")
        ) {
          return null;
        }
        return { id, author, text };
      })
      .filter(
        (
          message,
        ): message is {
          id: string;
          author: "customer" | "moderator";
          text: string;
        } => message !== null,
      )
      .slice(-8);

    const latestCustomerMessage = [...recentMessages]
      .reverse()
      .find((message) => message.author === "customer");
    if (!latestCustomerMessage) return null;

    return {
      platform: "fake-chat",
      conversationId,
      conversationLabel,
      messageId: latestCustomerMessage.id,
      latestCustomerMessage: latestCustomerMessage.text,
      recentMessages,
      detectedAt: Date.now(),
    };
  },
  insertReply(conversationId, text,wpm=0) {
    const root = document.querySelector<HTMLElement>(
      "[data-oxyyra-chat-root]",
    );
    if (root?.dataset.activeConversationId !== conversationId) {
      return { ok: false, reason: "conversation_changed" };
    }

    const composer = root.querySelector<HTMLTextAreaElement>(
      "[data-oxyyra-reply-box]",
    );
    if (!composer) return { ok: false, reason: "composer_missing" };

    const messageId=this.getConversation()?.messageId;
    return typeReply(composer,text,()=>{const current=this.getConversation();return current?.conversationId===conversationId&&current.messageId===messageId;},wpm);
  },
});

const getWhatsAppRoot = () =>
  document.querySelector<HTMLElement>("#main") ??
  document.querySelector<HTMLElement>(
    '[data-testid="conversation-panel-wrapper"]',
  ) ??
  document.querySelector<HTMLElement>('main[role="main"]');

const getWhatsAppMessageNodes = (root: HTMLElement) => {
  const candidates = Array.from(
    root.querySelectorAll<HTMLElement>(
      "[data-id], .message-in, .message-out",
    ),
  );
  return candidates.filter(
    (node, index) =>
      !candidates.some(
        (other, otherIndex) =>
          otherIndex !== index &&
          other.contains(node) &&
          (other.dataset.id || other.classList.contains("message-in") ||
            other.classList.contains("message-out")),
      ),
  );
};

const getWhatsAppConversationLabel = (root: HTMLElement) => {
  const titledElements = Array.from(
    root.querySelectorAll<HTMLElement>("header span[title]"),
  );
  const titledLabel = titledElements
    .map((element) => cleanText(element.getAttribute("title")))
    .find(Boolean);
  if (titledLabel) return titledLabel;

  return (
    Array.from(
      root.querySelectorAll<HTMLElement>(
        'header [dir="auto"], header [dir="ltr"]',
      ),
    )
      .map((element) => cleanText(element.textContent))
      .find(Boolean) || "WhatsApp conversation"
  );
};

const getWhatsAppMessageText = (node: HTMLElement) => {
  const contentRoot =
    node.querySelector<HTMLElement>("[data-pre-plain-text]") ??
    node.querySelector<HTMLElement>(".copyable-text") ??
    node;
  const textElements = Array.from(
    contentRoot.querySelectorAll<HTMLElement>(
      "span.selectable-text, span[dir='ltr'], span[dir='auto']",
    ),
  ).filter(
    (element) =>
      !element.closest(
        '[data-testid*="quoted"], [aria-label*="Quoted"], [aria-label*="quoted"]',
      ),
  );

  const uniqueParts = textElements
    .map((element) => cleanText(element.textContent))
    .filter(
      (text, index, values) =>
        Boolean(text) && values.indexOf(text) === index,
    );

  return uniqueParts.at(-1) ?? cleanText(contentRoot.textContent);
};

const getWhatsAppMessageAuthor = (
  node: HTMLElement,
  root: HTMLElement,
): "customer" | "moderator" | null => {
  const rawId = node.dataset.id ?? "";
  const incoming =
    rawId.startsWith("false_") ||
    node.classList.contains("message-in") ||
    Boolean(node.closest(".message-in")) ||
    Boolean(node.querySelector(".message-in"));
  if (incoming) return "customer";

  const outgoing =
    rawId.startsWith("true_") ||
    node.classList.contains("message-out") ||
    Boolean(node.closest(".message-out")) ||
    Boolean(node.querySelector(".message-out"));
  if (outgoing) return "moderator";

  const bubble =
    node.querySelector<HTMLElement>("[data-pre-plain-text]") ??
    node.querySelector<HTMLElement>(".copyable-text") ??
    node;
  const rootRect = root.getBoundingClientRect();
  const bubbleRect = bubble.getBoundingClientRect();
  if (rootRect.width <= 0 || bubbleRect.width <= 0) return null;

  const rootCenter = rootRect.left + rootRect.width / 2;
  const bubbleCenter = bubbleRect.left + bubbleRect.width / 2;
  const minimumOffset = Math.max(12, rootRect.width * 0.04);

  if (bubbleCenter < rootCenter - minimumOffset) return "customer";
  if (bubbleCenter > rootCenter + minimumOffset) return "moderator";
  return null;
};

const createWhatsAppAdapter = (): ConversationAdapter => ({
  getDiagnostics() {
    const root = getWhatsAppRoot();
    const messageNodes = root ? getWhatsAppMessageNodes(root) : [];
    return {
      platform: "whatsapp-web",
      rootFound: Boolean(root),
      messageNodes: messageNodes.length,
      incomingNodes: messageNodes.filter(
        (node) => root && getWhatsAppMessageAuthor(node, root) === "customer",
      ).length,
      outgoingNodes: messageNodes.filter(
        (node) => root && getWhatsAppMessageAuthor(node, root) === "moderator",
      ).length,
    };
  },
  getConversation() {
    const root = getWhatsAppRoot();
    if (!root) return null;

    const conversationLabel = getWhatsAppConversationLabel(root);
    const conversationId = `whatsapp-${stableHash(conversationLabel)}`;
    const messageNodes = getWhatsAppMessageNodes(root);
    const seenIds = new Set<string>();

    const recentMessages = messageNodes
      .map((node, index) => {
        const rawId =
          node.dataset.id ??
          `visual-${index}-${stableHash(cleanText(node.textContent))}`;
        if (seenIds.has(rawId)) return null;
        seenIds.add(rawId);

        const text = getWhatsAppMessageText(node);
        if (!text) return null;

        const author = getWhatsAppMessageAuthor(node, root);
        if (!author) return null;

        return {
          id: `wa-${stableHash(rawId)}`,
          author,
          text,
        };
      })
      .filter(
        (
          message,
        ): message is {
          id: string;
          author: "customer" | "moderator";
          text: string;
        } => message !== null,
      )
      .slice(-8);

    const latestCustomerMessage = [...recentMessages]
      .reverse()
      .find((message) => message.author === "customer");
    if (!latestCustomerMessage) return null;

    return {
      platform: "whatsapp-web",
      conversationId,
      conversationLabel,
      messageId: latestCustomerMessage.id,
      latestCustomerMessage: latestCustomerMessage.text,
      recentMessages,
      detectedAt: Date.now(),
    };
  },
  insertReply(conversationId, text,wpm=0) {
    const root = getWhatsAppRoot();
    if (!root) return { ok: false, reason: "composer_missing" };

    const activeId = `whatsapp-${stableHash(
      getWhatsAppConversationLabel(root),
    )}`;
    if (activeId !== conversationId) {
      return { ok: false, reason: "conversation_changed" };
    }

    const composer = root.querySelector<HTMLElement>(
      'footer [contenteditable="true"][role="textbox"], footer div[contenteditable="true"]',
    );
    if (!composer) return { ok: false, reason: "composer_missing" };

    const messageId=this.getConversation()?.messageId;
    return typeReply(composer,text,()=>{const current=this.getConversation();return current?.conversationId===conversationId&&current.messageId===messageId;},wpm);
  },
});

const getAdapter = (flexible: ReturnType<typeof createFlexibleReader>): ConversationAdapter => location.origin === "https://agents.moderationinterface.com"
  ? { getConversation: getChatToolConversation, getDiagnostics: getChatToolDiagnostics, insertReply: insertChatToolReply }
  : location.origin === "https://web.whatsapp.com" ? createWhatsAppAdapter() : flexible;

export default defineContentScript({
  matches: ["https://web.whatsapp.com/*", "https://agents.moderationinterface.com/chat/*"],
  runAt: "document_idle",
  main() {
    const pageWindow = window as Window & { __oxyyraChatReader?: boolean };
    if (pageWindow.__oxyyraChatReader) return;
    pageWindow.__oxyyraChatReader = true;
    const flexible = createFlexibleReader();
    const primaryAdapter = getAdapter(flexible);
    let selectedAreaMode=false;
    let inserting=false;
    const readContext = () => {
      if(selectedAreaMode)return {adapter:flexible,conversation:flexible.getConversation(),fallbackAvailable:true,readerMode:'selected' as const};
      const primary = primaryAdapter === flexible ? null : primaryAdapter.getConversation();
      if (primary) {
        return {adapter:primaryAdapter,conversation:primary,fallbackAvailable:false,readerMode:'automatic' as const};
      }
      return {adapter:primaryAdapter,conversation:null,fallbackAvailable:true,readerMode:'automatic' as const};
    };
    const contextDiagnostics = (context: ReturnType<typeof readContext>) => ({
      ...context.adapter.getDiagnostics(),fallbackAvailable:context.fallbackAvailable,manualAvailable:true,readerMode:context.readerMode,
    });
    let detectionTimer: ReturnType<typeof setTimeout> | undefined;
    let lastPublishedSignature = "";

    const publishConversation = async () => {
      const conversation = readContext().conversation;
      if (!conversation) {
        if (lastPublishedSignature) {
          lastPublishedSignature = "";
          chrome.runtime.sendMessage({ type: "OXYYRA_CONVERSATION_CLEARED" }).catch(() => {});
        }
        return;
      }

      const signature = conversationSignature(conversation);
      if (signature === lastPublishedSignature) return;
      lastPublishedSignature = signature;

      const message: ExtensionMessage = {
        type: "OXYYRA_CONVERSATION_DETECTED",
        payload: conversation,
      };

      chrome.runtime.sendMessage(message).catch(() => {
        // The panel may be closed. Storage remains the source of truth.
      });
    };

    const scheduleDetection = () => {
      // ChatTool updates its elapsed timer every second. A trailing debounce
      // would be postponed forever by that clock; coalesce without starvation.
      if (detectionTimer) return;
      detectionTimer = setTimeout(() => {
        detectionTimer = undefined;
        void publishConversation();
      }, DETECTION_DELAY_MS);
    };

    const observer = new MutationObserver(scheduleDetection);
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "data-active-conversation-id",
        "data-active-conversation-label",
      ],
    });
    // Scrolling changes which texts are visible inside a drawn rectangle even
    // when the website does not mutate its DOM. Never scroll on the user's behalf.
    const selectedAreaLayoutChanged=()=>{if(selectedAreaMode)scheduleDetection();};
    document.addEventListener('scroll',selectedAreaLayoutChanged,{capture:true,passive:true});
    window.addEventListener('resize',selectedAreaLayoutChanged,{passive:true});

    chrome.runtime.onMessage.addListener(
      (
        message: ExtensionMessage | { type: "OXYYRA_INSPECT_PAGE" }
          | { type: "OXYYRA_FLEXIBLE_SETUP"; payload: FlexibleOptions & { action: "enable" | "disable" | "configure" | "pick" } },
        _sender,
        sendResponse: (response: ReaderResponse) => void,
      ) => {
        if (message.type === "OXYYRA_FLEXIBLE_SETUP") {
          if (!["https:", "http:"].includes(location.protocol)) { sendResponse({ok:false});return; }
          const p=message.payload;
          if (!p || !["left","right","unknown"].includes(p.customerSide) || typeof p.newestFirst!=="boolean"
            || !["enable","disable","configure","pick"].includes(p.action)) {sendResponse({ok:false});return;}
          // The user chooses the reader. Automatic remains the default; an
          // explicit manual choice is respected even when a native reader works.
          selectedAreaMode=p.action!=='disable';
          if (p.action === "pick") {
            flexible.configure("configure",p);
            void flexible.pick().then(()=>{const context=readContext();sendResponse({ok:true,conversation:context.conversation,diagnostics:contextDiagnostics(context)});scheduleDetection();});
            return true;
          }
          flexible.configure(p.action,p);
          const context=readContext();
          sendResponse({ok:true,conversation:context.conversation,diagnostics:contextDiagnostics(context)});scheduleDetection();return;
        }
        if (message.type === "OXYYRA_INSPECT_PAGE") {
          const page=collectPageStructure(), diagnostics=contextDiagnostics(readContext());
          sendResponse({ page: { ...page, readerConfigured:page.readerConfigured || diagnostics.enabled===true, reader: diagnostics,
            ...(location.origin === "https://agents.moderationinterface.com" ? { chattoolStructure: getChatToolStructure() } : {}) } });
          return;
        }
        if (message.type === "OXYYRA_GET_ACTIVE_CONVERSATION") {
          const context=readContext();
          sendResponse({
            ok: true,
            conversation: context.conversation,
            diagnostics: contextDiagnostics(context),
          });
          return;
        }
        if (message.type !== "OXYYRA_INSERT_REPLY") return;
        if(inserting){sendResponse({ok:false,reason:'insertion_busy'});return;}

        const context=readContext(), current = context.conversation;
        if (message.payload.messageId && current?.messageId !== message.payload.messageId) {
          sendResponse({ ok: false, reason: "conversation_changed" });
          return;
        }

        if(!current||current.conversationId!==message.payload.conversationId){sendResponse({ok:false,reason:'conversation_changed'});return;}
        inserting=true;
        void readTypingSpeed().then(wpm=>{
          const next=readContext();
          if(next.conversation?.conversationId!==message.payload.conversationId||next.conversation?.messageId!==current.messageId)return {ok:false,reason:'conversation_changed' as const};
          return next.adapter.insertReply(message.payload.conversationId,message.payload.text,wpm);
        })
          .then(sendResponse).catch(()=>sendResponse({ok:false,reason:'insert_blocked'})).finally(()=>{inserting=false;});
        return true;
      },
    );

    scheduleDetection();
  },
});
