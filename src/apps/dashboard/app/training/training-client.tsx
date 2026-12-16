"use client";

import { ArrowLeft, BookOpen, Check, LayoutDashboard, LockKeyhole, MessageSquareText, Plus, Save, Sparkles, Trash2, WandSparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import MobileDashboardMenu from "../mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "../sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "../sidebar-recent-chats";
import { createClient } from "../../lib/supabase/client";

type TrainingExample = {
  id: string;
  customer_message: string;
  ideal_reply: string;
  context_note: string;
  created_at: string;
};

const splitPhrases = (value: string) =>
  value
    .split(/[\n,]/)
    .map((phrase) => phrase.trim())
    .filter(Boolean)
    .slice(0, 20);

export default function TrainingClient({
  displayName,
  initials,
  organizationName,
  organizationInitials,
}: {
  displayName: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
}) {
  const [voiceDescription, setVoiceDescription] = useState("");
  const [preferredPhrases, setPreferredPhrases] = useState("");
  const [avoidedPhrases, setAvoidedPhrases] = useState("");
  const [signOffStyle, setSignOffStyle] = useState("");
  const [tone, setTone] = useState("context_aware");
  const [replyLength, setReplyLength] = useState("balanced");
  const [examples, setExamples] = useState<TrainingExample[]>([]);
  const [customerMessage, setCustomerMessage] = useState("");
  const [idealReply, setIdealReply] = useState("");
  const [contextNote, setContextNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<"voice" | "example" | null>(null);
  const [notice, setNotice] = useState("");

  const loadTraining = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [voiceResult, examplesResult, preferencesResult] = await Promise.all([
      supabase
        .from("user_ai_voice_profiles")
        .select(
          "voice_description,preferred_phrases,avoided_phrases,sign_off_style",
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("user_ai_training_examples")
        .select("id,customer_message,ideal_reply,context_note,created_at")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("user_preferences")
        .select("default_tone,reply_length")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    if (voiceResult.data) {
      setVoiceDescription(voiceResult.data.voice_description ?? "");
      setPreferredPhrases(
        (voiceResult.data.preferred_phrases ?? []).join(", "),
      );
      setAvoidedPhrases((voiceResult.data.avoided_phrases ?? []).join(", "));
      setSignOffStyle(voiceResult.data.sign_off_style ?? "");
    }
    setExamples((examplesResult.data ?? []) as TrainingExample[]);
    if (preferencesResult.data) {
      setTone(preferencesResult.data.default_tone ?? "context_aware");
      setReplyLength(preferencesResult.data.reply_length ?? "balanced");
    }
    if (
      voiceResult.error ||
      examplesResult.error ||
      preferencesResult.error
    ) {
      setNotice(
        "AI training storage is not ready yet. Apply the latest Supabase migration, then refresh.",
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadTraining();
  }, [loadTraining]);

  async function saveVoice() {
    setSaving("voice");
    setNotice("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [voiceResult, preferenceResult] = await Promise.all([
      supabase.from("user_ai_voice_profiles").upsert(
        {
          user_id: user.id,
          voice_description: voiceDescription.trim(),
          preferred_phrases: splitPhrases(preferredPhrases),
          avoided_phrases: splitPhrases(avoidedPhrases),
          sign_off_style: signOffStyle.trim(),
        },
        { onConflict: "user_id" },
      ),
      supabase.from("user_preferences").upsert(
        {
          user_id: user.id,
          default_tone: tone,
          reply_length: replyLength,
        },
        { onConflict: "user_id" },
      ),
    ]);

    setNotice(
      voiceResult.error || preferenceResult.error
        ? "Your AI voice could not be saved."
        : "Your personal AI voice is saved and will shape new replies.",
    );
    setSaving(null);
  }

  async function addExample() {
    if (customerMessage.trim().length < 2 || idealReply.trim().length < 2) {
      setNotice("Add both the incoming message and the reply you would send.");
      return;
    }
    setSaving("example");
    setNotice("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("user_ai_training_examples")
      .insert({
        user_id: user.id,
        customer_message: customerMessage.trim(),
        ideal_reply: idealReply.trim(),
        context_note: contextNote.trim(),
      })
      .select("id,customer_message,ideal_reply,context_note,created_at")
      .single();

    if (error || !data) {
      setNotice("That example could not be saved.");
    } else {
      setExamples((current) => [data as TrainingExample, ...current]);
      setCustomerMessage("");
      setIdealReply("");
      setContextNote("");
      setNotice("Example learned. It will influence future reply style.");
    }
    setSaving(null);
  }

  async function removeExample(id: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("user_ai_training_examples")
      .delete()
      .eq("id", id);
    if (error) {
      setNotice("That example could not be removed.");
      return;
    }
    setExamples((current) => current.filter((example) => example.id !== id));
  }

  return (
    <main className="app-shell training-shell">
      <MobileDashboardMenu />
      <aside className="sidebar">
        <div className="brand">
          <img src="/oxyyra-mark.svg" alt="" />
          <strong>Oxyyra</strong>
          <span className="product-pill">Chat</span>
        </div>
        <SidebarIdentityMenu workspace initials={organizationInitials} name={organizationName} detail="Primary workspace" />
        
        <SearchButton />
        <nav>
          <div className="nav-group">
            <p>Workspace</p>
            <Link className="nav-item" href="/">
              <LayoutDashboard size={17} /><span>Overview</span>
            </Link>
            <Link className="nav-item" href="/workspace">
              <Sparkles size={17} /><span>AI workspace</span>
            </Link>
            <Link className="nav-item" href="/history">
              <MessageSquareText size={17} /><span>Reply history</span>
            </Link>
            <Link className="nav-item active" href="/training">
              <WandSparkles size={17} /><span>Train your AI</span>
            </Link>
          </div>
          <SidebarRecentChats />
        </nav>
        <div className="sidebar-bottom">
          <SidebarSupportLink />
          <SidebarIdentityMenu initials={initials} name={displayName} detail="Member" />
        </div>
      </aside>

      <section className="main-column training-main">
        <header className="topbar">
          <Link className="ghost-button" href="/">
            <ArrowLeft size={14} /> Overview
          </Link>
        </header>

        <div className="training-content">
          <section className="training-intro">
            <div>
              <p>MAKE IT SOUND LIKE YOU</p>
              <h2>
                The owner&apos;s knowledge.
                <br />
                <em>Your personal voice.</em>
              </h2>
            </div>
            <div className="training-layers">
              <span>
                <LockKeyhole size={17} />
                <i><strong>Owner foundation</strong>Protected examples, safety, and moderation logic</i>
                <b>Always on</b>
              </span>
              <span>
                <Sparkles size={17} />
                <i><strong>Your voice layer</strong>{examples.length} saved conversation {examples.length === 1 ? "example" : "examples"}</i>
                <b>{examples.length || voiceDescription ? "Learning" : "Ready"}</b>
              </span>
            </div>
          </section>

          {notice && <div className="training-notice">{notice}</div>}

          <div className="training-grid">
            <section className="training-card training-voice-card">
              <header>
                <span><Sparkles size={18} /></span>
                <div><h3>Describe your voice</h3><p>Tell Oxyyra how your replies should feel.</p></div>
              </header>
              <label>
                How should the AI sound?
                <textarea
                  value={voiceDescription}
                  onChange={(event) => setVoiceDescription(event.target.value)}
                  placeholder="Example: Calm, confident and warm. Be direct without sounding cold. Acknowledge feelings before giving the solution."
                  maxLength={2000}
                />
              </label>
              <div className="training-field-row">
                <label>
                  Default tone
                  <select value={tone} onChange={(event) => setTone(event.target.value)}>
                    <option value="context_aware">Context-aware</option>
                    <option value="warm">Warm</option>
                    <option value="direct">Direct</option>
                    <option value="playful">Playful</option>
                  </select>
                </label>
                <label>
                  Reply length
                  <select value={replyLength} onChange={(event) => setReplyLength(event.target.value)}>
                    <option value="short">Short</option>
                    <option value="balanced">Balanced</option>
                    <option value="detailed">Detailed</option>
                  </select>
                </label>
              </div>
              <label>
                Phrases you like
                <input
                  value={preferredPhrases}
                  onChange={(event) => setPreferredPhrases(event.target.value)}
                  placeholder="Got you, Let me check that, Happy to help"
                />
              </label>
              <label>
                Phrases to avoid
                <input
                  value={avoidedPhrases}
                  onChange={(event) => setAvoidedPhrases(event.target.value)}
                  placeholder="Dear customer, Kindly be informed, Unfortunately"
                />
              </label>
              <label>
                How do you usually end a reply?
                <input
                  value={signOffStyle}
                  onChange={(event) => setSignOffStyle(event.target.value)}
                  placeholder="Example: End naturally without a formal sign-off."
                  maxLength={300}
                />
              </label>
              <button type="button" onClick={() => void saveVoice()} disabled={saving === "voice" || loading}>
                {saving === "voice" ? <Sparkles className="spin" size={15} /> : <Save size={15} />}
                Save my AI voice
              </button>
            </section>

            <section className="training-card training-example-card">
              <header>
                <span><BookOpen size={18} /></span>
                <div><h3>Teach by example</h3><p>Show the AI a message and the reply you would send.</p></div>
              </header>
              <label>
                Incoming message
                <textarea
                  value={customerMessage}
                  onChange={(event) => setCustomerMessage(event.target.value)}
                  placeholder="Paste an example message here…"
                  maxLength={4000}
                />
              </label>
              <label>
                Your ideal reply
                <textarea
                  value={idealReply}
                  onChange={(event) => setIdealReply(event.target.value)}
                  placeholder="Write exactly how you would reply…"
                  maxLength={4000}
                />
              </label>
              <label>
                Context note <span>Optional</span>
                <input
                  value={contextNote}
                  onChange={(event) => setContextNote(event.target.value)}
                  placeholder="Example: Use this approach for refunds."
                  maxLength={1000}
                />
              </label>
              <button type="button" onClick={() => void addExample()} disabled={saving === "example"}>
                {saving === "example" ? <Sparkles className="spin" size={15} /> : <Plus size={15} />}
                Add training example
              </button>
            </section>
          </div>

          <section className="training-library">
            <header>
              <div>
                <span><Check size={17} /></span>
                <div><h3>Your learned examples</h3><p>These shape your replies on top of the owner&apos;s protected knowledge.</p></div>
              </div>
              <b>{examples.length} examples</b>
            </header>
            {loading ? (
              <div className="training-empty">Loading your AI voice…</div>
            ) : examples.length === 0 ? (
              <div className="training-empty">
                <BookOpen size={24} />
                <strong>No examples yet</strong>
                <span>Add the first message and ideal reply above.</span>
              </div>
            ) : (
              <div className="training-example-list">
                {examples.map((example) => (
                  <article key={example.id}>
                    <div>
                      <span>Incoming message</span>
                      <p>{example.customer_message}</p>
                    </div>
                    <div>
                      <span>Your preferred reply</span>
                      <p>{example.ideal_reply}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove training example"
                      onClick={() => void removeExample(example.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
