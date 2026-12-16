"use client";
import { useCallback, useEffect, useId, useRef, useState, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Download, LoaderCircle, MessageSquare, Plus, RefreshCw, Save, Search, SlidersHorizontal, Sparkles, Upload, X } from "lucide-react";
import { MAX_REPLY_INSTRUCTIONS, MAX_SETUP_EXAMPLES, parseAiSetup, type AiSetup, type SetupExample } from "../../lib/ai-setup";
import SettingsSelect from "../settings/settings-select";
import type { DefaultProfile } from "./admin-types";
export function AdminToggle({ label, checked, onChange, detail }: { label: string; checked: boolean; onChange: (checked: boolean) => void; detail?: string }) {
  return <label className="admin-toggle-row"><span>{label}{detail && <small>{detail}</small>}</span><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /><span className="admin-switch" aria-hidden="true" /></label>;
}
const exampleKeys = (profile: DefaultProfile) => profile.setup.examples.map((_, index) => `saved-${profile.revision}-${index}`);
function ExampleCard({ item, index, id, onChange, onRemove }: { item: SetupExample; index: number; id: string; onChange: (key: keyof SetupExample, value: string | boolean) => void; onRemove: () => void }) {
  const [expanded, setExpanded] = useState(true);
  return <details id={id} className="admin-example" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary className="admin-example-summary" aria-label={`${expanded ? "Minimize" : "Expand"} example ${index + 1}`}>
      <span className="admin-example-number">{String(index + 1).padStart(2, "0")}</span>
      <span className="admin-example-label"><strong>Example {index + 1}</strong><span className="admin-example-preview">{item.customer_message || "New conversation example"}</span></span>
      <span className={`admin-example-state ${item.is_active ? "is-active" : ""}`}>{item.is_active ? "Active" : "Paused"}</span>
      <span className="admin-example-fold"><span>{expanded ? "Minimize" : "Expand"}</span><ChevronDown size={15}/></span>
      <button className="admin-icon-button" type="button" aria-label={`Remove example ${index + 1}`} onClick={event => { event.preventDefault(); event.stopPropagation(); onRemove(); }}><X size={15}/></button>
    </summary>
    <div className="admin-example-body"><div className="admin-field-grid">
      <label className="admin-field">Incoming message<textarea aria-label={`Example ${index + 1} incoming message`} rows={3} maxLength={4000} value={item.customer_message} onChange={e => onChange("customer_message", e.target.value)} required /></label>
      <label className="admin-field">Ideal reply<textarea aria-label={`Example ${index + 1} ideal reply`} rows={3} maxLength={4000} value={item.ideal_reply} onChange={e => onChange("ideal_reply", e.target.value)} required /></label>
      <label className="admin-field">Context note<input maxLength={1000} placeholder="What helps explain this reply?" value={item.context_note} onChange={e => onChange("context_note", e.target.value)} /></label>
      <label className="admin-field">Category<input maxLength={60} placeholder="e.g. reassurance" value={item.category} onChange={e => onChange("category", e.target.value)} /></label>
      <label className="admin-field">Channel<SettingsSelect label={`Example ${index + 1} channel`} value={item.platform} onChange={v => onChange("platform", v)}>{["all", "ai-workspace", "whatsapp-web", "fake-chat"].map(v => <option key={v} value={v}>{v}</option>)}</SettingsSelect></label>
    </div><AdminToggle label="Use this example" checked={item.is_active} onChange={v => onChange("is_active", v)} /></div>
  </details>;
}
export default function DefaultEditor({ profile, onSave, readLatest, busy }: { profile: DefaultProfile; onSave: (setup: AiSetup, revision: number) => Promise<void>; readLatest: () => Promise<DefaultProfile>; busy: boolean }) {
  const [editor, setEditor] = useState({ saved: profile, latest: profile, draft: profile.setup, exampleKeys: exampleKeys(profile) }), [error, setError] = useState("");
  const [syncError, setSyncError] = useState(""), [checking, setChecking] = useState(false);
  const formId = useId();
  const [saveTarget, setSaveTarget] = useState<HTMLElement | null>(null);
  const [examplesOpen, setExamplesOpen] = useState(true);
  const [exampleSearch, setExampleSearch] = useState("");
  const exampleSearchInput = useRef<HTMLInputElement>(null);
  const examplesSection = useRef<HTMLDetailsElement>(null);
  const exampleSequence = useRef(0), pendingFocus = useRef<string | null>(null);
  useEffect(() => { setSaveTarget(document.getElementById("admin-default-actions")); }, []);
  useEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(`${formId}-${pendingFocus.current}`)?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    pendingFocus.current = null;
  }, [editor.exampleKeys, formId]);
  const submitting = useRef(false);
  const setup = editor.draft, saved = editor.saved;
  const searchQuery = exampleSearch.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
  const exampleMatches = setup.examples.map((item, index) => {
    const text = [`Example ${index + 1}`, item.customer_message, item.ideal_reply, item.context_note, item.category, item.platform].join(" ").normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
    return text.includes(searchQuery);
  });
  const matchingExamples = exampleMatches.filter(Boolean).length;
  const dirty = JSON.stringify(setup) !== JSON.stringify(saved.setup);
  const stale = editor.latest.revision > saved.revision;
  const setSetup = useCallback((value: SetStateAction<AiSetup>) => setEditor(current => ({ ...current, draft: typeof value === "function" ? value(current.draft) : value })), []);
  const acceptLatest = useCallback((latest: DefaultProfile) => setEditor(current => {
    if (latest.revision < current.latest.revision) return current;
    if (JSON.stringify(current.draft) !== JSON.stringify(current.saved.setup)) return { ...current, latest };
    return latest.revision === current.saved.revision ? current : { saved: latest, latest, draft: latest.setup, exampleKeys: exampleKeys(latest) };
  }), []);
  useEffect(() => {
    if (busy || checking) return;
    let pending = false, canceled = false;
    const refresh = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try { const latest = await readLatest(); if (!canceled) { acceptLatest(latest); setSyncError(""); } }
      catch { if (!canceled) setSyncError("Could not check the latest saved default. Check again before saving."); }
      finally { pending = false; }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 10000);
    const visible = () => void refresh();
    window.addEventListener("focus", visible); document.addEventListener("visibilitychange", visible);
    return () => { canceled = true; window.clearInterval(timer); window.removeEventListener("focus", visible); document.removeEventListener("visibilitychange", visible); };
  }, [busy, checking, readLatest, acceptLatest]);
  const input = useRef<HTMLInputElement>(null);
  const preference = <K extends keyof AiSetup["preferences"]>(key: K, value: AiSetup["preferences"][K]) => setSetup(s => ({ ...s, preferences: { ...s.preferences, [key]: value } }));
  const voice = <K extends keyof AiSetup["voice"]>(key: K, value: AiSetup["voice"][K]) => setSetup(s => ({ ...s, voice: { ...s.voice, [key]: value } }));
  const example = (index: number, key: keyof SetupExample, value: string | boolean) => setSetup(s => ({ ...s, examples: s.examples.map((x, i) => i === index ? { ...x, [key]: value } : x) }));
  function insertExample(after: number) {
    if (busy || checking || setup.examples.length >= MAX_SETUP_EXAMPLES) return;
    setExamplesOpen(true);
    setExampleSearch("");
    if (examplesSection.current) examplesSection.current.open = true;
    const key = `insert-${++exampleSequence.current}`;
    pendingFocus.current = key;
    setEditor(current => {
      if (current.draft.examples.length >= MAX_SETUP_EXAMPLES) return current;
      const position = Math.min(after + 1, current.draft.examples.length);
      const added: SetupExample = { customer_message: "", ideal_reply: "", context_note: "", category: "", platform: "all", is_active: true };
      return { ...current, draft: { ...current.draft, examples: [...current.draft.examples.slice(0, position), added, ...current.draft.examples.slice(position)] }, exampleKeys: [...current.exampleKeys.slice(0, position), key, ...current.exampleKeys.slice(position)] };
    });
  }
  function removeExample(index: number) { setEditor(current => ({ ...current, draft: { ...current.draft, examples: current.draft.examples.filter((_, i) => i !== index) }, exampleKeys: current.exampleKeys.filter((_, i) => i !== index) })); }
  async function importFile(file?: File) { if (!file) return; try { if (file.size > 1048576) throw new Error("Choose a file smaller than 1 MB."); const draft = parseAiSetup(await file.text()); const prefix = `import-${++exampleSequence.current}`; setEditor(current => ({ ...current, draft, exampleKeys: draft.examples.map((_, index) => `${prefix}-${index}`) })); setError(""); } catch (e) { setError(e instanceof Error ? e.message : "Could not read that file."); } }
  function download() { const blob = new Blob([JSON.stringify(setup, null, 2)], { type: "application/json" }), url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = "oxyyra-default-ai-setup.json"; a.click(); URL.revokeObjectURL(url); }
  const saveButton = <button className="admin-primary admin-default-save" aria-label="Save default plugin" aria-busy={busy || checking} form={formId} disabled={busy || checking || stale} type="submit">{busy || checking ? <LoaderCircle size={15} className="admin-saving-icon"/> : <Save size={15}/>}<span className="admin-save-long">{busy || checking ? "Saving…" : "Save default plugin"}</span><span className="admin-save-short" aria-hidden="true">{busy || checking ? "Saving…" : "Save"}</span></button>;
  return <form id={formId} className="admin-editor" onInvalidCapture={event => {
    // Reveal invalid required fields synchronously so native validation can focus them.
    const slot = (event.target as HTMLElement).closest<HTMLElement>(".admin-example-slot");
    if (slot?.hidden) { slot.hidden = false; setExampleSearch(""); }
    let card = (event.target as HTMLElement).closest("details");
    while (card) { card.open = true; card = card.parentElement?.closest("details") ?? null; }
  }} onSubmit={async e => {
    e.preventDefault(); if (busy || stale || submitting.current) return;
    submitting.current = true; setChecking(true);
    try {
      const latest = await readLatest(); acceptLatest(latest);
      if (latest.revision !== saved.revision) throw new Error("Another admin saved a newer default. Your edits are preserved here; load the latest saved default before saving.");
      const validated = parseAiSetup(JSON.stringify({ ...setup, voice: { ...setup.voice, preferred_phrases: setup.voice.preferred_phrases.map(v => v.trim()).filter(Boolean), avoided_phrases: setup.voice.avoided_phrases.map(v => v.trim()).filter(Boolean) } }));
      setError(""); await onSave(validated, saved.revision);
    } catch (err) { setError(err instanceof Error ? err.message : "Check your profile."); }
    finally { submitting.current = false; setChecking(false); }
  }}>
    <fieldset disabled={busy || checking} className="admin-editor-fields">
    {saveTarget ? createPortal(saveButton, saveTarget) : <div className="admin-editor-save-fallback">{saveButton}</div>}
    <div className="admin-section-heading admin-editor-intro"><div><span className="admin-editor-kicker"><Sparkles size={14}/>SHARED AI VOICE</span><h2>Make every reply feel like Oxyyra.</h2><p>Your shared starting point. Personal settings and paid-plan limits still take priority.</p></div><div className="admin-actions"><button type="button" onClick={download}><Download size={15} />Download JSON</button><button type="button" onClick={() => input.current?.click()}><Upload size={15} />Import JSON</button></div></div>
    <input hidden ref={input} type="file" accept=".json,application/json" onChange={e => { void importFile(e.target.files?.[0]); e.target.value = ""; }} />
    <div className="admin-default-status"><div><span className={`admin-draft-state ${dirty ? "is-dirty" : ""}`}>{dirty ? "Unsaved changes" : "All changes saved"}</span><span className="admin-meta">Revision {saved.revision} · Last saved {new Date(saved.updated_at).toLocaleString()}</span></div><button type="button" disabled={busy} onClick={async () => { try { acceptLatest(await readLatest()); setError(""); } catch { setError("Could not load the latest saved default. Your edits are unchanged."); } }}><RefreshCw size={14}/><span>Check latest saved default</span></button></div>
    {stale && <div className="admin-notice" role="status"><p>Another admin saved revision {editor.latest.revision}. Your unsaved edits are still here. Download them first if you want to keep a copy.</p><button type="button" disabled={busy} onClick={() => { if (dirty && !window.confirm("Replace only your unsaved fields with the latest saved default? Download your edits first if needed. The server default will not be changed.")) return; setEditor(current => ({ saved: current.latest, latest: current.latest, draft: current.latest.setup, exampleKeys: exampleKeys(current.latest) })); setError(""); }}>Load latest saved default</button></div>}
    {error && <p role="alert" className="admin-error">{error}</p>}
    {syncError && <p role="alert" className="admin-error">{syncError}</p>}
    <label className="admin-field admin-plugin-name">Plugin name<input value={setup.name} maxLength={100} onChange={e => setSetup(s => ({ ...s, name: e.target.value }))} required /></label>
    <section className="admin-form-section admin-ai-section"><h3><SlidersHorizontal size={16}/>Reply preferences</h3><div className="admin-field-grid">
      <label className="admin-field">Message length<SettingsSelect label="Default message length" value={setup.preferences.reply_length} onChange={v => preference("reply_length", v as AiSetup["preferences"]["reply_length"])}><option value="short">Short</option><option value="balanced">Medium</option><option value="detailed">Longer</option></SettingsSelect><small>Medium and longer still require a paid plan.</small></label>
      <label className="admin-field">Tone<SettingsSelect label="Default tone" value={setup.preferences.default_tone} onChange={v => preference("default_tone", v as AiSetup["preferences"]["default_tone"])}>{["context_aware", "warm", "direct", "playful"].map(v => <option value={v} key={v}>{v.replaceAll("_", " ")}</option>)}</SettingsSelect></label>
      <label className="admin-field">Emoji style<SettingsSelect label="Default emoji style" value={setup.preferences.emoji_level} onChange={v => preference("emoji_level", v as AiSetup["preferences"]["emoji_level"])}><option value="none">Off</option><option value="minimal">Minimal</option><option value="natural">Natural</option></SettingsSelect></label>
      <label className="admin-field">Preferred language<input maxLength={80} value={setup.preferences.preferred_language} onChange={e => preference("preferred_language", e.target.value)} required /></label>
      <label className="admin-field">Quick adjustment<SettingsSelect label="Default quick adjustment" value={setup.preferences.default_adjustment} onChange={v => preference("default_adjustment", v as AiSetup["preferences"]["default_adjustment"])}>{["none", "shorter", "direct", "playful"].map(v => <option key={v} value={v}>{v}</option>)}</SettingsSelect></label>
    </div><AdminToggle label="Match the customer’s language" checked={setup.preferences.match_customer_language} onChange={v => preference("match_customer_language", v)} /><AdminToggle label="Ask when context is missing" checked={setup.preferences.clarify_incomplete_context} onChange={v => preference("clarify_incomplete_context", v)} /></section>
    <section className="admin-form-section admin-ai-section"><h3><Sparkles size={16}/>Voice & instructions</h3><div className="admin-field-grid">
      <label className="admin-field admin-full">How should replies feel?<textarea aria-label="How should replies feel?" rows={3} maxLength={2000} placeholder="Describe the default voice…" value={setup.voice.voice_description} onChange={e => voice("voice_description", e.target.value)} /></label>
      <label className="admin-field">Instructions & boundaries<textarea aria-label="Instructions & boundaries" rows={5} maxLength={MAX_REPLY_INSTRUCTIONS} placeholder="What to do, and what to avoid…" value={setup.voice.reply_instructions} onChange={e => voice("reply_instructions", e.target.value)} /><small>{setup.voice.reply_instructions.length.toLocaleString()} / {MAX_REPLY_INSTRUCTIONS.toLocaleString()} characters</small></label>
      <label className="admin-field">Business facts<textarea aria-label="Business facts" rows={5} maxLength={6000} placeholder="Verified information the AI can use…" value={setup.voice.business_facts} onChange={e => voice("business_facts", e.target.value)} /></label>
      <label className="admin-field">Phrases you like<textarea aria-label="Phrases you like" rows={2} placeholder="One phrase per line" value={setup.voice.preferred_phrases.join("\n")} onChange={e => voice("preferred_phrases", e.target.value.split("\n"))} /><small>One phrase per line.</small></label>
      <label className="admin-field">Phrases to avoid<textarea aria-label="Phrases to avoid" rows={2} placeholder="One phrase per line" value={setup.voice.avoided_phrases.join("\n")} onChange={e => voice("avoided_phrases", e.target.value.split("\n"))} /><small>One phrase per line.</small></label>
      <label className="admin-field admin-full">Reply ending<input maxLength={300} placeholder="Optional sign-off guidance" value={setup.voice.sign_off_style} onChange={e => voice("sign_off_style", e.target.value)} /></label>
    </div></section>
    <details ref={examplesSection} className="admin-form-section admin-ai-section admin-examples-section" open={examplesOpen} onToggle={event => setExamplesOpen(event.currentTarget.open)}>
      <summary className="admin-section-heading admin-examples-heading" aria-label={`${examplesOpen ? "Minimize" : "Expand"} all examples`}><div><h3><MessageSquare size={16}/>Reply examples <span className="admin-example-count">{setup.examples.length}</span></h3><p>Real examples guide the voice. Insert a related example directly beneath another.</p></div><span className="admin-examples-actions"><button type="button" disabled={setup.examples.length >= MAX_SETUP_EXAMPLES} onClick={event => { event.preventDefault(); event.stopPropagation(); insertExample(setup.examples.length - 1); }}><Plus size={15} />Add example</button><span className="admin-examples-fold">{examplesOpen ? "Minimize" : "Expand"}<ChevronDown size={15}/></span></span></summary>
      <div className="admin-example-search-row">
        <div className="admin-example-search"><Search size={16} aria-hidden="true"/><input ref={exampleSearchInput} type="search" aria-label="Search reply examples" placeholder="Search messages, replies, notes or categories…" value={exampleSearch} onChange={event => setExampleSearch(event.target.value)} onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); if (event.key === "Escape") { event.preventDefault(); setExampleSearch(""); } }}/>{exampleSearch && <button type="button" aria-label="Clear example search" onClick={() => { setExampleSearch(""); exampleSearchInput.current?.focus(); }}><X size={15}/></button>}</div>
        <span className="admin-example-search-count" role="status" aria-live="polite">{searchQuery ? `${matchingExamples} of ${setup.examples.length} examples` : `${setup.examples.length} examples`}</span>
      </div>
      {setup.examples.length === 0 && <p className="admin-empty">Start with an incoming message and the reply you would want Oxyyra to write.</p>}
      {setup.examples.length > 0 && matchingExamples === 0 && <p className="admin-empty">No examples match your search. Try another word or clear the search.</p>}
      {setup.examples.map((x, i) => <div className="admin-example-slot" key={editor.exampleKeys[i]} hidden={!exampleMatches[i]}>
        <ExampleCard id={`${formId}-${editor.exampleKeys[i]}`} item={x} index={i} onChange={(key, value) => example(i, key, value)} onRemove={() => removeExample(i)}/>
        <div className="admin-example-insert"><button type="button" aria-label={`Add example below example ${i + 1}`} title="Insert a related example here" disabled={setup.examples.length >= MAX_SETUP_EXAMPLES} onClick={() => insertExample(i)}><Plus size={15}/></button></div>
      </div>)}
    </details><p className="admin-editor-footnote">Save from the header to publish this shared default across all Oxyyra apps.</p>
    </fieldset>
  </form>;
}
