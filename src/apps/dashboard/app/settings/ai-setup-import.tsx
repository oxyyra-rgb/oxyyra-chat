"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Upload } from "lucide-react";
import Link from "next/link";
import { MAX_SETUP_BYTES, parseAiSetup, type AiSetup } from "../../lib/ai-setup";

export default function AiSetupImport({ disabled, paid, onApply }: {
  disabled: boolean; paid: boolean; onApply: (setup: AiSetup) => boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const readingFile = useRef(false);
  const dragDepth = useRef(0);
  const [setup, setSetup] = useState<AiSetup | null>(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const unavailable = disabled || reading;
  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await readSetupFile(file);
  }
  async function readSetupFile(file: File) {
    if (disabled || readingFile.current) return;
    readingFile.current = true;
    dragDepth.current = 0; setDragging(false);
    setSetup(null); setError(""); setReading(true);
    try {
      if (!file.name.toLowerCase().endsWith(".json")) throw new Error("Choose an Oxyyra JSON plugin file (.json).");
      if (file.size > MAX_SETUP_BYTES) throw new Error("Choose a plugin file smaller than 1 MB.");
      setSetup(parseAiSetup(await file.text()));
    } catch (issue) { setError(issue instanceof Error ? issue.message : "This plugin file could not be read."); }
    finally { readingFile.current = false; setReading(false); }
  }
  function dropFile(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    dragDepth.current = 0; setDragging(false);
    if (unavailable || readingFile.current) return;
    if (event.dataTransfer.files.length !== 1) {
      setSetup(null); setError("Upload one JSON plugin file at a time."); return;
    }
    void readSetupFile(event.dataTransfer.files[0]);
  }
  return <section className="my-ai-import" aria-label="Import AI Plugin">
    <div className="my-ai-import-heading"><div><h3>Use a plugin file</h3><p>Load your instructions, preferences and examples. Review them before saving.</p></div>
      <input ref={input} type="file" accept=".json,application/json" aria-label="Choose AI Plugin file" hidden disabled={unavailable} onChange={(event) => void chooseFile(event)} />
      <div className="my-ai-import-buttons"><Link href="/download/ai-setups" className="my-ai-secondary">Download template</Link><button type="button" className="my-ai-secondary my-ai-upload-icon" aria-label="Upload plugin" title="Upload plugin" disabled={unavailable} onClick={() => input.current?.click()}><Upload size={18} aria-hidden="true" /></button></div>
    </div>
    <button type="button" className={`my-ai-dropzone${dragging && !unavailable ? " dragging" : ""}`} aria-label="Choose a plugin file" aria-busy={reading} disabled={unavailable}
      onClick={() => input.current?.click()} onDragEnter={(event) => {
        if (unavailable || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault(); dragDepth.current += 1; setDragging(true);
      }} onDragOver={(event) => {
        event.preventDefault(); event.dataTransfer.dropEffect = unavailable ? "none" : "copy";
      }} onDragLeave={(event) => {
        event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setDragging(false);
      }} onDrop={dropFile}>
      <strong>{reading ? "Reading your plugin…" : dragging && !unavailable ? "Drop your plugin file here" : "Drag and drop your plugin file here"}</strong>
      <small>{reading ? "Checking the file before filling any fields." : "or click to upload · JSON, up to 1 MB"}</small>
    </button>
    {error && <p className="my-ai-feedback" role="alert">{error}</p>}
    {setup && <div className="my-ai-import-review" aria-label="Plugin file review">
      <strong>{setup.name}</strong><p>{setup.examples.length} examples · {setup.voice.preferred_phrases.length} preferred phrases · {setup.voice.avoided_phrases.length} avoided phrases</p>
      <p>{setup.preferences.reply_length === "short" ? "Short" : setup.preferences.reply_length === "balanced" ? "Medium" : "Longer"} replies · Emojis {setup.preferences.emoji_level === "none" ? "off" : "on"} · {setup.preferences.preferred_language}</p>
      <p>Customer-language matching {setup.preferences.match_customer_language ? "on" : "off"} · Missing-context questions {setup.preferences.clarify_incomplete_context ? "on" : "off"}</p>
      {!paid && setup.preferences.reply_length !== "short" && <p role="status">This plugin requests a paid reply length. Short will be used on your current plan; no other fields change.</p>}
      <p>Applying fills a separate plugin draft with this file’s examples. Save settings to keep it in your library. Other saved plugins are unchanged.</p>
      <div className="my-ai-actions"><button type="button" className="my-ai-secondary" disabled={disabled} onClick={() => { if (onApply(setup)) setSetup(null); }}>Apply to fields</button>
        <button type="button" disabled={disabled} onClick={() => setSetup(null)}>Cancel</button></div>
    </div>}
  </section>;
}
