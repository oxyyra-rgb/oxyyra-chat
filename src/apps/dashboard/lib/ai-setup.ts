export const MAX_SETUP_BYTES = 1024 * 1024;
export const MAX_PHRASES = 100;
export const MAX_SETUP_EXAMPLES = 200;
export const MAX_REPLY_INSTRUCTIONS = 10_000;

export type SetupPreferences = {
  reply_length: "short" | "balanced" | "detailed";
  default_tone: "context_aware" | "warm" | "direct" | "playful";
  emoji_level: "none" | "minimal" | "natural";
  preferred_language: string;
  match_customer_language: boolean;
  clarify_incomplete_context: boolean;
  default_adjustment: "none" | "shorter" | "direct" | "playful";
};
export type SetupVoice = {
  voice_description: string; reply_instructions: string; business_facts: string;
  preferred_phrases: string[]; avoided_phrases: string[]; sign_off_style: string;
};
export type SetupExample = {
  customer_message: string; ideal_reply: string; context_note: string; category: string;
  platform: "all" | "ai-workspace" | "whatsapp-web" | "fake-chat"; is_active: boolean;
};
export type AiSetup = { format: "oxyyra-ai-setup"; version: 1; name: string;
  preferences: SetupPreferences; voice: SetupVoice; examples: SetupExample[] };

function object(value: unknown, path: string, keys: string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${path} must be an object.`);
  const row = value as Record<string, unknown>;
  if (Object.keys(row).some((key) => !keys.includes(key))) throw new Error(`${path} contains an unsupported field.`);
  return row;
}
function text(value: unknown, path: string, maximum: number, minimum = 0): string {
  if (typeof value !== "string" || value.length > maximum || value.trim().length < minimum || value.includes("\0"))
    throw new Error(`${path} must contain ${minimum}–${maximum} characters. Nothing has been shortened.`);
  return value;
}
function choice<T extends string>(value: unknown, path: string, allowed: readonly T[]): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) throw new Error(`${path} has an unsupported choice.`);
  return value as T;
}
function toggle(value: unknown, path: string): boolean {
  if (typeof value !== "boolean") throw new Error(`${path} must be true or false.`);
  return value;
}
function phrases(value: unknown, path: string): string[] {
  if (!Array.isArray(value) || value.length > MAX_PHRASES) throw new Error(`${path} allows up to ${MAX_PHRASES} phrases.`);
  return value.map((item) => {
    const phrase = text(item, path, 120, 1);
    if (/[\r\n,]/.test(phrase) || phrase.trim() !== phrase) throw new Error(`${path}: use separate, trimmed phrases without commas or line breaks.`);
    return phrase;
  });
}
export function validateSetupFields(preferences: unknown, voice: unknown) {
  const p = object(preferences, "Reply preferences", ["reply_length", "default_tone", "emoji_level", "preferred_language", "match_customer_language", "clarify_incomplete_context", "default_adjustment"]);
  const v = object(voice, "Writing profile", ["voice_description", "reply_instructions", "business_facts", "preferred_phrases", "avoided_phrases", "sign_off_style"]);
  return {
    preferences: {
      reply_length: choice(p.reply_length, "Message length", ["short", "balanced", "detailed"]),
      default_tone: choice(p.default_tone, "Default tone", ["context_aware", "warm", "direct", "playful"]),
      emoji_level: choice(p.emoji_level, "Emojis", ["none", "minimal", "natural"]),
      preferred_language: text(p.preferred_language, "Preferred language", 80, 1),
      match_customer_language: toggle(p.match_customer_language, "Match customer's language"),
      clarify_incomplete_context: toggle(p.clarify_incomplete_context, "Ask when context is missing"),
      default_adjustment: choice(p.default_adjustment, "Quick adjustment", ["none", "shorter", "direct", "playful"]),
    },
    voice: {
      voice_description: text(v.voice_description, "How should replies feel?", 2000),
      reply_instructions: text(v.reply_instructions, "Instructions & boundaries", MAX_REPLY_INSTRUCTIONS),
      business_facts: text(v.business_facts, "Business facts", 6000),
      sign_off_style: text(v.sign_off_style, "Reply ending", 300),
      preferred_phrases: phrases(v.preferred_phrases, "Phrases you like"),
      avoided_phrases: phrases(v.avoided_phrases, "Phrases to avoid"),
    },
  };
}
export function parseAiSetup(contents: string): AiSetup {
  if (new TextEncoder().encode(contents).length > MAX_SETUP_BYTES) throw new Error("Choose a plugin file smaller than 1 MB.");
  let value: unknown;
  try { value = JSON.parse(contents.replace(/^\uFEFF/, "")); }
  catch { throw new Error("That file is not valid JSON. Choose an Oxyyra plugin file."); }
  const row = object(value, "Plugin file", ["format", "version", "name", "preferences", "voice", "examples", "source_document", "store"]);
  if (row.format !== "oxyyra-ai-setup" || row.version !== 1) throw new Error("This plugin format or version is not supported. Use an Oxyyra version 1 plugin.");
  const fields = validateSetupFields(row.preferences, row.voice);
  if (!Array.isArray(row.examples) || row.examples.length > MAX_SETUP_EXAMPLES) throw new Error(`A plugin can contain up to ${MAX_SETUP_EXAMPLES} examples.`);
  const examples = row.examples.map((item, index) => {
    const path = `Example ${index + 1}`;
    const e = object(item, path, ["customer_message", "ideal_reply", "context_note", "category", "platform", "is_active"]);
    return { customer_message: text(e.customer_message, `${path}: incoming message`, 4000, 2),
      ideal_reply: text(e.ideal_reply, `${path}: ideal reply`, 4000, 2),
      context_note: text(e.context_note, `${path}: context note`, 1000), category: text(e.category, `${path}: category`, 60),
      platform: choice(e.platform, `${path}: channel`, ["all", "ai-workspace", "whatsapp-web", "fake-chat"]),
      is_active: toggle(e.is_active, `${path}: active`), };
  });
  // Store metadata is display-only, just like archival source text. Neither can
  // change ownership, subscriptions or instructions sent to the AI.
  if (row.source_document !== undefined) {
    const source = object(row.source_document, "Source document", ["filename", "content"]);
    text(source.filename, "Source filename", 255); text(source.content, "Source document", MAX_SETUP_BYTES);
  }
  return { format: "oxyyra-ai-setup", version: 1, name: text(row.name, "Plugin name", 100, 1), ...fields, examples };
}
export function exampleKey(example: { customer_message: string; ideal_reply: string; context_note: string; category: string; platform: string }) {
  return JSON.stringify([example.customer_message, example.ideal_reply, example.context_note, example.category, example.platform]);
}
export function newSetupExamples(incoming: SetupExample[], existing: Parameters<typeof exampleKey>[0][]): SetupExample[] {
  const seen = new Set(existing.map(exampleKey));
  return incoming.filter((item) => { const key = exampleKey(item); if (seen.has(key)) return false; seen.add(key); return true; });
}
