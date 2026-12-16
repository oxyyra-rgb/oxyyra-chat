"use client";

import {Send} from "lucide-react";
import {useId,type FormEvent} from "react";
import SettingsSelect from "../settings/settings-select";

export default function SupportRequestForm({category,platform,subject,description,onCategory,onPlatform,onSubject,onDescription,onSubmit,submitting,available,notice}: {
  category:string; platform:string; subject:string; description:string;
  onCategory:(value:string)=>void; onPlatform:(value:string)=>void;
  onSubject:(value:string)=>void; onDescription:(value:string)=>void;
  onSubmit:(event:FormEvent<HTMLFormElement>)=>void;
  submitting:boolean; available:boolean; notice:string;
}) {
  const id=useId();
  return <form className="support-form" onSubmit={onSubmit}>
    <div>
      <label>Issue type
        <SettingsSelect label="Issue type" value={category} onChange={onCategory} disabled={submitting}>
          <option value="extension">Browser extension</option><option value="ai_workspace">AI Workspace</option>
          <option value="billing">Billing and usage</option><option value="team">Team members</option>
          <option value="account">Account and devices</option><option value="privacy">Privacy and safety</option>
          <option value="other">Something else</option>
        </SettingsSelect>
      </label>
      <label>Platform
        <SettingsSelect label="Support platform" value={platform} onChange={onPlatform} disabled={submitting}>
          <option value="whatsapp-web">WhatsApp Web</option><option value="ai-workspace">AI Workspace</option>
          <option value="dashboard">Oxyyra dashboard</option><option value="other">Other</option>
        </SettingsSelect>
      </label>
    </div>
    <label htmlFor={`${id}-subject`}><span id={`${id}-subject-label`}>Short summary</span>
      <input id={`${id}-subject`} aria-labelledby={`${id}-subject-label`} name="subject" minLength={3} maxLength={160} required value={subject} disabled={submitting}
        onChange={event=>onSubject(event.target.value)} placeholder="Example: Extension cannot detect the open chat"/>
    </label>
    <label htmlFor={`${id}-description`}><span id={`${id}-description-label`}>What happened?</span>
      <textarea id={`${id}-description`} aria-labelledby={`${id}-description-label`} name="description" minLength={10} maxLength={6000} required value={description} disabled={submitting}
        onChange={event=>onDescription(event.target.value)} placeholder="Tell us what you expected, what happened instead, and the exact error message."/>
    </label>
    <p className="support-request-privacy">Don’t include passwords, payment card details or private chat content.</p>
    {!available && <div className="support-form-warning" role="alert">Support is temporarily unavailable. Refresh this page and try again. You can also email support@oxyyra.com.</div>}
    {notice && <div className="support-form-notice" role="status">{notice}</div>}
    <button disabled={submitting||!available} type="submit"><Send size={15}/>{submitting?"Creating request…":"Create support request"}</button>
  </form>;
}
