"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import SettingsSelect from "./settings-select";

// This account preference is not imported, reset or replaced with a personality.
export default function ReplyIdeasSettings({ userId }: { userId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [count, setCount] = useState(3);
  const [savedCount, setSavedCount] = useState(3);
  const [ideaLimit, setIdeaLimit] = useState(3);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    void (async () => {
      try {
        const { data, error } = await supabase.rpc("my_reply_idea_settings");
        if (error) throw error;
        if (cancelled) return;
        if (![1,2,3].includes(data?.limit) || ![1,2,3].includes(data?.count) || data.count>data.limit) throw new Error("invalid_reply_settings");
        const value = data.count;
        setIdeaLimit(data.limit);
        setCount(value); setSavedCount(value); setNotice("");
      } catch {
        if (!cancelled) {
          setLoadFailed(true);
          setNotice("Reply ideas could not be loaded. Refresh to try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [supabase, userId]);

  async function save() {
    setSaving(true); setNotice("");
    try {
      const { data, error } = await supabase.rpc("save_my_reply_idea_count", { p_count: count });
      if (error || data !== count) throw new Error("save_failed");
      setSavedCount(count);
      setNotice(`${count} reply ${count === 1 ? "idea" : "ideas"} saved for Mini and the extension. Applies to your next generation.`);
    } catch {
      setNotice("Could not save reply ideas. Your saved choice is unchanged.");
    } finally { setSaving(false); }
  }

  return <section className="my-ai-reply-ideas">
    <div className="my-ai-setting-row"><div className="my-ai-row-label"><strong>Reply ideas</strong><small>Mini & extension. Fewer ideas use fewer output tokens.</small></div><div className="my-ai-row-control">
    <SettingsSelect label="Number of reply ideas" value={count} disabled={loading || loadFailed || saving}
      onChange={value => { setCount(Number(value)); setNotice(""); }}>
      <option value="1" data-detail="Lowest output-token use">1 reply idea</option>
      <option value="2" disabled={ideaLimit<2} data-detail={ideaLimit<2 ? "Upgrade to Pro or Team" : "A second option to compare"}>2 reply ideas</option>
      <option value="3" disabled={ideaLimit<3} data-detail={ideaLimit<3 ? "Upgrade to Team" : "More variety"}>3 reply ideas</option>
    </SettingsSelect>
    <button type="button" className="my-ai-quiet-button" aria-label="Save reply ideas" disabled={loading || loadFailed || saving || count === savedCount} onClick={() => void save()}>{saving ? "Saving…" : "Save"}</button>
    </div></div>
    <p className="my-ai-account-note">Your plan allows up to {ideaLimit} reply {ideaLimit===1 ? "idea" : "ideas"} per generation. One generation = one credit. Saved for all plugins; Workspace is unchanged.</p>
    {notice && <p className="my-ai-feedback" role="status" aria-live="polite">{notice}</p>}
  </section>;
}
