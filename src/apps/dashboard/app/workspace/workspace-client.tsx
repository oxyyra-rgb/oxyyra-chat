"use client";

import { ArrowUp, Check, Copy, FilePenLine, FileText, ImagePlus, History, LayoutDashboard, MessageSquareText, PanelRight, Plus, Search, Sparkles, WandSparkles, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FunctionsHttpError } from "@supabase/supabase-js";
import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createClient } from "../../lib/supabase/client";
import { getDeviceHeaders } from "../../lib/device";
import MobileDashboardMenu from "../mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "../sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "../sidebar-recent-chats";
import { useMobileWorkspaceViewport } from "./use-mobile-workspace-viewport";
import {useAiCredits} from "../ai-credits";
import {TrialUpgrade} from "../credit-upgrade";
import {conversationTitle} from "../../lib/conversation-title";
import HistoryActions from "./history-actions";
import AiSetupSelector from "../ai-setup-selector";
import { MAX_ATTACHMENTS, prepareAttachment, attachmentSummary, type DraftAttachment } from "../../lib/workspace-attachments";
import {readWorkspaceReply, type WorkspaceReply} from "@oxyyra/shared";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt?: string;
  profileContextKey?: string;
  attachments?: DraftAttachment[];
};

type ChatThread = {
  id: string;
  title: string;
  updatedAt: number;
  archivedAt: string | null;
  preview: string | null;
  messages: ChatMessage[];
  loaded: boolean;
  persisted: boolean;
};

type ConversationRow = {
  id: string;
  title: string;
  updated_at: string;
  archived_at: string | null;
  last_message_preview: string | null;
};

type MessageRow = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

export type WorkspaceUser = {
  organizationId: string;
  displayName: string;
  firstName: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
  roleLabel: string;
  adminAccess?: boolean;
};

const starterPrompts = [
  {
    icon: MessageSquareText,
    label: "Draft a reply",
    prompt: "Help me draft a thoughtful reply to a customer message.",
  },
  {
    icon: FilePenLine,
    label: "Improve a response",
    prompt: "Improve this response while keeping it natural and concise:\n\n",
  },
  {
    icon: WandSparkles,
    label: "Handle a difficult message",
    prompt: "Help me respond calmly and clearly to a difficult message.",
  },
];

function createThread(): ChatThread {
  return {
    id: crypto.randomUUID(),
    title: "New conversation",
    updatedAt: Date.now(),
    archivedAt: null,
    preview: null,
    messages: [],
    loaded: true,
    persisted: false,
  };
}

function titleFromMessage(text: string) {
  return conversationTitle(text);
}

function previewFromMessage(text: string) {
  const normalized = text.trim().replace(/\s+/g, " ");
  return normalized.length > 180 ? `${normalized.slice(0, 180)}…` : normalized;
}

async function readFunctionError(
  functionError: unknown,
  functionResponse?: Response,
) {
  const response =
    functionResponse ??
    (functionError instanceof FunctionsHttpError
      ? (functionError.context as Response)
      : undefined);
  if (response) {
    try {
      const body = (await response.clone().json()) as { error?: unknown };
      if (typeof body.error === "string" && body.error) return body.error;
    } catch {
      // Fall through to the transport error below.
    }
  }
  return functionError instanceof Error
    ? functionError.name
    : "workspace_chat_failed";
}

