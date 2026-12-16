import {
  ArrowDownToLine,
  Check,
  ChevronDown,
  CircleAlert,
  Gauge,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  MessageSquareText,
  Pause,
  Play,
  RefreshCw,
  SendHorizontal,
  Settings,
  ShieldCheck,
  Sparkles,
  WandSparkles,
  Zap,
} from "lucide-react";
import {
  createMockSuggestions,
  type DetectedConversation,
  type ExtensionMessage,
  type GenerateRepliesResponse,
  type MonitoringMode,
  type ReplySuggestion,
  type AiCreditBalance,
} from "@oxyyra/shared";
import {FunctionsHttpError,type User} from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getDashboardUrl,
  getSupabaseClient,
} from "../../lib/supabase";
import { getDeviceHeaders } from "../../lib/device";
import { updateExtensionConnection } from "../../lib/connection";
import SetupSelector from "../../../dashboard/app/setup-selector";
import SettingsSelect from "../../../dashboard/app/settings/settings-select";
import ReplyEditor from './ReplyEditor';
import InsertionSettings from './InsertionSettings';
import { inspectActivePage, type InspectionReport } from "../../lib/page-inspection";
import { contextMessages, freshGenerationConversation, generationRequest } from "../../lib/conversation-context";
import type { FlexibleOptions } from "../../lib/flexible-chat";
import UpdateNotice from "./UpdateNotice";
import PageAccessCard from './PageAccessCard';
import {accessFailure,PageAccessError,pageOrigin,type AccessTarget} from '../../lib/page-access';

const MODE_KEY = "oxyyra:monitoringMode";
const PAUSED_KEY = "oxyyra:paused";

