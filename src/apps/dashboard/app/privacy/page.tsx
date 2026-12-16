import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import Link from "next/link";
import {publicPageMetadata} from "../../lib/seo";

export const metadata=publicPageMetadata("/privacy","Privacy Policy | Oxyyra Chat","Learn how Oxyyra handles account details, conversation context, reply suggestions and usage data, with clear information about privacy and human control.");

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <nav className="privacy-nav">
        <Link href="/">
          <img src="/oxyyra-mark.svg" alt="" />
          <strong>Oxyyra</strong>
        </Link>
        <Link href="/download">
          <ArrowLeft size={14} /> Downloads
        </Link>
      </nav>

      <article className="privacy-document">
        <header>
          <span>
            <ShieldCheck size={15} /> Privacy at Oxyyra
          </span>
          <h1>Clear data use. Human control.</h1>
          <p>Effective August 2, 2026 · Updated October 28, 2026</p>
        </header>

        <section>
          <h2>What Oxyyra does</h2>
          <p>
            Oxyyra is an AI reply assistant for human moderators on chat
            moderation platforms. Its browser extension reads visible text in
            an active supported conversation or an area the user selects on an
            enabled website. That context is used to prepare reply suggestions.
          </p>
        </section>

        <section>
          <h2>Information we process</h2>
          <p>
            We process account details used for authentication, the
            conversation text submitted for reply generation, generated reply
            suggestions, usage records needed to operate subscription limits,
            and workspace or reply history saved to the user&apos;s account. During
            signup, a date of birth is checked to confirm adult eligibility. We
            retain the confirmation and time of confirmation rather than
            displaying the exact birth date in the public profile.
          </p>
        </section>

        <section>
          <h2>Why we process it</h2>
          <p>
            This information is used to authenticate users, generate relevant
            replies, display saved history, secure the service, troubleshoot
            problems, and apply plan usage limits. Oxyyra does not use chat
            content for advertising and does not sell personal information.
          </p>
        </section>

        <section>
          <h2>How the browser extension behaves</h2>
          <p>
            The extension works beside supported chat moderation platforms,
            with built-in readers and optional manual area selection. Site
            access is limited by browser permissions, and compatibility varies
            by website. Included conversation context is sent to Oxyyra&apos;s
            service when reply generation is requested, including requests
            triggered by automatic mode if the user enables it. The extension
            never sends a chat message automatically. Insertion starts only
            after the user clicks Insert; the user reviews and sends the message.
          </p>
        </section>

        <section>
          <h2>Service providers and security</h2>
          <p>
            Oxyyra uses service providers, including Supabase for account and
            application data and xAI for AI reply generation. Data is sent only
            as needed to provide these functions. We use access controls and
            encrypted network connections designed to protect information in
            transit and restrict account data to authorized users.
          </p>
        </section>

        <section>
          <h2>Retention and your choices</h2>
          <p>
            Saved history remains associated with the user&apos;s account until it
            is deleted or the account is removed, subject to operational and
            legal retention requirements. Users can manage their account and
            request assistance through Help &amp; Support inside Oxyyra.
          </p>
        </section>

        <footer>
          <LockKeyhole size={18} />
          <p>
            Questions about privacy can be submitted through Help &amp; Support
            after signing in.
          </p>
          <Link href="/login">Open Oxyyra</Link>
        </footer>
      </article>
    </main>
  );
}