function workspaceErrorMessage(errorCode: string) {
  switch (errorCode) {
    case "registration_required":
      return "Finish your account details and age confirmation on the Oxyyra website before continuing.";
    case "password_reset_required":
      return "Your administrator requires a new password. Open the Oxyyra website and reset your password before continuing.";
    case "account_suspended":
      return "Your account's access is suspended. Contact Oxyyra support.";
    case "quota_exceeded":
    case "free_credits_exhausted":
      return "Your AI action allowance or account usage cap has been reached. Open Billing or contact your administrator.";
    case "plan_feature_disabled":
      return "AI workspace access is disabled for this plan. Contact your administrator.";
    case "attachment_plan_required":
      return "Your plan does not include this type of attachment. Choose a plan with image and file analysis, or ask your administrator.";
    case "attachment_limit_exceeded":
      return "Attach up to two files per message.";
    case "attachment_image_too_large":
    case "attachment_request_too_large":
      return "The attachment is too large. Crop the image or choose a smaller file.";
    case "attachment_text_too_long":
      return "Text files can contain up to 6,000 characters. Nothing was shortened.";
    case "invalid_attachment":
      return "This attachment could not be validated. Remove it and choose a supported file.";
    case "device_limit_reached":
      return "This account has reached its active device limit. Ask the workspace owner to remove an old device.";
    case "device_registration_required":
      return "Oxyyra could not register this browser. Refresh the page and try again.";
    case "active_subscription_required":
      return "An active Oxyyra subscription is required to use the AI workspace.";
    case "generation_not_configured":
    case "provider_authentication_failed":
      return "The workspace AI provider needs to be reconnected by the Oxyyra administrator.";
    case "provider_request_rejected":
      return "The AI provider rejected the workspace request. Please try again shortly.";
    case "generation_timeout":
      return "The AI took too long to respond. Please try the message again.";
    case "generation_stream_incomplete":
    case "generation_stream_invalid":
    case "generation_stream_limit":
      return "The reply connection was interrupted. Your draft is restored; please try again.";
    case "generation_output_limit":
      return "The AI reached the response budget. Try a smaller file or a more focused question.";
    case "billing_configuration_required":
      return "The workspace billing configuration is incomplete.";
    case "knowledge_configuration_required":
      return "The Oxyyra AI knowledge configuration is incomplete.";
    case "FunctionsFetchError":
    case "FunctionsRelayError":
      return "Oxyyra could not reach the workspace AI service. Please try again.";
    default:
      return `Oxyyra could not complete this message (${errorCode}).`;
  }
}