const useMockSuggestions =
  (import.meta.env as Record<string, string | undefined>)
    .WXT_PUBLIC_USE_MOCK_SUGGESTIONS === "true";

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [conversation, setConversation] =
    useState<DetectedConversation | null>(null);
  const [suggestions, setSuggestions] = useState<ReplySuggestion[]>([]);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [mode, setMode] = useState<MonitoringMode>("auto");
  const [paused, setPaused] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [insertedId, setInsertedId] = useState<string | null>(null);
  const [insertingId,setInsertingId]=useState<string|null>(null);
  const [error, setError] = useState<string | null>(null);
  const [credits,setCredits]=useState<AiCreditBalance|null>(null);
  const [subscriptionOpen,setSubscriptionOpen]=useState(false);
  const [inspection, setInspection] = useState<InspectionReport | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [inspectionError, setInspectionError] = useState<string | null>(null);
  const [accessIssue,setAccessIssue]=useState<PageAccessError|null>(null);
  const accessTab=useRef<{id?:number;origin:string|null}>({origin:null});
  const [drawingTarget,setDrawingTarget]=useState<AccessTarget>({});
  const inspectionSequence=useRef(0);
  const [flexibleEnabled,setFlexibleEnabled]=useState(false);
  const readerChoice=useRef<'automatic'|'selected'>('automatic');
  const [flexibleBusy,setFlexibleBusy]=useState(false);
  const [toolsOpen,setToolsOpen]=useState(false);
  const [contextOpen,setContextOpen]=useState(false);
  const [inspectOpen,setInspectOpen]=useState(false);
  const [flexibleOptions,setFlexibleOptions]=useState<FlexibleOptions>({customerSide:"unknown",newestFirst:false});
  const manualGeneration=mode==="manual"||conversation?.platform==="flexible-chat";
  const [copiedId,setCopiedId]=useState<string|null>(null);
  const trialEnded=useRef(false);
  const generatedMessageIdRef = useRef<string | null>(null);
  const originalSuggestionsRef = useRef<Record<string, string>>({});
  const currentConversation = useRef<DetectedConversation | null>(null);
  const panelShell=useRef<HTMLElement>(null);
  const syncSequence = useRef(0);
  const inFlightGenerations = useRef(new Set<string>());
  const updateConversation = useCallback((next: DetectedConversation | null) => {
    const previous = currentConversation.current;
    if (previous?.conversationId !== next?.conversationId || previous?.messageId !== next?.messageId) {
      setSuggestions([]);
      setGenerationId(null);
      setInsertedId(null);
      generatedMessageIdRef.current = null;
    }
    if(next&&previous?.conversationId!==next.conversationId){setContextOpen(false);setInspectOpen(false);}
    currentConversation.current = next;
    setConversation(next);
  }, []);

  const syncActiveConversation = useCallback(async () => {
    const sequence = ++syncSequence.current;
    const [activeTab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    const origin=pageOrigin(activeTab?.url);
    if(accessTab.current.id!==activeTab?.id||accessTab.current.origin!==origin){
      accessTab.current={id:activeTab?.id,origin};readerChoice.current='automatic';inspectionSequence.current++;setInspecting(false);setAccessIssue(null);setInspectionError(null);setInspection(null);
      setDrawingTarget({id:activeTab?.id,...(origin?{url:origin}:{})});
    }
    const supportedPage =
      activeTab?.url?.startsWith("https://web.whatsapp.com/") ||
      activeTab?.url?.startsWith("https://agents.moderationinterface.com/chat/") ||
      activeTab?.url?.startsWith("http://localhost:5174/");

    const ordinaryPage=Boolean(activeTab?.url && /^https?:\/\//.test(activeTab.url));
    if (!activeTab?.id || (!supportedPage&&!ordinaryPage)) {
      setFlexibleEnabled(false);
      updateConversation(null);
      setSuggestions([]);
      generatedMessageIdRef.current = null;
      setError("No chat reader is connected to this tab. Inspect this chat can scan normal website structure even when there is no chat.");
      return;
    }

    const requestConversation = async () =>
      (await chrome.tabs.sendMessage(activeTab.id!, {
        type: "OXYYRA_GET_ACTIVE_CONVERSATION",
      } satisfies ExtensionMessage)) as {
        ok: boolean;
        conversation: DetectedConversation | null;
        diagnostics?: {
          platform: string;
          rootFound: boolean;
          messageNodes: number;
          incomingNodes: number;
          outgoingNodes: number;
          enabled?: boolean;
          fallbackAvailable?: boolean;
        };
      };

    try {
      let result: Awaited<ReturnType<typeof requestConversation>>;
      try {
        result = await requestConversation();
      } catch {
        if(!supportedPage){
          if(sequence!==syncSequence.current)return;
          updateConversation(null);setFlexibleEnabled(false);
          setError("No automatic reader here. Choose Manual to draw a message.");return;
        }
        await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          files: ["content-scripts/content.js"],
        });
        await wait(300);
        result = await requestConversation();
      }

      const [stillActive] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (sequence !== syncSequence.current || stillActive?.id !== activeTab.id) return;
      setFlexibleEnabled(result.diagnostics?.enabled===true);
      readerChoice.current=result.diagnostics?.enabled===true?'selected':'automatic';

      if (result?.conversation) {
        updateConversation(result.conversation);
        setError(null);
        return;
      }

      updateConversation(null);
      setSuggestions([]);
      generatedMessageIdRef.current = null;
      if (
        result?.diagnostics
      ) {
        const diagnostics = result.diagnostics;
        setError(
          `${result.diagnostics.platform === "flexible-chat" ? "Flexible reader" : result.diagnostics.platform === "chattool" ? "ChatTool" : "WhatsApp"} connected — conversation pane: ${
            diagnostics.rootFound ? "found" : "not found"
          }, messages: ${diagnostics.messageNodes}, incoming: ${
            diagnostics.incomingNodes
          }, outgoing: ${diagnostics.outgoingNodes}.`,
        );
      } else {
        setError("Open a conversation containing an incoming text message.");
      }
    } catch (connectionError) {
      if (sequence !== syncSequence.current) return;
      console.error("Unable to connect Oxyyra to the active chat tab",{code:accessFailure(connectionError,activeTab).code});
      updateConversation(null);
      setSuggestions([]);
      generatedMessageIdRef.current = null;
      setError(
        activeTab.url?.startsWith("https://web.whatsapp.com/")
          ? "Chrome has not connected Oxyyra to WhatsApp Web. In the extension details, set Site access to Allow, then reopen the side panel."
          : "The page connection failed. Inspect this chat to check access and request permission for this website. Browser-protected pages and inaccessible frames cannot be read.",
      );
    }
  }, [updateConversation]);

  async function configureFlexible(action:"enable"|"configure"|"pick"|"disable",options=flexibleOptions) {
    setFlexibleBusy(true);setError(null);
    syncSequence.current++;
    readerChoice.current=action==='disable'?'automatic':'selected';setFlexibleEnabled(action!=='disable');
    if(action==='disable'||action==='pick'||action==='enable')updateConversation(null);
    let target:chrome.tabs.Tab|undefined;
    try {
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
      target=tab;
      if(tab?.id===undefined)throw new PageAccessError('INSPECT_TAB_CHANGED');
      if(!tab.url)throw new PageAccessError('INSPECT_PERMISSION',{id:tab.id});
      if(!pageOrigin(tab.url))throw new PageAccessError('INSPECT_RESTRICTED',{id:tab.id});
      const request=()=>chrome.tabs.sendMessage(tab.id!,{type:"OXYYRA_FLEXIBLE_SETUP",payload:{action,...options}});
      let response;
      try {response=await request();} catch {
        if(action!=="enable"&&action!=="pick")throw Error("reader_unavailable");
        await chrome.scripting.executeScript({target:{tabId:tab.id},files:["content-scripts/content.js"]});
        response=await request();
      }
      const [active]=await chrome.tabs.query({active:true,currentWindow:true});
      if(active?.id!==tab.id||active.url!==tab.url){await syncActiveConversation();return;}
      if(!response?.ok)throw Error("reader_unavailable");
      setFlexibleEnabled(response.diagnostics?.enabled===true);
      setFlexibleOptions(options);
      await syncActiveConversation();
      if(action!=='configure')setToolsOpen(false);
    } catch (cause) {
      const issue=accessFailure(cause,target);setAccessIssue(issue);
      setToolsOpen(true);setInspectOpen(true);
      setError(issue.message);
    } finally {setFlexibleBusy(false);}
  }

  const inspectChat = async () => {
    const sequence=++inspectionSequence.current;
    setInspecting(true);
    setInspection(null);
    setInspectionError(null);
    setAccessIssue(null);
    try {const report=await inspectActivePage();if(sequence!==inspectionSequence.current)return;setInspection(report);}
    catch (cause) {if(sequence!==inspectionSequence.current)return;const issue=accessFailure(cause);setAccessIssue(issue);setInspectionError(issue.message);setToolsOpen(true);setInspectOpen(true);}
    finally {if(sequence===inspectionSequence.current)setInspecting(false);}
  };

  const downloadInspection = () => {
    if (!inspection) return;
    const blob = new Blob([JSON.stringify(inspection, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `oxyyra-inspection-${inspection.inspectedAt.replace(/[:.]/g, "-")}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const renderReaderControl=(inSettings=false)=>(
    <div className="reader-control">
      <SettingsSelect key={`reader:${inSettings}:${toolsOpen}`} label="Chat reader" value={flexibleEnabled?'manual':'auto'} onChange={value=>void configureFlexible(value==='manual'?'pick':'disable')} disabled={flexibleBusy||generating} menuClassName="extension-options" menuWidth={240}>
        <option value="auto" data-detail="Detect supported conversations">Automatic reader</option>
        <option value="manual" data-detail="Draw around the message you want">Manual selection</option>
      </SettingsSelect>
      <button type="button" className="tool-button" aria-label="Draw chat area" title="Draw a message area" disabled={flexibleBusy||generating} onClick={()=>void configureFlexible('pick')}><WandSparkles size={16}/></button>
      {!inSettings&&<button type="button" className="tool-button" aria-label={paused?'Resume monitoring':'Pause monitoring'} title={paused?'Resume monitoring':'Pause monitoring'} onClick={()=>togglePaused()}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
    </div>
  );
  const drawingAccess=(<PageAccessCard key={`${drawingTarget.id}:${drawingTarget.url??''}`} variant="drawing" issue={new PageAccessError('INSPECT_PERMISSION',drawingTarget)} onRetry={async()=>{}}/>);
  const readerControls = (
    <section className="preferences-group chat-reader-card" aria-label="Chat reader options">
      <div className="flexible-reader-controls">
        <div className="preferences-heading"><MessageSquareText size={15}/><h2>Chat source</h2></div>
        <div className="setting-row"><span>Reader</span>{renderReaderControl(true)}</div>
        {flexibleBusy&&<p className="reader-hint">Draw around the message. Esc cancels.</p>}
        <div className="setting-row"><span>Customer messages</span><SettingsSelect key={`side:${toolsOpen}`} label="Customer message side" value={flexibleOptions.customerSide} disabled={!flexibleEnabled||flexibleBusy||generating} onChange={value=>void configureFlexible('configure',{...flexibleOptions,customerSide:value as FlexibleOptions['customerSide']})} menuClassName="extension-options"><option value="unknown">Not specified</option><option value="left">Left side</option><option value="right">Right side</option></SettingsSelect></div>
        <div className="setting-row"><span>Message order</span><SettingsSelect key={`order:${toolsOpen}`} label="Chat message order" value={flexibleOptions.newestFirst?'newest':'oldest'} disabled={!flexibleEnabled||flexibleBusy||generating} onChange={value=>void configureFlexible('configure',{...flexibleOptions,newestFirst:value==='newest'})} menuClassName="extension-options"><option value="oldest">Oldest first</option><option value="newest">Newest first</option></SettingsSelect></div>
        <p className="reader-hint">{flexibleEnabled?'The last selected message is your reply target.':'Choose Manual to select a message yourself.'}</p>
      </div>
    </section>
  );
  const inspectionPanel = (
    <details className="inspection-disclosure" open={inspectOpen} onToggle={event=>setInspectOpen(event.currentTarget.open)}>
      <summary>Website access & diagnostics <ChevronDown size={14}/></summary>
    <section className="inspection-card" aria-label="Chat page inspection">
      <button type="button" className="inspect-button" onClick={inspectChat} disabled={inspecting}>
        {inspecting ? <LoaderCircle size={14} className="spin" /> : <MessageSquareText size={14} />}
        {inspecting ? "Inspecting page…" : "Inspect this chat"}
      </button>
      <p>Checks page structure locally. The report excludes message text, input values and login details.</p>
      <div aria-live="polite">
        {inspectionError && <p className="inspection-error" role="alert">{inspectionError}</p>}
        {accessIssue&&accessIssue.code!=='INSPECT_PERMISSION'&&<PageAccessCard key={`${accessIssue.code}:${accessIssue.target.id}:${accessIssue.target.url??''}`} issue={accessIssue} onRetry={inspectChat}/>}
        {inspection && <>
          <strong>Inspected: {inspection.page.site}</strong>
          <p>{inspection.page.readerConfigured
            ? "A reader is configured for this site. This scan checks page structure; it does not confirm message detection."
            : "Page access works. Use Draw chat area to select a conversation. A structure scan alone does not confirm that messages can be read."}</p>
          <ul>
            <li>{inspection.page.counts.visibleEditors} visible input boxes</li>
            <li>{inspection.page.counts.candidates} possible chat elements</li>
            <li>{inspection.page.counts.frames} embedded frames; {inspection.page.counts.inaccessibleFrames} inaccessible</li>
          </ul>
          {inspection.page.truncated && <p>Large page: the scan reached its limit. Results are partial.</p>}
          {inspection.page.reader && <p>Reader check: {inspection.page.reader.incomingNodes} customer texts,
            {" "}{inspection.page.reader.outgoingNodes} moderator texts.
            {inspection.page.reader.sessionFound === false ? " Session number not recognized." : ""}
            {inspection.page.reader.composerFound === false ? " Reply box not recognized; insertion is disabled." : ""}</p>}
          {inspection.page.chattoolStructure && inspection.page.reader?.messageNodes === 0 && <p>
            No messages recognised — structure check: {inspection.page.chattoolStructure.expectedSelectorCounts.rows} expected rows,
            {" "}{inspection.page.chattoolStructure.expectedSelectorCounts.panels} panels,
            {" "}{inspection.page.chattoolStructure.expectedSelectorCounts.bodies} text bodies,
            {" "}{inspection.page.chattoolStructure.expectedSelectorCounts.badgeIcons} badge icons.
            {" "}Download this report to check for an empty timeline or layout mismatch. Message reading is not yet confirmed.
          </p>}
          <button type="button" onClick={downloadInspection}>Download inspection report</button>
          <details><summary>Preview report</summary><pre>{JSON.stringify(inspection, null, 2)}</pre></details>
        </>}
      </div>
    </section>
    </details>
  );

  const generate = useCallback(async (target: DetectedConversation | null) => {
    if (!target || !authUser) return;
    const key = `${authUser.id}:${target.conversationId}:${target.messageId}`;
    if (inFlightGenerations.current.has(key)) return;
    inFlightGenerations.current.add(key);
    setGenerating(true);
    // Keep the last useful reply visible if this attempt hits an access limit.
    setError(null);

    try {
      target = await freshGenerationConversation(target);
      if (currentConversation.current?.conversationId !== target.conversationId
        || currentConversation.current?.messageId !== target.messageId) return;
      updateConversation(target);
      if (useMockSuggestions) {
        const mockSuggestions = createMockSuggestions(target);
        setSuggestions(mockSuggestions);
        setInsertedId(null);
        originalSuggestionsRef.current = Object.fromEntries(
          mockSuggestions.map((suggestion) => [
            suggestion.id,
            suggestion.text,
          ]),
        );
        generatedMessageIdRef.current = target.messageId;
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error("supabase_not_configured");
      }

      const body = generationRequest(target);
      const { data, error: functionError } =
        await supabase.functions.invoke<GenerateRepliesResponse>(
          "generate-replies",
          { body, headers: await getDeviceHeaders() },
        );

      if (currentConversation.current?.conversationId !== target.conversationId
        || currentConversation.current?.messageId !== target.messageId) return;

      let serverError =
        data && "error" in (data as unknown as Record<string, unknown>)
          ? String((data as unknown as Record<string, unknown>).error)
          : "";
      if(!serverError&&functionError instanceof FunctionsHttpError){
        const body=await (functionError.context as Response).clone().json().catch(()=>null);
        serverError=body?.error??"";
      }
      if (
        functionError ||
        !data ||
        !Array.isArray(data.suggestions) ||
        data.suggestions.length < 1 || data.suggestions.length > 3
      ) {
        throw new Error(serverError || "generation_failed");
      }

      setSuggestions(data.suggestions);
      setInsertedId(null);
      if(data.credits){setCredits(data.credits);if(data.credits.kind==="free"&&data.credits.used>=3){setSubscriptionOpen(true);setPaused(true);trialEnded.current=true;}}
      setGenerationId(data.generationId);
      originalSuggestionsRef.current = Object.fromEntries(
        data.suggestions.map((suggestion) => [
          suggestion.id,
          suggestion.text,
        ]),
      );
      generatedMessageIdRef.current = target.messageId;
    } catch (generationError) {
      if (currentConversation.current?.conversationId !== target.conversationId
        || currentConversation.current?.messageId !== target.messageId) return;
      if(generationError instanceof Error&&["free_credits_exhausted","active_subscription_required","quota_exceeded"].includes(generationError.message)){setSubscriptionOpen(true);setPaused(true);}
      console.error("Reply generation failed", generationError);
      setError(
        generationError instanceof Error &&
          generationError.message === "free_credits_exhausted"
          ? "Your free generations are complete. Choose a subscription to keep going across all tools."
          : generationError instanceof Error && generationError.message === "active_subscription_required"
          ? "Choose a subscription to continue generating replies."
          : generationError instanceof Error && generationError.message === "generation_in_progress"
          ? "Your last free reply is still generating. Please wait."
          : generationError instanceof Error && generationError.message === "chat_context_changed"
          ? "The conversation changed. Scan the current tab and generate a fresh reply."
          : generationError instanceof Error && generationError.message === "chat_context_unavailable"
          ? "Chat context could not be refreshed. Keep the conversation open, refresh ChatTool if needed, then scan the current tab."
          : generationError instanceof Error && generationError.message === "quota_exceeded"
          ? "This workspace has reached its monthly AI action limit. Open Billing in Oxyyra to review or upgrade the plan."
          : generationError instanceof Error &&
              generationError.message === "device_limit_reached"
            ? "This account has reached its active device limit. Ask the workspace owner to remove an old device."
            : "Oxyyra could not generate replies. Check that the AI function is deployed and configured, then try again.",
      );
    } finally {
      inFlightGenerations.current.delete(key);
      setGenerating(inFlightGenerations.current.size > 0);
    }
  }, [authUser, updateConversation]);

  useEffect(()=>{
    setCredits(null);setSubscriptionOpen(false);trialEnded.current=false;
    if(!authUser)return;let disposed=false;
    const load=async()=>{
      const client=getSupabaseClient();if(!client)return;
      const {data,error}=await client.functions.invoke<AiCreditBalance>("credit-balance",{body:{}});
      if(disposed||error||!data)return;setCredits(data);
      if(data.kind==="free"&&data.used>=3&&!trialEnded.current){trialEnded.current=true;setSubscriptionOpen(true);setPaused(true);}
    };
    void load();const timer=window.setInterval(()=>{if(document.visibilityState!=="hidden")void load();},15000);
    return()=>{disposed=true;clearInterval(timer);};
  },[authUser?.id]);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError(
        "The extension is missing its Supabase configuration. Rebuild it with the environment values.",
      );
      setAuthReady(true);
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
      setAuthReady(true);
    });

    supabase.auth.getUser().then(({ data }) => {
      setAuthUser(data.user ?? null);
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const listener = (message: {
      type?: string;
      payload?: { accessToken?: string; refreshToken?: string };
    }) => {
      if (
        message.type !== "OXYYRA_AUTH_SESSION_UPDATED" ||
        !message.payload?.accessToken ||
        !message.payload.refreshToken
      ) {
        return;
      }

      const supabase = getSupabaseClient();
      if (!supabase) return;
      void supabase.auth
        .setSession({
          access_token: message.payload.accessToken,
          refresh_token: message.payload.refreshToken,
        })
        .then(({ data, error }) => {
          if (error || !data.user) {
            setAuthError(
              "The website connected, but the extension could not refresh its session.",
            );
            return;
          }
          setAuthUser(data.user);
          setAuthReady(true);
          setAuthError(null);
        });
    };

    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  useEffect(() => {
    if (!authUser) return;
    void updateExtensionConnection(authUser);
    const heartbeat = window.setInterval(() => {
      void updateExtensionConnection(authUser);
    }, 60_000);
    return () => window.clearInterval(heartbeat);
  }, [authUser]);

  useEffect(() => {
    chrome.storage.local
      .get([MODE_KEY, PAUSED_KEY])
      .then((stored) => {
        const savedMode = stored[MODE_KEY] as MonitoringMode | undefined;
        const savedPaused = stored[PAUSED_KEY] as boolean | undefined;

        if (savedMode) setMode(savedMode);
        if (typeof savedPaused === "boolean") setPaused(savedPaused);
      });
  }, []);

  useEffect(() => {
    if (!authUser) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase
      .from("user_preferences")
      .select("detection_mode,monitoring_paused")
      .eq("user_id", authUser.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.detection_mode === "auto" || data?.detection_mode === "manual") {
          setMode(data.detection_mode);
          chrome.storage.local.set({ [MODE_KEY]: data.detection_mode });
        }
        if (typeof data?.monitoring_paused === "boolean") {
          setPaused(data.monitoring_paused);
          chrome.storage.local.set({ [PAUSED_KEY]: data.monitoring_paused });
        }
      });
  }, [authUser]);

  useEffect(() => {
    syncActiveConversation();

    const tabActivatedListener = () => syncActiveConversation();
    const tabUpdatedListener = (
      _tabId: number,
      changeInfo: { status?: "unloaded" | "loading" | "complete" },
      tab: chrome.tabs.Tab,
    ) => {
      if (tab.active && changeInfo.status === "complete") {
        syncActiveConversation();
      }
    };
    chrome.tabs.onActivated.addListener(tabActivatedListener);
    chrome.tabs.onUpdated.addListener(tabUpdatedListener);

    return () => {
      chrome.tabs.onActivated.removeListener(tabActivatedListener);
      chrome.tabs.onUpdated.removeListener(tabUpdatedListener);
    };
  }, [syncActiveConversation]);

  useEffect(() => {
    const listener = (
      message: ExtensionMessage,
      sender: chrome.runtime.MessageSender,
    ) => {
      if (message.type !== "OXYYRA_CONVERSATION_DETECTED" && message.type !== "OXYYRA_CONVERSATION_CLEARED") return;
      chrome.tabs
        .query({ active: true, currentWindow: true })
        .then(([activeTab]) => {
          if (!activeTab?.id || activeTab.id !== sender.tab?.id) return;
          if(message.type==='OXYYRA_CONVERSATION_DETECTED'&&(message.payload.platform==='flexible-chat')!==(readerChoice.current==='selected')){void syncActiveConversation();return;}
          syncSequence.current++;
          updateConversation(message.type === "OXYYRA_CONVERSATION_DETECTED" ? message.payload : null);
          if(message.type==="OXYYRA_CONVERSATION_DETECTED"){
            const manual=message.payload.platform==="flexible-chat";
            setFlexibleEnabled(manual);
          }else{void syncActiveConversation();}
          setError(null);
        });
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, [syncActiveConversation,updateConversation]);

  useEffect(() => {
    if (
      !conversation ||
      !authUser ||
      paused ||
      mode !== "auto" ||
      readerChoice.current === 'selected' ||
      conversation.platform === "flexible-chat" ||
      generatedMessageIdRef.current === conversation.messageId
    ) {
      return;
    }
    generate(conversation);
  }, [authUser, conversation, generate, mode, paused]);

  const signOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    if (authUser) {
      await updateExtensionConnection(authUser, "disconnected");
    }
    await supabase.auth.signOut();
    setSuggestions([]);
    setGenerationId(null);
    originalSuggestionsRef.current = {};
    setInsertedId(null);
    generatedMessageIdRef.current = null;
  };

  const openDashboard = (path: string) => {
    chrome.tabs.create({ url: getDashboardUrl(path) });
  };

  const setMonitoringMode = (nextMode: MonitoringMode) => {
    setMode(nextMode);
    chrome.storage.local.set({ [MODE_KEY]: nextMode });
    const supabase = getSupabaseClient();
    if (supabase && authUser) {
      void supabase.from("user_preferences").upsert(
        {
          user_id: authUser.id,
          detection_mode: nextMode,
        },
        { onConflict: "user_id" },
      );
    }
  };

  const togglePaused = () => {
    const nextPaused = !paused;
    setPaused(nextPaused);
    chrome.storage.local.set({ [PAUSED_KEY]: nextPaused });
    const supabase = getSupabaseClient();
    if (supabase && authUser) {
      void supabase.from("user_preferences").upsert(
        {
          user_id: authUser.id,
          monitoring_paused: nextPaused,
        },
        { onConflict: "user_id" },
      );
    }
  };

  const insertSuggestion = async (suggestion: ReplySuggestion) => {
    if (!conversation||insertingId) return;
    setInsertingId(suggestion.id);
    setError(null);
    try {
    const [activeTab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!activeTab?.id) {
      setInsertingId(null);
      setError("Open the connected chat tab before inserting a reply.");
      return;
    }

    const message: ExtensionMessage = {
      type: "OXYYRA_INSERT_REPLY",
      payload: {
        conversationId: conversation.conversationId,
        messageId: conversation.messageId,
        text: suggestion.text,
      },
    };

      const response = (await chrome.tabs.sendMessage(
        activeTab.id,
        message,
      )) as { ok: boolean; reason?: string };

      if (!response?.ok) {
        setError(
          response?.reason === "conversation_changed"
            ? "Conversation changed. Generate a fresh reply before inserting."
            : response?.reason==='draft_exists'?'The reply field already has a draft. Clear it yourself before inserting.'
            : response?.reason==='cancelled'?'Insertion cancelled. Your reply is still here.'
            : response?.reason==='insertion_busy'?'Another reply is being inserted. Please wait.'
            : response?.reason==='insert_blocked'?'Typing stopped. The site may have rejected input or the field changed. Check the field before trying again; any partial text was left untouched.'
            : 'No supported reply field was found. Select your reply text to enter it manually.',
        );
        return;
      }
      setInsertedId(suggestion.id);

      const supabase = getSupabaseClient();
      if (supabase && authUser && generationId) {
        const { data: membership } = await supabase
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", authUser.id)
          .eq("status", "active")
          .limit(1)
          .maybeSingle();

        if (membership?.organization_id) {
          const { error: feedbackError } = await supabase
            .from("moderator_feedback")
            .insert({
              organization_id: membership.organization_id,
              generation_id: generationId,
              suggestion_id: suggestion.id,
              moderator_id: authUser.id,
              action: "inserted",
              original_suggestion:
                originalSuggestionsRef.current[suggestion.id] ??
                suggestion.text,
              final_reply: suggestion.text,
            });
          if (feedbackError) {
            console.warn("Oxyyra could not record inserted reply", feedbackError);
          }
        }
      }
    } catch {
      setError(
        "Oxyyra lost its connection to this page. Refresh the chat website and try again.",
      );
    } finally {setInsertingId(null);}
  };

  const transformSuggestions = (action: "shorter" | "playful" | "direct") => {
    setSuggestions((current) =>
      current.map((suggestion) => {
        if (action === "shorter") {
          const sentence =
            suggestion.text.split(/(?<=[.!?])\s/)[0] ?? suggestion.text;
          return { ...suggestion, text: sentence };
        }
        if (action === "playful") {
          return {
            ...suggestion,
            text: `${suggestion.text.replace(/[.!]$/, "")} ✨`,
          };
        }
        return {
          ...suggestion,
          text: suggestion.text
            .replace("Absolutely — ", "")
            .replace("Thanks for sharing that with me. ", ""),
        };
      }),
    );
  };

  const contextPanel=(
      <details className="conversation-context panel-disclosure context-disclosure" open={contextOpen} onToggle={event=>setContextOpen(event.currentTarget.open)}>
        <summary>Chat context <span>{conversation?`${contextMessages(conversation).length} ${contextMessages(conversation).length===1?'message':'messages'} · Review`:'Not connected'}</span><ChevronDown size={15}/></summary>
        <div className="context-disclosure-body">
        <div className="section-label"><span>ACTIVE CONVERSATION</span><b>{conversation ? "Synced" : "Waiting"}</b></div>
        {conversation ? <>
            <div className="active-person">
              <span>{conversation.conversationLabel.slice(0, 2).toUpperCase()}</span>
              <div><strong>{conversation.conversationLabel}</strong><small>{conversation.conversationId}</small></div>
            </div>
            <div className="latest-message"><MessageSquareText size={14}/><div>
              <span>{conversation.platform==='flexible-chat'?'Reply target':'Latest customer message'}</span><p>{conversation.latestCustomerMessage}</p>
            </div></div>
            <details className="context-history" open>
              <summary>{contextMessages(conversation).length} {contextMessages(conversation).length === 1 ? "message" : "messages"} in AI context <span>View conversation</span></summary>
              <p>{conversation.platform==='flexible-chat'?'Oldest to newest · the last selected message is the reply target; earlier text is context.':'Oldest to newest · up to 8 loaded text messages, including the latest incoming message.'}</p>
              <ol>{contextMessages(conversation).map(message=><li key={message.id}>
                <strong>{conversation.platform==='flexible-chat'&&message.id===contextMessages(conversation).at(-1)?.id?'Reply target':'speakerUnknown' in message&&message.speakerUnknown===true?'Context · speaker unknown':message.author==='customer'?'Customer':'You / moderator'}</strong><p>{message.text}</p>
              </li>)}</ol>
            </details>
            {contextMessages(conversation).length<6&&<p className="context-availability">{conversation.platform==='flexible-chat'?'Earlier context is optional. Only text inside your box is used.':<>Using all recognised text currently loaded. If older messages are available, open/load them in {conversation.platform==='chattool'?'ChatTool':'the chat page'}, then generate again. Unloaded history cannot be read.</>}</p>}
          </>:<div className="empty-context"><MessageSquareText size={21}/><p>Open a chat or draw a message.</p><button type="button" onClick={syncActiveConversation}>Scan current tab</button></div>}
        </div>
      </details>
  );

  if (!authReady) {
    return (
      <main className="auth-shell">
        <div className="auth-loading">
          <LoaderCircle className="spin" size={24} />
          <strong>Connecting to Oxyyra</strong>
          <span>Checking your saved session...</span>
        </div>
      </main>
    );
  }

  if (!authUser) {
    return (
      <main className="auth-shell">
        <header className="auth-header">
          <div className="panel-brand">
            <img className="brand-mark" src="/icon/48.png" alt="" />
            <div>
              <strong>Oxyyra Chat</strong>
              <span>Moderator assistant</span>
            </div>
          </div>
        </header>

        <UpdateNotice />
        <section className="extension-auth-card">
          <span className="auth-lock">
            <LockKeyhole size={20} />
          </span>
          <p className="auth-eyebrow">THREE FREE GENERATIONS</p>
          <h1>Connect your Oxyyra account</h1>
          <p>
            Continue on chat.oxyyra.com. If you are already signed in there,
            the extension connects instantly—no password is entered here.
          </p>

          {authError && (
            <div className="auth-error">
              <CircleAlert size={14} />
              <span>{authError}</span>
            </div>
          )}

          <button
            className="extension-signin"
            type="button"
            onClick={() => openDashboard("/extension/connect")}
          >
            Continue on Oxyyra <ArrowDownToLine size={14} />
          </button>

          <button
            className="auth-text-button"
            type="button"
            onClick={() => openDashboard("/download")}
          >
            Why does Oxyyra connect this way?
          </button>
        </section>

        <details className="panel-disclosure tools-disclosure" open={toolsOpen} onToggle={event=>setToolsOpen(event.currentTarget.open)}>
          <summary>Chat tools <span>Reader & access</span><ChevronDown size={15}/></summary>
          {readerControls}{drawingAccess}{inspectionPanel}
        </details>
        <footer className="auth-footer">
          <span>Don’t have an account?</span>
          <button type="button" onClick={() => openDashboard("/signup")}>
            Create one on the dashboard
          </button>
        </footer>
      </main>
    );
  }

  return (
    <main className="panel-shell" ref={panelShell}>
      <header className="panel-header">
        <div className="panel-brand">
          <img className="brand-mark" src="/icon/48.png" alt="" />
          <div><strong>Oxyyra</strong><span>REPLY ASSISTANT</span></div>
        </div>
        <div className="panel-header-actions">
          {credits&&<button className="credits-strip credits-compact" onClick={()=>setSubscriptionOpen(true)}><Sparkles size={11}/>{credits.unlimited?"Unlimited":`${credits.remaining} credits`}</button>}
          <button className="icon-button" aria-label="Extension settings" aria-controls="extension-settings-panel" aria-expanded={toolsOpen} title={toolsOpen?'Return to replies':'Open settings'} onClick={()=>{setToolsOpen(value=>!value);panelShell.current?.scrollTo({top:0});}}><Settings size={16}/></button>
        </div>
      </header>

      {subscriptionOpen&&<div className="subscription-backdrop"><section className="subscription-popup" role="dialog" aria-modal="true" aria-labelledby="extension-subscribe-title"><button className="subscription-close" aria-label="Close subscription prompt" onClick={()=>setSubscriptionOpen(false)}>×</button><h2 id="extension-subscribe-title">{credits?.kind==="free"&&credits.used>=3?"Your free replies are complete.":"Keep the conversation going."}</h2><p>Your last reply ideas stay available. Choose your subscription securely on the Oxyyra website.</p><button className="extension-signin" onClick={()=>openDashboard("/billing?subscribe=1")}>Choose a subscription ↗</button></section></div>}

      <section className="connection-strip" data-ready={Boolean(conversation)} data-paused={paused}>
        <span><i /> {paused?'Monitoring paused':conversation?'Context connected':'Waiting for a conversation'}</span>
        <b>
          {conversation?.platform === "whatsapp-web"
            ? "WhatsApp Web"
            : conversation?.platform === "chattool"
              ? "ChatTool"
            : conversation?.platform === "fake-chat"
              ? "Test inbox"
            : conversation?.platform === "flexible-chat"
              ? "Drawn area"
              : "Waiting for chat"}
        </b>
      </section>

      <UpdateNotice />
      <section className="tools-view settings-drawer" id="extension-settings-panel" hidden={!toolsOpen} aria-label="Extension settings">
      <div className="drawer-heading"><span>PREFERENCES</span><h1 className="extension-settings-title">Make it yours.</h1><p>A little control. A better flow.</p></div>
      {readerControls}
      {drawingAccess}
      <section className="preferences-group monitor-card">
        <div className="preferences-heading"><Zap size={15}/><h2>Reply generation</h2></div>
        <div className="setting-row"><span>Generate</span><SettingsSelect key={`generation:${toolsOpen}`} label="Generation mode" value={conversation?.platform==='flexible-chat'?'manual':mode} disabled={generating} onChange={value=>setMonitoringMode(value as MonitoringMode)} menuClassName="extension-options"><option value="manual">On click</option><option value="auto" disabled={conversation?.platform==='flexible-chat'} data-detail={conversation?.platform==='flexible-chat'?'Manual selections use on-click generation':undefined}>Automatically</option></SettingsSelect></div>
        <div className="setting-row"><span>Monitoring</span><button type="button" className="status-toggle" onClick={togglePaused} aria-label={paused?'Resume monitoring':'Pause monitoring'}><i data-paused={paused}/>{paused?'Paused':'Running'}{paused?<Play size={12}/>:<Pause size={12}/>}</button></div>
      </section>

      <InsertionSettings key={`insertion:${toolsOpen}`} disabled={Boolean(insertingId)}/>
      <section className="preferences-group plugin-group"><div className="preferences-heading"><Sparkles size={15}/><h2>Your AI plugin</h2></div>
      {getSupabaseClient()&&<SetupSelector client={getSupabaseClient()!} disabled={generating} onChanged={()=>{
        generatedMessageIdRef.current=null;
        setSuggestions([]);setError("Setup changed. Generate new replies with this setup.");
      }}/>}
      </section>
      {inspectionPanel}
      <section className="preferences-group account-group"><div className="account-identity"><span>{authUser.email?.slice(0,1).toUpperCase()??'O'}</span><div><strong>Your account</strong><small>{authUser.email}</small></div></div><div className="account-actions"><button type="button" onClick={()=>openDashboard('/settings')}>Manage account <ArrowDownToLine size={12}/></button><button type="button" onClick={signOut}><LogOut size={12}/>Sign out</button></div></section>
      </section>
      <div className="replies-view" hidden={toolsOpen}>
      <div className="reader-quick-controls">{renderReaderControl()}{!conversation&&drawingAccess}</div>
      {conversation?.platform==='flexible-chat'&&<div className="reply-target-preview"><span>Replying to</span><p>{conversation.latestCustomerMessage}</p></div>}
      <div className="generation-focus">

      <section className="suggestion-section">
        <div className="section-heading">
          <div>
            <span className="ai-icon"><Sparkles size={15} /></span>
            <div><strong>Reply ideas</strong><small>{suggestions.length?`${suggestions.length} ${suggestions.length===1?'idea':'ideas'} · ready for your touch`:'A little more you, in every reply.'}</small></div>
          </div>
          <button
            className="regenerate"
            disabled={!conversation || generating || paused}
            onClick={() => generate(conversation)}
            title="Regenerate"
          >
            <RefreshCw size={14} className={generating ? "spin" : ""} />
          </button>
        </div>

        {error && (
          <div className="error-card">
            <CircleAlert size={15} /><span>{error}</span>
          </div>
        )}

        {generating && (
          <div className="generation-state">
            <div className="thinking-orb"><img src="/icon/48.png" alt=""/></div>
            <strong>Shaping your reply…</strong>
            <span>Keeping your voice in the conversation.</span>
            <i><b /></i>
          </div>
        )}

        {!generating && suggestions.length === 0 && (
          <div className="no-suggestions">
            <span className="empty-symbol"><WandSparkles size={25}/></span>
            <span className="empty-eyebrow">YOUR WORDS. A LITTLE SHARPER.</span>
            <strong>{conversation?'Your next reply.':'Open a conversation.'}</strong>
            <span>{conversation?'A reply in your voice, ready to make your own.':'Choose a reader or draw around a message.'}</span>
              <button disabled={!conversation || paused} onClick={() => generate(conversation)}>
                <Sparkles size={15} /> Generate replies <SendHorizontal size={14}/>
              </button>
            <small>{paused?'Monitoring is paused. Resume when ready.':manualGeneration?'Only when you ask.':'Automatic mode follows new messages.'}</small>
          </div>
        )}

        <div className="suggestions">
          {suggestions.map((suggestion, index) => (
            <article className={insertedId === suggestion.id ? "inserted" : ""} key={suggestion.id}>
              <header>
                <span><i>{index + 1}</i>{suggestion.label}</span>
                <b>{suggestion.tone}</b>
              </header>
              <ReplyEditor
                label={`Suggestion ${index + 1}`}
                value={suggestion.text}
                onChange={(value) =>
                  setSuggestions((current) =>
                    current.map((item) =>
                      item.id === suggestion.id
                        ? { ...item, text:value }
                        : item,
                    ),
                  )
                }
              />
              <div className="reply-actions"><button className="copy-reply" onClick={async()=>{
                try{await navigator.clipboard.writeText(suggestion.text);setCopiedId(suggestion.id);}
                catch{setError("Clipboard access was blocked. Select the suggestion text and copy it manually.");}
              }}>{copiedId===suggestion.id?<Check size={13}/>:<MessageSquareText size={13}/>}{copiedId===suggestion.id?"Copied":"Copy reply"}</button>
              <button className="insert-reply" disabled={Boolean(insertingId)} onClick={() => insertSuggestion(suggestion)}>
                {insertingId===suggestion.id?<><LoaderCircle size={13} className="spin"/>{conversation?.platform==='flexible-chat'?'Choose field / typing…':'Typing…'}</>:insertedId === suggestion.id ? <><Check size={14} /> Inserted</> : <><ArrowDownToLine size={14} /> Insert reply</>}
              </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {contextPanel}
      {suggestions.length > 0 && (
        <section className="quick-tools">
          <span>Make it fit</span>
          <div>
            <button onClick={() => transformSuggestions("shorter")}><Gauge size={13} /> Shorter</button>
            <button onClick={() => transformSuggestions("playful")}><Sparkles size={13} /> More playful</button>
            <button onClick={() => transformSuggestions("direct")}><SendHorizontal size={13} /> More direct</button>
          </div>
        </section>
      )}

      </div>
      <footer>
        <div className="human-control">
          <ShieldCheck size={14} />
          <span>You’re always in control. Review, then send.</span>
        </div>
      </footer>
      </div>
    </main>
  );
}
