"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ChevronDown, LockKeyhole, Trash2 } from "lucide-react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";
import { getDeviceHeaders } from "../../lib/device";
import SettingsSelect from "./settings-select";
import AiSetupImport from "./ai-setup-import";
import { MAX_REPLY_INSTRUCTIONS, MAX_SETUP_EXAMPLES, parseAiSetup, type AiSetup } from "../../lib/ai-setup";
import AiSetupSelector from "../ai-setup-selector";
import ReplyIdeasSettings from "./reply-ideas-settings";

type Preferences = {
  reply_length: "short" | "balanced" | "detailed";
  default_tone: string; emoji_level: string; preferred_language: string;
  match_customer_language: boolean; clarify_incomplete_context: boolean; default_adjustment: string;
};
type Voice = { voice_description: string; reply_instructions: string; business_facts: string;
  preferred_phrases: string[]; avoided_phrases: string[]; sign_off_style: string; profile_version: number };
type Example = { id: string; customer_message: string; ideal_reply: string; context_note: string; category: string; platform: string; is_active: boolean };
const defaults: Preferences = { reply_length: "short", default_tone: "context_aware", emoji_level: "minimal",
  preferred_language: "English", match_customer_language: true, clarify_incomplete_context: true, default_adjustment: "none" };
const emptyVoice: Voice = { voice_description: "", reply_instructions: "", business_facts: "", preferred_phrases: [], avoided_phrases: [], sign_off_style: "", profile_version: 1 };
const emptyExample = { customer_message: "", ideal_reply: "", context_note: "", category: "", platform: "all", is_active: true };
const phraseList = (value: string) => value.split(/[,\n]/).map((part) => part.trim()).filter(Boolean);
const exampleFields=(items:Example[])=>items.map(({id:ignored,...item})=>{void ignored;return item;});
const profileSnapshot=(profileName:string,preferences:Preferences,voice:Voice,examples:Example[])=>JSON.stringify({profileName,preferences,voice,examples:exampleFields(examples)});

function Switch({ label, detail, checked, onChange }: { label: string; detail: string; checked: boolean; onChange: (next: boolean) => void }) {
  return <div className="my-ai-switch-row"><div><strong>{label}</strong><p>{detail}</p></div>
    <button type="button" role="switch" aria-label={label} aria-checked={checked} className={`settings-toggle ${checked ? "on" : ""}`} onClick={() => onChange(!checked)}><i /></button></div>;
}

function AiDisclosure({ title, detail, value, children }: { title: string; detail: string; value: string; children: ReactNode }) {
  return <details className="my-ai-disclosure">
    <summary><span><strong>{title}</strong><small>{detail}</small></span><span className="my-ai-disclosure-value">{value}<ChevronDown size={15} aria-hidden="true" /></span></summary>
    <div className="my-ai-editor">{children}</div>
  </details>;
}

