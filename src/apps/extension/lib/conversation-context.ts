import type { DetectedConversation, GenerateRepliesRequest } from "@oxyyra/shared";

export const CONTEXT_MESSAGE_LIMIT = 8;

export const contextMessages = (conversation: DetectedConversation) =>
  conversation.recentMessages.slice(-CONTEXT_MESSAGE_LIMIT);

export const conversationSignature = (conversation: DetectedConversation) => JSON.stringify([
  conversation.conversationId, conversation.messageId, conversation.latestCustomerMessage,
  contextMessages(conversation).map(message => [message.id, message.author, message.text]),
]);

export function generationRequest(conversation: DetectedConversation): GenerateRepliesRequest {
  return {
    replyIdeasVersion: 1, conversationId: conversation.conversationId,
    conversationLabel: conversation.conversationLabel, platform: conversation.platform,
    latestCustomerMessage: conversation.latestCustomerMessage,
    recentContext: contextMessages(conversation).map(message => ({ role: message.author,
      // Keep the existing API schema, but do not present unlabelled selected
      // text as a confidently identified speaker to the model.
      text: 'speakerUnknown' in message&&message.speakerUnknown===true
        ? `[Earlier selected context; speaker unknown] ${message.text}`:message.text })),
  };
}

// Read again at the moment Generate is pressed, rather than relying on a panel
// snapshot captured before ChatTool loaded its older messages. No clicks/scrolls.
export async function freshGenerationConversation(expected: DetectedConversation): Promise<DetectedConversation> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined || !tab.url) throw new Error("chat_context_unavailable");
  const url = new URL(tab.url);
  const allowed = expected.platform === "chattool"
    ? url.origin === "https://agents.moderationinterface.com" && url.pathname.startsWith("/chat/")
    : expected.platform === "whatsapp-web" ? url.origin === "https://web.whatsapp.com"
    : expected.platform === "fake-chat" ? url.origin === "http://localhost:5174"
    : expected.platform === "flexible-chat" && ["https:","http:"].includes(url.protocol);
  if (!allowed) throw new Error("chat_context_changed");
  let response: { ok?: boolean; conversation?: DetectedConversation | null };
  try {
    response = await chrome.tabs.sendMessage(tab.id, { type: "OXYYRA_GET_ACTIVE_CONVERSATION" });
  } catch { throw new Error("chat_context_unavailable"); }
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (active?.id !== tab.id || active.url !== tab.url) throw new Error("chat_context_changed");
  const fresh = response?.conversation;
  if (!response?.ok || !fresh) throw new Error("chat_context_unavailable");
  if (fresh.platform !== expected.platform || fresh.conversationId !== expected.conversationId
    || fresh.messageId !== expected.messageId || fresh.latestCustomerMessage !== expected.latestCustomerMessage) {
    throw new Error("chat_context_changed");
  }
  return fresh;
}