export default function WorkspaceClient({ data }: { data: WorkspaceUser }) {
  const searchParams = useSearchParams();
  const requestedChat = searchParams.get("chat") ?? "";
  const requestedHistory = searchParams.get("history") === "search";
  const handledChat = useRef("");
  const historySearchRef = useRef<HTMLInputElement>(null);
  const focusHistorySearch = useRef(false);
  const {balance,refresh,subscribe}=useAiCredits();
  const shellRef = useMobileWorkspaceViewport();
  const supabase = useMemo(() => createClient(), []);
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streamingReply, setStreamingReply] = useState<{threadId: string; text: string} | null>(null);
  const generationAbortRef = useRef<AbortController | null>(null);
  useEffect(() => () => generationAbortRef.current?.abort(), []);
  const [loadingThread, setLoadingThread] = useState("");
  const [error, setError] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [renamingId, setRenamingId] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [historyEnabled, setHistoryEnabled] = useState(true);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const attachmentMenuRef = useRef<HTMLDivElement>(null);
  const attachmentButtonRef = useRef<HTMLButtonElement>(null);
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [preparingAttachments, setPreparingAttachments] = useState(false);
  const attachmentEpoch = useRef(0);
  const preparingRef = useRef(false);
  const sendingRef = useRef(false);
  useEffect(() => {
    attachmentEpoch.current++; setAttachments([]); setPreparingAttachments(false); preparingRef.current = false; setAttachmentMenuOpen(false);
  }, [activeId]);
  useEffect(() => () => { attachmentEpoch.current++; }, []);

  useEffect(() => {
    if (!attachmentMenuOpen) return;
    const menu = attachmentMenuRef.current;
    menu?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus({preventScroll:true});
    const outside = (event: PointerEvent) => { if (!menu?.contains(event.target as Node)) setAttachmentMenuOpen(false); };
    const keyboard = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setAttachmentMenuOpen(false); attachmentButtonRef.current?.focus({preventScroll:true}); }
      if (["ArrowDown","ArrowUp","Home","End"].includes(event.key)) {
        const items = Array.from(menu?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
        if (!items.length) return;
        event.preventDefault();
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        items[event.key === "Home" ? 0 : event.key === "End" ? items.length-1 : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length]?.focus({preventScroll:true});
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", keyboard);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", keyboard); };
  }, [attachmentMenuOpen]);

  async function addAttachments(files: File[]) {
    if (!files.length || preparingRef.current || sendingRef.current || loading || loadingThread) return;
    if (attachments.length + files.length > MAX_ATTACHMENTS) { setError("Attach up to two files per message. Remove a file before adding another."); return; }
    const epoch = ++attachmentEpoch.current;
    preparingRef.current = true; setPreparingAttachments(true); setError("");
    try {
      const prepared: DraftAttachment[] = [];
      for (const file of files) prepared.push(await prepareAttachment(file));
      if (epoch === attachmentEpoch.current) setAttachments(current=>[...current,...prepared]);
    } catch(error) {
      if (epoch === attachmentEpoch.current) setError(error instanceof Error ? error.message : "The files could not be prepared.");
    } finally {
      if (epoch === attachmentEpoch.current) { preparingRef.current = false; setPreparingAttachments(false); }
    }
  }

  useEffect(() => {
    if (!historyOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => {
      if (focusHistorySearch.current && window.matchMedia("(min-width: 1001px)").matches) historySearchRef.current?.focus({ preventScroll: true });
      else document.querySelector<HTMLButtonElement>('#workspace-history-panel button[aria-label="Close history"]')?.focus({preventScroll:true});
      focusHistorySearch.current = false;
    });
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) { event.preventDefault(); setHistoryOpen(false); }
      if (event.key === "Tab" && window.innerWidth <= 1000) {
        const panel = document.getElementById("workspace-history-panel");
        const controls = Array.from(panel?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),a[href]') ?? []).filter(node => node.offsetParent !== null);
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("keydown", onKey); previous?.focus({preventScroll:true}); };
  }, [historyOpen]);

  const activeThread =
    threads.find((thread) => thread.id === activeId) ?? threads[0];

  useEffect(() => {
    if (requestedHistory) { focusHistorySearch.current = true; setHistoryQuery(""); setShowArchived(false); setHistoryOpen(true); }
    else setHistoryOpen(false);
  }, [requestedHistory]);
  useEffect(() => {
    if (!requestedChat) { handledChat.current = ""; return; }
    if (!threads.length || handledChat.current === requestedChat) return;
    handledChat.current = requestedChat;
    const thread = threads.find(item => item.id === requestedChat && item.persisted && !item.archivedAt);
    if (thread) { setActiveId(thread.id); setError(""); setHistoryOpen(false); }
    else setError("This conversation is no longer available. Choose another from History.");
  }, [requestedChat, threads]);
  useEffect(() => {
    function navigate(event: Event) {
      const detail = (event as CustomEvent<{ chat?: string; history?: boolean }>).detail;
      if (detail.history) {
        focusHistorySearch.current = true; setHistoryQuery(""); setShowArchived(false); setHistoryOpen(true);
        if (window.matchMedia("(min-width: 1001px)").matches) requestAnimationFrame(() => historySearchRef.current?.focus({ preventScroll: true }));
      } else if (detail.chat) {
        const thread = threads.find(item => item.id === detail.chat && item.persisted && !item.archivedAt);
        if (thread) { setActiveId(thread.id); setHistoryOpen(false); setError(""); }
        else setError("This conversation is no longer available. Refresh History to try again.");
      }
    }
    window.addEventListener("oxyyra:workspace-navigate", navigate);
    return () => window.removeEventListener("oxyyra:workspace-navigate", navigate);
  }, [threads]);
  useEffect(() => {
    if (threads.length) window.dispatchEvent(new Event("oxyyra:chats-changed"));
  }, [threads]);

  const historyThreads = threads
    .filter((thread) => thread.persisted)
    .filter((thread) =>
      showArchived ? Boolean(thread.archivedAt) : !thread.archivedAt,
    )
    .filter((thread) =>
      `${thread.title} ${thread.preview ?? ""}`
        .toLocaleLowerCase()
        .includes(historyQuery.trim().toLocaleLowerCase()),
    )
    .sort((left, right) => right.updatedAt - left.updatedAt);

  useEffect(() => {
    let cancelled = false;

    async function loadConversations() {
      const { data: preferenceRow } = await supabase
        .from("user_preferences")
        .select("ai_workspace_history_enabled,ai_history_retention_days")
        .maybeSingle();
      const shouldSaveHistory =
        preferenceRow?.ai_workspace_history_enabled !== false;
      if (cancelled) return;
      setHistoryEnabled(shouldSaveHistory);

      if (!shouldSaveHistory) {
        const empty = createThread();
        setThreads([empty]);
        setActiveId(empty.id);
        return;
      }

      const retentionDays =
        typeof preferenceRow?.ai_history_retention_days === "number"
          ? preferenceRow.ai_history_retention_days
          : 365;
      const cutoff = new Date(
        Date.now() - retentionDays * 24 * 60 * 60 * 1_000,
      ).toISOString();
      await supabase
        .from("ai_conversations")
        .delete()
        .lt("updated_at", cutoff);

      const { data: rows, error: loadError } = await supabase
        .from("ai_conversations")
        .select("id,title,updated_at,archived_at,last_message_preview")
        .order("updated_at", { ascending: false });

      if (cancelled) return;
      if (loadError) {
        setError(
          "Conversation history is unavailable. Apply the AI history migration, then refresh this page.",
        );
        const empty = createThread();
        setThreads([empty]);
        setActiveId(empty.id);
        return;
      }

      const loaded = ((rows ?? []) as ConversationRow[]).map((row) => ({
        id: row.id,
        title: row.title,
        updatedAt: new Date(row.updated_at).getTime(),
        archivedAt: row.archived_at,
        preview: row.last_message_preview,
        messages: [],
        loaded: false,
        persisted: true,
      }));
      const newConversation = createThread();
      const initial = [newConversation, ...loaded];
      setThreads(initial);
      setActiveId(newConversation.id);
    }

    void loadConversations();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  useEffect(() => {
    const messages = messagesRef.current;
    messages?.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
  }, [activeThread?.messages, loading, streamingReply?.text]);

  function updateThread(
    threadId: string,
    update: (thread: ChatThread) => ChatThread,
  ) {
    setThreads((current) =>
      current.map((thread) =>
        thread.id === threadId ? update(thread) : thread,
      ),
    );
  }

  async function loadMessages(thread: ChatThread) {
    if (thread.loaded || !thread.persisted || loadingThread === thread.id) return;
    setLoadingThread(thread.id);
    const { data: rows, error: loadError } = await supabase
      .from("ai_messages")
      .select("id,role,content,created_at")
      .eq("conversation_id", thread.id)
      .order("created_at", { ascending: true });

    if (loadError) {
      setError("Oxyyra could not load this conversation. Please try again.");
    } else {
      updateThread(thread.id, (current) => ({
        ...current,
        loaded: true,
        messages: ((rows ?? []) as MessageRow[]).map((row) => ({
          id: row.id,
          role: row.role,
          text: row.content,
          createdAt: row.created_at,
        })),
      }));
    }
    setLoadingThread("");
  }

  useEffect(() => {
    if (activeThread && !activeThread.loaded) {
      void loadMessages(activeThread);
    }
    // The active conversation id is the only trigger needed for lazy loading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  function openThread(thread: ChatThread) {
    setActiveId(thread.id);
    if(window.matchMedia("(max-width: 1000px)").matches)setHistoryOpen(false);
    setError("");
  }

  function startNewThread() {
    const thread = createThread();
    setThreads((current) => [
      thread,
      ...current.filter(
        (candidate) => candidate.persisted || candidate.messages.length > 0,
      ),
    ]);
    setActiveId(thread.id);
    setInput("");
    setError("");
    setHistoryOpen(false);
    requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
  }

  function startThreadForSetup() {
    // Keep the unsent draft; existing conversations remain in history.
    const draft = input;
    startNewThread();
    setInput(draft);
  }

  async function persistConversation(
    thread: ChatThread,
    title: string,
    preview: string,
  ) {
    if (!historyEnabled) return;
    if (!data.organizationId) throw new Error("organization_missing");

    if (!thread.persisted) {
      const { error: insertError } = await supabase
        .from("ai_conversations")
        .insert({
          id: thread.id,
          organization_id: data.organizationId,
          title,
          last_message_preview: preview,
        });
      if (insertError) throw insertError;
      return;
    }

    const { error: updateError } = await supabase
      .from("ai_conversations")
      .update({
        title,
        last_message_preview: preview,
        updated_at: new Date().toISOString(),
      })
      .eq("id", thread.id);
    if (updateError) throw updateError;
  }

  async function saveMessage(threadId: string, message: ChatMessage) {
    if (!historyEnabled) return;
    const { error: messageError } = await supabase.from("ai_messages").insert({
      id: message.id,
      conversation_id: threadId,
      role: message.role,
      content: message.text + attachmentSummary(message.attachments ?? []),
    });
    if (messageError) throw messageError;
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    if ((!input.trim() && !attachments.length) || loading || preparingRef.current || sendingRef.current || loadingThread || !activeThread) return;
    sendingRef.current = true;
    let access;
    try { access=balance??await refresh(); } catch { setError("Your credit balance could not be checked. Refresh and try again.");sendingRef.current=false;return; }
    if(!access){setError("Your credit balance could not be checked. Refresh and try again.");sendingRef.current=false;return;}
    if(!access.workspaceAllowed||access.remaining<=0){subscribe();sendingRef.current=false;return;}
    const text = input.trim() || "Help me understand these attached files.";
    const sentAttachments = attachments;

    const thread = activeThread;
    const title =
      thread.messages.length === 0 && thread.title === "New conversation"
        ? titleFromMessage(text)
        : thread.title;
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text,
      attachments: sentAttachments.map(file=>file.kind === "image" ? {...file,dataUrl:file.previewDataUrl ?? file.dataUrl,previewDataUrl:undefined} : file),
    };
    const requestMessages = [...thread.messages, userMessage];

    setInput("");
    setError("");
    setLoading(true);
    setStreamingReply(null);
    const abort = new AbortController();
    generationAbortRef.current = abort;

    try {
      let historySaved = false;
      let historyWarning = "";
      // History persistence stays ordered internally, but no longer delays AI.
      const historyTask = (async () => { try {
        await persistConversation(thread, title, previewFromMessage(text));
        await saveMessage(thread.id, userMessage);
        historySaved = historyEnabled;
        updateThread(thread.id, current => ({...current, persisted: historySaved}));
      } catch (historyError) {
        console.error("AI workspace history save failed", historyError);
        historyWarning =
          "Reply generated, but this conversation could not be saved to history.";
      } })();

      updateThread(thread.id, (current) => ({
        ...current,
        title,
        preview: previewFromMessage(text),
        persisted: thread.persisted,
        loaded: true,
        updatedAt: Date.now(),
        messages: requestMessages,
      }));

      const {
        data: result,
        error: functionError,
        response: functionResponse,
      } =
        await supabase.functions.invoke<WorkspaceReply | Response>(
          "workspace-chat",
          {
            headers: getDeviceHeaders(),
            signal: abort.signal,
            body: {
              stream: true,
              conversationId: thread.id,
              attachments: sentAttachments.map(({id: _id,previewDataUrl: _preview,...attachment})=>attachment),
              messages: requestMessages.slice(-16).map((message) => ({
                role: message.role,
                text: message.text,
                profileContextKey: message.profileContextKey,
              })),
            },
          },
        );

      let lastPreview = 0;
      const response = result instanceof Response ? await readWorkspaceReply(result, text => {
        // Limit rerenders without delaying the authoritative final reply.
        if (abort.signal.aborted) return;
        const now = Date.now();
        if (now - lastPreview >= 40) {
          lastPreview = now;
          setStreamingReply({threadId: thread.id, text});
        }
      }) : result;
      if (functionError || !response?.reply) {
        const errorCode =
          response?.error ??
          (await readFunctionError(functionError, functionResponse));
        throw new Error(errorCode);
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: response.reply,
        profileContextKey: response.profileContextKey,
      };
      // Show the completed, accounted reply before waiting for history writes.
      setStreamingReply(null);
      updateThread(thread.id, (current) => ({
        ...current,
        preview: previewFromMessage(assistantMessage.text),
        updatedAt: Date.now(),
        messages: [...current.messages, assistantMessage],
      }));
      await historyTask;
      if (historySaved) {
        try {
          await saveMessage(thread.id, assistantMessage);
          await persistConversation(
            { ...thread, persisted: true },
            title,
            previewFromMessage(assistantMessage.text),
          );
        } catch (historyError) {
          console.error("AI workspace reply history save failed", historyError);
          historySaved = false;
          historyWarning =
            "Reply generated, but this conversation could not be saved to history.";
        }
      }

      updateThread(thread.id, (current) => ({
        ...current,
        persisted: historySaved,
        preview: previewFromMessage(assistantMessage.text),
        updatedAt: Date.now(),
      }));
      setError(historyWarning);
      setAttachments([]);
      void refresh();
    } catch (requestError) {
      const errorCode =
        requestError instanceof Error
          ? requestError.message
          : "workspace_chat_failed";
      console.error("AI workspace request failed", { errorCode, requestError });
      setError(workspaceErrorMessage(errorCode));
      if(errorCode==="active_subscription_required")subscribe();
      setInput(text);
      void refresh();
    } finally {
      setStreamingReply(null);
      if (generationAbortRef.current === abort) generationAbortRef.current = null;
      setLoading(false);
      sendingRef.current = false;
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function useStarter(prompt: string) {
    setInput(prompt);
    requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }));
  }

  async function renameThread(thread: ChatThread) {
    const title = renameValue.trim();
    if (!title || title === thread.title) {
      setRenamingId("");
      return;
    }
    const { error: renameError } = await supabase
      .from("ai_conversations")
      .update({ title: title.slice(0, 160) })
      .eq("id", thread.id);
    if (renameError) {
      setError("The conversation could not be renamed.");
      return;
    }
    updateThread(thread.id, (current) => ({
      ...current,
      title: title.slice(0, 160),
      updatedAt: Date.now(),
    }));
    setRenamingId("");
  }

  async function setArchived(thread: ChatThread, archived: boolean) {
    const archivedAt = archived ? new Date().toISOString() : null;
    const { error: archiveError } = await supabase
      .from("ai_conversations")
      .update({ archived_at: archivedAt })
      .eq("id", thread.id);
    if (archiveError) {
      setError("The conversation could not be updated.");
      return;
    }
    updateThread(thread.id, (current) => ({
      ...current,
      archivedAt,
      updatedAt: Date.now(),
    }));
    if (archived && activeId === thread.id) startNewThread();
  }

  async function deleteThread(thread: ChatThread) {
    if (
      !window.confirm(
        `Delete “${thread.title}”? This removes the conversation and all its messages permanently.`,
      )
    ) {
      return;
    }
    const { error: deleteError } = await supabase
      .from("ai_conversations")
      .delete()
      .eq("id", thread.id);
    if (deleteError) {
      setError("The conversation could not be deleted.");
      return;
    }
    setThreads((current) =>
      current.filter((candidate) => candidate.id !== thread.id),
    );
    if (activeId === thread.id) startNewThread();
  }

  return (
    <main ref={shellRef} className={`app-shell workspace-shell ${historyOpen?"workspace-history-open":""}`}>
      <MobileDashboardMenu />
      <aside className="sidebar workspace-sidebar">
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
              <LayoutDashboard size={17} strokeWidth={1.8} />
              <span>Overview</span>
            </Link>
            <Link className="nav-item active" href="/workspace" onClick={event=>{if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)setHistoryOpen(false);}}>
              <Sparkles size={17} strokeWidth={1.8} />
              <span>AI workspace</span>
            </Link>
            <Link className="nav-item" href="/history">
              <MessageSquareText size={17} strokeWidth={1.8} />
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

      <section className="ai-workspace-panel">
        <header className="workspace-topbar">
          <div className="workspace-page-label">
            <Sparkles size={15} />
            <span>AI workspace</span>
          </div>
          <div className="workspace-topbar-actions">
            <button onClick={startNewThread} aria-label="New chat">
              <Plus size={15} /> <span>New chat</span>
            </button>
            <button type="button" aria-label={historyOpen?"Close conversation history":"Open conversation history"} aria-expanded={historyOpen} aria-controls="workspace-history-panel" onClick={()=>setHistoryOpen(value=>!value)}><PanelRight size={17}/><span>History</span></button>
          </div>
        </header>

        <div
          className={`workspace-stage ${
            activeThread?.messages.length ? "has-messages" : ""
          }`}
        >
          {activeThread?.messages.length > 0 ? <div className="workspace-chat-title" title={activeThread.title}><h2>{activeThread.title}</h2></div> : null}
          {balance?.kind==="free" && balance.used>=balance.limit && !activeThread?.messages.length ? <TrialUpgrade onUpgrade={subscribe} centered/> : balance?.workspaceAllowed===false ? (
            <div className="workspace-welcome">
              <span className="workspace-ai-mark"><Sparkles size={22}/></span>
              <h1>Unlock your AI workspace.</h1>
              <p>Choose a plan that includes the AI workspace to continue here.</p>
              <div className="workspace-starters"><button onClick={subscribe}>Choose a subscription</button></div>
              <Link href="/download">Get Mini or the extension</Link>
            </div>
          ) : loadingThread === activeThread?.id ? (
            <div className="workspace-page-loading">
              <i />
              <span>Loading conversation…</span>
            </div>
          ) : !activeThread?.messages.length ? (
            <div className="workspace-welcome">
              <span className="workspace-ai-mark">
                <Sparkles size={22} />
              </span>
              <h1>
                Good to see you, <span>{data.firstName}</span>
              </h1>
              <p>
                Start with a message, a reply you want improved, or a difficult
                conversation.
              </p>
              <div className="workspace-starters">
                {starterPrompts.map((starter) => {
                  const Icon = starter.icon;
                  return (
                    <button
                      key={starter.label}
                      onClick={() => useStarter(starter.prompt)}
                    >
                      <Icon size={15} />
                      {starter.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="workspace-messages" ref={messagesRef}>
              {activeThread.messages.map((message) => (
                <article className={message.role} key={message.id}>
                  <div className="message-author">
                    {message.role === "assistant" ? (
                      <img src="/oxyyra-mark.svg" alt="" />
                    ) : (
                      <span>{data.initials}</span>
                    )}
                    <strong>
                      {message.role === "assistant"
                        ? "Oxyyra"
                        : data.displayName}
                    </strong>
                  </div>
                  <p>{message.text}</p>
                  {message.attachments?.length ? <div className="workspace-message-attachments">{message.attachments.map(file=><div key={file.id}>{file.kind === "image" ? <img src={file.dataUrl} alt={file.name} /> : <FileText size={18}/>}<span>{file.name}</span></div>)}</div> : null}
                  {message.role === "assistant" && (
                    <button
                      className="message-copy"
                      title="Copy response"
                      onClick={() => navigator.clipboard.writeText(message.text)}
                    >
                      <Copy size={13} />
                    </button>
                  )}
                </article>
              ))}
              {loading && streamingReply?.threadId === activeThread.id && streamingReply.text && (
                <article className="assistant" aria-busy="true">
                  <div className="message-author"><img src="/oxyyra-mark.svg" alt="" /><strong>Oxyyra</strong></div>
                  <p>{streamingReply.text}</p>
                </article>
              )}
              {loading && !streamingReply?.text && (
                <article className="assistant workspace-thinking">
                  <div className="message-author">
                    <img src="/oxyyra-mark.svg" alt="" />
                    <strong>Oxyyra</strong>
                  </div>
                  <span>
                    <i />
                    <i />
                    <i />
                  </span>
                </article>
              )}
            </div>
          )}

          {balance?.kind==="free" && balance.used>=balance.limit && !!activeThread?.messages.length && <TrialUpgrade onUpgrade={subscribe}/>}
          {balance?.workspaceAllowed!==false && !(balance?.kind==="free" && balance.used>=balance.limit) && <div className="workspace-composer-wrap">
            {error && <div className="workspace-error">{error}</div>}
            <form className="workspace-composer" onSubmit={sendMessage}
              onDragOver={event=>{if(event.dataTransfer.types.includes("Files"))event.preventDefault();}}
              onDrop={event=>{if(event.dataTransfer.files.length){event.preventDefault();void addAttachments(Array.from(event.dataTransfer.files));}}}>
              {attachments.length ? <div className="workspace-attachment-tray" aria-label="Attached files">{attachments.map(file=><div key={file.id} className="workspace-attachment-chip">{file.kind === "image" ? <img src={file.dataUrl} alt="" /> : <FileText size={18}/>}<span title={file.name}>{file.name}</span><button type="button" aria-label={`Remove ${file.name}`} disabled={loading || preparingAttachments} onClick={()=>setAttachments(current=>current.filter(item=>item.id!==file.id))}><X size={13}/></button></div>)}</div> : null}
              {preparingAttachments ? <span className="workspace-attachment-hint" role="status">Preparing files…</span> : null}
              <input ref={photoInputRef} className="workspace-file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="Choose photos" onChange={event=>{void addAttachments(Array.from(event.target.files??[]));event.target.value="";}} />
              <input ref={fileInputRef} className="workspace-file-input" type="file" accept=".txt,.md,.csv" multiple aria-label="Choose files" onChange={event=>{void addAttachments(Array.from(event.target.files??[]));event.target.value="";}} />
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={event=>{if(event.clipboardData.files.length){event.preventDefault();void addAttachments(Array.from(event.clipboardData.files));}}}
                placeholder="Message Oxyyra..."
                aria-label="Message Oxyyra"
                disabled={loading || loadingThread === activeThread?.id}
              />
              <div className="composer-actions">
                <div className="workspace-attachment-picker" ref={attachmentMenuRef} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node))setAttachmentMenuOpen(false);}}>
                <button
                  ref={attachmentButtonRef}
                  className="composer-add"
                  type="button"
                  title="Attach images or text files · up to 2"
                  aria-label="Attach files"
                  aria-haspopup="menu"
                  aria-expanded={attachmentMenuOpen}
                  aria-controls="workspace-attachment-menu"
                  disabled={loading || preparingAttachments || Boolean(loadingThread) || attachments.length >= MAX_ATTACHMENTS}
                  onClick={()=>setAttachmentMenuOpen(value=>!value)}
                >
                  <Plus size={16} />
                </button>
                {attachmentMenuOpen ? <div id="workspace-attachment-menu" className="workspace-attachment-menu" role="menu" aria-label="Add an attachment">
                  <button type="button" role="menuitem" onClick={()=>{setAttachmentMenuOpen(false);photoInputRef.current?.click();}}><ImagePlus size={19}/><span>Photos<small>JPG, PNG or WebP</small></span></button>
                  <button type="button" role="menuitem" onClick={()=>{setAttachmentMenuOpen(false);fileInputRef.current?.click();}}><FileText size={19}/><span>Files<small>TXT, Markdown or CSV</small></span></button>
                  <small>Up to 2 attachments per message</small>
                </div> : null}
                </div>
                <AiSetupSelector composer disabled={loading || Boolean(loadingThread)} onChanged={startThreadForSetup} onExternalChanged={startThreadForSetup}/>
                <button
                  className="composer-send"
                  type="submit"
                  disabled={
                    (!input.trim() && !attachments.length) ||
                    preparingAttachments ||
                    loading ||
                    loadingThread === activeThread?.id
                  }
                  aria-label="Send message"
                >
                  <ArrowUp size={17} />
                </button>
              </div>
              {attachments.length ? <small className="workspace-attachment-hint">{attachments.length}/2 files · Uses 1 generation · Files are sent once and not saved in history.</small> : null}
            </form>
            <small>
              Oxyyra can make mistakes. Review important replies before using
              them.
            </small>
          </div>}
        </div>
      </section>

      {historyOpen && (
        <div
          className="workspace-history-container"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setHistoryOpen(false);
          }}
        >
          <aside
            id="workspace-history-panel"
            className="history-dialog workspace-history-panel"
            aria-label="Conversation history"
          >
            <header>
              <div>
                <span>
                  <History size={17} />
                </span>
                <div>
                  <h2>Conversation history</h2>
                  <p>Pick up where you left off.</p>
                </div>
              </div>
              <button
                aria-label="Close history"
                onClick={() => setHistoryOpen(false)}
              >
                <X size={17} />
              </button>
            </header>

            <div className="history-controls">
              <label>
                <Search size={15} />
                <input
                  ref={historySearchRef}
                  value={historyQuery}
                  onChange={(event) => setHistoryQuery(event.target.value)}
                  placeholder="Search conversations"
                />
              </label>
              <div>
                <button
                  className={!showArchived ? "active" : ""}
                  onClick={() => setShowArchived(false)}
                >
                  Current
                </button>
                <button
                  className={showArchived ? "active" : ""}
                  onClick={() => setShowArchived(true)}
                >
                  Archived
                </button>
              </div>
            </div>

            <div className="history-list">
              {historyThreads.length === 0 ? (
                <div className="history-empty">
                  <MessageSquareText size={22} />
                  <strong>No conversations found</strong>
                  <span>
                    {historyQuery
                      ? "Try a different search."
                      : showArchived
                        ? "Archived conversations will appear here."
                        : "Start a new chat to create your first conversation."}
                  </span>
                </div>
              ) : (
                historyThreads.map((thread) => (
                  <article key={thread.id}>
                    {renamingId === thread.id ? (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          void renameThread(thread);
                        }}
                      >
                        <input
                          value={renameValue}
                          onChange={(event) =>
                            setRenameValue(event.target.value)
                          }
                          maxLength={160}
                          autoFocus
                        />
                        <button type="submit" aria-label="Save name">
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel rename"
                          onClick={() => setRenamingId("")}
                        >
                          <X size={14} />
                        </button>
                      </form>
                    ) : (
                      <button
                        className="history-conversation"
                        aria-current={activeThread?.id===thread.id?"true":undefined}
                        onClick={() => openThread(thread)}
                      >
                        <strong>{thread.title}</strong>
                      </button>
                    )}
                    {renamingId !== thread.id && <HistoryActions
                      title={thread.title}
                      archived={Boolean(thread.archivedAt)}
                      onRename={() => {
                          setRenamingId(thread.id);
                          setRenameValue(thread.title);
                      }}
                      onArchive={() => void setArchived(thread, !thread.archivedAt)}
                      onDelete={() => void deleteThread(thread)}
                    />}
                  </article>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