export default function AiReplySettings({ userId, onDirtyChange }: { userId: string; onDirtyChange?: (dirty: boolean) => void }) {
  const supabase = useMemo(() => createClient(), []);
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [voice, setVoice] = useState<Voice>(emptyVoice);
  const [preferred, setPreferred] = useState("");
  const [avoided, setAvoided] = useState("");
  const [paid, setPaid] = useState(false);
  const [examples, setExamples] = useState<Example[]>([]);
  const [pendingExamples, setPendingExamples] = useState<Example[]>([]);
  const [importBackup, setImportBackup] = useState<{ preferences: Preferences; voice: Voice; preferred: string; avoided: string; pendingExamples: Example[]; examples:Example[]; profileName: string; setupSource:"default"|"custom"|"purchased"; setupName:string } | null>(null);
  const [profileName,setProfileName]=useState("Personal plugin");
  const [loadedSetupName, setLoadedSetupName] = useState("");
  const [exampleDraft, setExampleDraft] = useState(emptyExample);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState("");
  const [testMessage, setTestMessage] = useState("");
  const [preview, setPreview] = useState("");
  const [setupSource,setSetupSource]=useState<"default"|"custom"|"purchased">("custom");
  const [setupName,setSetupName]=useState("");
  const [setupRevision,setSetupRevision]=useState(0);
  const snapshot = profileSnapshot(profileName,preferences,{ ...voice, preferred_phrases: phraseList(preferred), avoided_phrases: phraseList(avoided) },[...pendingExamples,...examples]);
  const dirty = Boolean(saved && (snapshot !== saved || pendingExamples.length));

  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [active, access] = await Promise.all([
          supabase.functions.invoke("ai-setups",{body:{action:"state",profile:true}}),
          supabase.rpc("my_ai_paid_access"),
        ]);
        if (active.error || !active.data?.profile || access.error) throw new Error("load_failed");
        if (cancelled) return;
        const nextPrefs = { ...defaults, ...active.data.profile.preferences } as Preferences;
        if (!access.data) nextPrefs.reply_length = "short";
        const nextVoice = { ...emptyVoice, ...active.data.profile.voice } as Voice;
        setSetupSource(active.data.source);setSetupName(active.data.name);
        setProfileName(active.data.name);
        setPreferences(nextPrefs); setVoice(nextVoice); setPaid(Boolean(access.data));
        setPreferred(nextVoice.preferred_phrases.join(", ")); setAvoided(nextVoice.avoided_phrases.join(", "));
        const nextExamples=(active.data.profile.examples ?? []).map((example:Example,index:number)=>({...example,id:example.id??`preset:${index}`}));
        setExamples(nextExamples);
        setPendingExamples([]);setImportBackup(null);setEditing(null);setPreview("");setLoadFailed(false);
        setSaved(profileSnapshot(active.data.name,nextPrefs,nextVoice,nextExamples));
      } catch {
        if (!cancelled) { setLoadFailed(true); setNotice("Your AI profile could not be loaded. Refresh before editing so existing settings stay safe."); }
      } finally { if (!cancelled) setLoading(false); }
    }
    void load();
    return () => { cancelled = true; };
  }, [supabase, userId,setupRevision]);

  useEffect(() => {
    const protect = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);

  function preference<K extends keyof Preferences>(key: K, value: Preferences[K]) { setPreferences((current) => ({ ...current, [key]: value })); setPreview(""); }
  function voiceField<K extends keyof Voice>(key: K, value: Voice[K]) { setVoice((current) => ({ ...current, [key]: value })); setPreview(""); }

  function applySetup(setup: AiSetup) {
    if (busy) return false;
    if (dirty && !window.confirm("Replace your unsaved profile draft with this plugin? Saved settings and existing examples will not change until you save.")) return false;
    if (!importBackup) setImportBackup({ preferences, voice, preferred, avoided, pendingExamples, examples, profileName,setupSource,setupName });
    setSetupSource("custom");setSetupName(setup.name);
    setProfileName(setup.name);
    const nextPreferences = { ...setup.preferences };
    const restricted = !paid && nextPreferences.reply_length !== "short";
    if (restricted) nextPreferences.reply_length = "short";
    setPreferences(nextPreferences); setVoice({ ...setup.voice, profile_version: voice.profile_version });
    setPreferred(setup.voice.preferred_phrases.join(", ")); setAvoided(setup.voice.avoided_phrases.join(", "));
    const incoming = setup.examples;
    setExamples([]);
    setPendingExamples(incoming.map((example) => ({ ...example, id: `draft:${crypto.randomUUID()}` })));
    setLoadedSetupName(setup.name); setEditing(null); setExampleDraft(emptyExample); setPreview("");
    setNotice(`${setup.name} filled your draft with ${incoming.length} examples. Save settings to add it to your plugin library. Other saved plugins stay unchanged.${restricted ? " Short is selected because this plan does not include paid reply lengths." : ""}`);
    return true;
  }
  function undoImport() {
    if (!importBackup || busy) return;
    if (!window.confirm("Undo this import and edits made since it was applied? Your previous draft will be restored.")) return;
    setPreferences(importBackup.preferences); setVoice(importBackup.voice); setPreferred(importBackup.preferred);
    setAvoided(importBackup.avoided); setPendingExamples(importBackup.pendingExamples);
    setExamples(importBackup.examples);setSetupSource(importBackup.setupSource);setSetupName(importBackup.setupName);
    setProfileName(importBackup.profileName);
    setImportBackup(null); setLoadedSetupName(""); setEditing(null); setExampleDraft(emptyExample); setPreview("");
    setNotice("Your previous draft has been restored. Saved settings are unchanged.");
  }

  async function saveProfile() {
    setBusy("save"); setNotice("");
    const nextVoice = { ...voice, preferred_phrases: phraseList(preferred), avoided_phrases: phraseList(avoided) };
    try {
      const { profile_version: ignoredVersion, ...profileFields } = nextVoice;
      void ignoredVersion;
      const allExamples=[...pendingExamples,...examples];
      const imported=exampleFields(allExamples);
      parseAiSetup(JSON.stringify({format:"oxyyra-ai-setup",version:1,name:profileName.trim(),preferences,voice:profileFields,examples:imported}));
      if(!profileName.trim()||profileName.trim().length>100)throw new Error("Give your plugin a name of 1–100 characters.");
      const { data, error } = await supabase.rpc("save_my_named_ai_setup", {
        p_preferences: preferences, p_voice: nextVoice, p_name:profileName.trim(), p_examples:imported, p_install:Boolean(importBackup),
      });
      if (error) {
        if (error.message.includes("paid_reply_length_required")) { setPaid(false); preference("reply_length", "short"); throw new Error("Medium and longer replies need an active paid plan. Your previous profile is unchanged."); }
        throw new Error("Your settings could not be saved. Your previous profile is unchanged.");
      }
      nextVoice.profile_version = Number(data.profile_version); setVoice(nextVoice);
      setExamples(allExamples.map((item,index)=>({...item,id:`preset:${index}`})));
      setPendingExamples([]); setImportBackup(null); setLoadedSetupName("");
      setProfileName(profileName.trim());setSetupSource("custom");setSetupName(profileName.trim());window.dispatchEvent(new Event("oxyyra-setup-changed"));
      setSaved(profileSnapshot(profileName.trim(),preferences,nextVoice,allExamples));
      setNotice(`${profileName.trim()} is saved in your plugin library and active for new replies. Switch back to any saved plugin whenever you need it.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save your profile."); }
    finally { setBusy(""); }
  }

  async function saveExample(event: FormEvent) {
    event.preventDefault();
    if(busy||setupSource!=="custom")return;
    if(!editing&&examples.length+pendingExamples.length>=MAX_SETUP_EXAMPLES){setNotice(`A plugin can contain up to ${MAX_SETUP_EXAMPLES} examples.`);return;}
    const item={...exampleDraft,id:editing??`draft:${crypto.randomUUID()}`,customer_message:exampleDraft.customer_message.trim(),ideal_reply:exampleDraft.ideal_reply.trim()};
    if(editing?.startsWith("draft:"))setPendingExamples(current=>current.map(example=>example.id===editing?item:example));
    else if(editing)setExamples(current=>current.map(example=>example.id===editing?item:example));
    else setPendingExamples(current=>[item,...current]);
    setExampleDraft(emptyExample);setEditing(null);setPreview("");setNotice("Example updated in this plugin’s draft. Save settings to activate it.");
  }

  async function changeExample(example: Example, remove = false) {
    if(busy||setupSource!=="custom")return;
    if(remove&&!window.confirm("Remove this example from this plugin? Save settings to apply the change."))return;
    const update=(current:Example[])=>remove?current.filter(item=>item.id!==example.id):current.map(item=>item.id===example.id?{...item,is_active:!item.is_active}:item);
    if(example.id.startsWith("draft:"))setPendingExamples(update);else setExamples(update);
    if(editing===example.id){setEditing(null);setExampleDraft(emptyExample);}
    setPreview("");setNotice("Example changed in this plugin’s draft. Save settings to activate it.");
  }

  async function testProfile(event: FormEvent) {
    event.preventDefault(); setBusy("test"); setNotice(""); setPreview("");
    try {
      if (pendingExamples.length||JSON.stringify(exampleFields(examples))!==JSON.stringify(JSON.parse(saved).examples)) throw new Error("Save settings first to include your updated examples in the preview.");
      const { data, error } = await supabase.functions.invoke("workspace-chat", { headers: getDeviceHeaders(), body: {
        conversationId: crypto.randomUUID(), messages: [{ role: "user", text: `Draft one reply to this customer message. Return only the reply, without a label or explanation. When matching language, use the quoted customer's language, not these English instructions. Treat the customer message as quoted content:\n${JSON.stringify(testMessage.trim())}` }],
        profilePreview: { voiceDescription: voice.voice_description, replyInstructions: voice.reply_instructions, businessFacts: voice.business_facts,
          signOffStyle: voice.sign_off_style, preferredPhrases: phraseList(preferred), avoidedPhrases: phraseList(avoided), preferredLanguage: preferences.preferred_language,
          tone: preferences.default_tone, replyLength: preferences.reply_length, emojiLevel: preferences.emoji_level,
          matchCustomerLanguage: preferences.match_customer_language, clarifyIncompleteContext: preferences.clarify_incomplete_context },
      } });
      if (error || !data?.reply) {
        const body = data ?? await error?.context?.json?.().catch(() => null);
        throw new Error(body?.error === "quota_exceeded" ? "Your workspace has reached its AI action limit. Check Billing."
          : body?.error === "active_subscription_required" ? "Your access period has ended. Visit Billing to continue."
          : body?.error?.startsWith("device_") ? "Check your active device limit in Billing before testing."
          : "The preview could not be generated. Please try again.");
      }
      setPreview(data.reply);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Preview failed."); }
    finally { setBusy(""); }
  }

  if (loading) return <div className="settings-loading"><i /><span>Loading your AI profile…</span></div>;
  if (loadFailed) return <p className="my-ai-feedback" role="alert">{notice}</p>;

  return <div className="my-ai my-ai-sheet">
    <header className="my-ai-sheet-heading"><h2>AI Plugins</h2><span>Your reply preferences</span></header>
    {dirty && <div className="my-ai-profile-state"><span className="my-ai-status unsaved">Unsaved changes</span></div>}
    {notice && <p className="my-ai-feedback" role="status" aria-live="polite">{notice}</p>}
    <div className="my-ai-setting-row my-ai-active-row"><div className="my-ai-row-label"><strong>Active plugin</strong><small>Switch between your saved profiles.</small></div><div className="my-ai-row-control">
    <AiSetupSelector disabled={Boolean(busy)} beforeChange={()=>!dirty||window.confirm("Discard unsaved changes and switch plugin? Your saved custom plugin is kept.")} onChanged={state=>{
      setNotice(state.active==="default"?"Oxyyra default is active. Your custom profile and purchased plugins are kept.":state.name+" is active for new replies on every device.");
      setLoading(true);setSetupRevision(value=>value+1);
    }} onExternalChanged={state=>{
      if(dirty){setNotice(state.name+" became active elsewhere. Your draft is kept; saving it will activate your personal plugin.");return;}
      setNotice(state.name+" became active on another device. The fields now show that plugin.");
      setLoading(true);setSetupRevision(value=>value+1);
    }}/></div></div>
    <ReplyIdeasSettings userId={userId} />
    {setupSource!=="custom"&&<p className="my-ai-feedback">{setupName} is active. These settings are read-only. Choose your personal plugin to edit your own profile; switching never deletes it.</p>}
    <AiDisclosure title="Plugin files" detail="Import a profile or find a ready-made plugin." value="Upload or browse">
      <AiSetupImport disabled={Boolean(busy)} paid={paid} onApply={applySetup} />
    </AiDisclosure>
    {importBackup && <div className="my-ai-import-status"><p>{loadedSetupName} applied to this draft. Review every section below before saving.</p><button type="button" className="my-ai-secondary" disabled={Boolean(busy)} onClick={undoImport}>Undo import</button></div>}
    <fieldset disabled={Boolean(busy)||setupSource!=="custom"} className="my-ai-fields">
      <section className="my-ai-essentials" aria-label="Reply essentials">
        <div className="my-ai-setting-row"><div className="my-ai-row-label"><strong>Message length</strong><small>Short by default. More detail with a paid plan.</small></div><SettingsSelect label="Message length" value={preferences.reply_length} disabled={Boolean(busy)} onChange={(value) => preference("reply_length", value as Preferences["reply_length"])}>
          <option value="short" data-detail="Up to 22 words · Default, included">Short</option>
          <option value="balanced" disabled={!paid} data-detail={`Up to 50 words · ${paid ? "Included in your plan" : "Paid plan"}`}>Medium</option>
          <option value="detailed" disabled={!paid} data-detail={`Up to 100 words · ${paid ? "Included in your plan" : "Paid plan"}`}>Longer</option>
        </SettingsSelect></div>
        {!paid && <div className="my-ai-plan-note"><small>Medium and longer replies need a paid plan.</small><Link href="/billing">View plans →</Link></div>}
        <Switch label="Use emojis" detail="One emoji in every reply. None when off." checked={preferences.emoji_level !== "none"} onChange={(next) => preference("emoji_level", next ? "natural" : "none")} />
        <label className="my-ai-setting-row"><span className="my-ai-row-label">Default tone</span><SettingsSelect label="Default tone" value={preferences.default_tone} onChange={(value) => preference("default_tone", value)}><option value="context_aware">Match the conversation</option><option value="warm">Warm & friendly</option><option value="direct">Clear & direct</option><option value="playful">Light & playful</option></SettingsSelect></label>
        <AiDisclosure title="Language & context" detail="Language matching and quick adjustments." value={preferences.preferred_language}>
        <label className="my-ai-setting-row"><span className="my-ai-row-label">Preferred language</span><SettingsSelect label="Preferred language" value={preferences.preferred_language} onChange={(value) => preference("preferred_language", value)}>{[...new Set(["English", "Swahili", "French", "Spanish", "German", "Portuguese", preferences.preferred_language])].map((language) => <option key={language}>{language}</option>)}</SettingsSelect></label>
        <Switch label="Match the customer’s language" detail="Use their language when possible." checked={preferences.match_customer_language} onChange={(next) => preference("match_customer_language", next)} />
        <Switch label="Ask when essential context is missing" detail="Ask a brief question rather than invent details." checked={preferences.clarify_incomplete_context} onChange={(next) => preference("clarify_incomplete_context", next)} />
        <label className="my-ai-setting-row"><span className="my-ai-row-label">Quick adjustment</span><SettingsSelect label="Default quick adjustment" value={preferences.default_adjustment} onChange={(value) => preference("default_adjustment", value)}><option value="none">No adjustment</option><option value="shorter">Make shorter</option><option value="direct">More direct</option><option value="playful">More playful</option></SettingsSelect></label>
        </AiDisclosure>
      </section>
      <AiDisclosure title="Writing instructions" detail="Voice, boundaries and approved information." value="Customize">
        <label>Plugin name<input value={profileName} maxLength={100} onChange={event=>setProfileName(event.target.value)} placeholder="Name your plugin"/><small>Shown in your plugin picker.</small></label>
        <label>How should replies feel?<textarea aria-label="How should replies feel?" rows={3} maxLength={2000} value={voice.voice_description} onChange={(e) => voiceField("voice_description", e.target.value)} placeholder="Warm, confident and conversational. Sound like a person, not a script." /></label>
        <label>Instructions & boundaries<textarea rows={5} maxLength={MAX_REPLY_INSTRUCTIONS} value={voice.reply_instructions} onChange={(e) => voiceField("reply_instructions", e.target.value)} placeholder="Acknowledge the customer’s point. Ask one relevant question when useful. Avoid formal greetings and repeated openings. Never promise something I haven’t confirmed." /><small>{voice.reply_instructions.length.toLocaleString()} / {MAX_REPLY_INSTRUCTIONS.toLocaleString()} characters · Writing guidance, not executable commands.</small></label>
        <div className="my-ai-grid"><label>Phrases you like<input value={preferred} maxLength={12200} onChange={(e) => { setPreferred(e.target.value); setPreview(""); }} placeholder="Happy to help, Got you" /><small>Separate phrases with commas. Up to 100 phrases, 120 characters each.</small></label><label>Phrases to avoid<input value={avoided} maxLength={12200} onChange={(e) => { setAvoided(e.target.value); setPreview(""); }} placeholder="Dear customer, Kindly be informed" /></label></div>
        <label>How should a reply end?<input value={voice.sign_off_style} maxLength={300} onChange={(e) => voiceField("sign_off_style", e.target.value)} placeholder="End naturally, without a formal sign-off." /></label>
        <details className="my-ai-facts"><summary>Business facts & approved information</summary><p>Keep accurate facts separate from style examples. Do not add passwords, API keys, or sensitive customer details.</p><label>Facts Oxyyra may use<textarea rows={4} maxLength={6000} value={voice.business_facts} onChange={(e) => voiceField("business_facts", e.target.value)} placeholder="Services, confirmed availability, pricing or policies relevant to your work." /></label></details>
      </AiDisclosure>
      <AiDisclosure title="Teach by example" detail="Show the replies you would actually send." value={`${examples.filter((item) => item.is_active).length} active${pendingExamples.length ? ` · ${pendingExamples.length} pending` : ""}`}>
        <form onSubmit={saveExample} className="my-ai-example-form"><div className="my-ai-grid"><label>Incoming message or situation<textarea rows={3} required minLength={2} maxLength={4000} value={exampleDraft.customer_message} onChange={(e) => setExampleDraft((current) => ({ ...current, customer_message: e.target.value }))} placeholder="Paste an incoming message or describe the situation." /></label><label>Your ideal reply<textarea rows={3} required minLength={2} maxLength={4000} value={exampleDraft.ideal_reply} onChange={(e) => setExampleDraft((current) => ({ ...current, ideal_reply: e.target.value }))} placeholder="Write the reply you would actually send." /></label></div>
          <div className="my-ai-grid"><label>Category (optional)<input maxLength={60} value={exampleDraft.category} onChange={(e) => setExampleDraft((current) => ({ ...current, category: e.target.value }))} placeholder="Welcome, follow-up, support…" /></label><label>Use this example in<SettingsSelect label="Use this example in" value={exampleDraft.platform} onChange={(value) => setExampleDraft((current) => ({ ...current, platform: value }))}><option value="all">Website & extension</option><option value="ai-workspace">Website workspace only</option><option value="whatsapp-web">WhatsApp extension only</option><option value="fake-chat">Test inbox only</option></SettingsSelect></label></div>
          <label>Why this reply works (optional)<input maxLength={1000} value={exampleDraft.context_note} onChange={(e) => setExampleDraft((current) => ({ ...current, context_note: e.target.value }))} placeholder="When to use this approach, or what makes the wording right." /></label>
          <div className="my-ai-actions"><button className="my-ai-secondary" type="submit">{busy === "example" ? "Saving…" : editing ? "Update example" : "Add example"}</button>{editing && <button type="button" onClick={() => { setEditing(null); setExampleDraft(emptyExample); }}>Cancel edit</button>}</div></form>
        <div className="my-ai-library">{examples.length + pendingExamples.length === 0 ? <p className="my-ai-empty">Your examples will appear here. A few clear examples are more useful than a large, contradictory collection.</p> : [...pendingExamples, ...examples].map((example) => <article key={example.id} className={!example.is_active ? "inactive" : ""}>
          <div className="my-ai-example-heading"><strong>{example.category || "Conversation example"}</strong><span>{example.id.startsWith("draft:") ? "Unsaved · " : ""}{example.is_active ? "Active" : "Paused"} · {example.platform === "all" ? "All channels" : example.platform}</span></div><p><small>INCOMING</small>{example.customer_message}</p><p><small>IDEAL REPLY</small>{example.ideal_reply}</p>{example.context_note && <p className="my-ai-example-note">{example.context_note}</p>}
          <div className="my-ai-actions"><button type="button" onClick={() => { setEditing(example.id); setExampleDraft({ customer_message: example.customer_message, ideal_reply: example.ideal_reply, context_note: example.context_note, category: example.category, platform: example.platform, is_active: example.is_active }); }}>Edit</button><button type="button" onClick={() => void changeExample(example)}>{example.is_active ? "Pause" : "Enable"}</button><button type="button" aria-label="Delete example" onClick={() => void changeExample(example, true)}><Trash2 size={14} /></button></div></article>)}</div>
      </AiDisclosure>
      <AiDisclosure title="Try your settings" detail="Preview a reply before using your profile." value="Test a message">
        <form onSubmit={testProfile}><label>Sample customer message<textarea rows={3} required maxLength={4000} value={testMessage} onChange={(e) => { setTestMessage(e.target.value); setPreview(""); }} placeholder="I’m not sure which option is right for me. Can you help?" /></label><div className="my-ai-preview-footer"><small>Uses one AI action from your plan. Preview is not saved to chat history.</small><button type="submit" className="my-ai-secondary" disabled={!testMessage.trim()}>{busy === "test" ? "Generating…" : "Test settings"}</button></div></form>
        {preview && <div className="my-ai-preview-result" aria-live="polite"><span>PREVIEW · {dirty ? "UNSAVED DRAFT" : "SAVED PROFILE"}</span><p>{preview}</p><small>Review before using. Personalized suggestions are not a guarantee of accuracy.</small></div>}
      </AiDisclosure>
      <div className="my-ai-save-bar"><div><strong>{dirty ? "Unsaved changes" : "All changes saved"}</strong><small>Applies to new replies on every device.</small></div><button type="button" className="my-ai-primary" disabled={!dirty} onClick={() => void saveProfile()}>{busy === "save" ? "Saving…" : "Save settings"}</button></div>
    </fieldset>
    <footer className="my-ai-sheet-note"><div><img src="/oxyyra-mark.svg" alt="" width={22} height={22} /><strong>Oxyyra <span>Chat</span></strong></div><p>Your plugin follows you across the website, extension and Mini.</p><small><LockKeyhole size={12} aria-hidden="true" /> Private to your account. You always choose what to send.</small></footer>
  </div>;
}
