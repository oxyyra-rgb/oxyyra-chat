import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import VortexBackground from "./vortex-background";
import PublicPageTransition from "./public-page-transition";

export default function AuthScene({ children, signup = false, label }: { children: ReactNode; signup?: boolean; label?: string }) {
  return <PublicPageTransition><main className={`auth-minimal${signup ? " signup-page" : ""}`}>
    <div className="auth-minimal-frame">
      <VortexBackground />
      <Link href="/" className="auth-minimal-brand" aria-label="Oxyyra home" transitionTypes={["public-auth"]}>
        <Image src="/oxyyra-mark.svg" alt="" width={29} height={29} />
        <span>Oxyyra</span><span className="auth-minimal-chat-pill">Chat</span>
      </Link>
      <section className="auth-minimal-panel" aria-label={label ?? (signup ? "Create your account" : "Log in")}>
        <div className="auth-minimal-content">{children}</div>
      </section>
      <footer className="auth-minimal-footer"><Link href="/privacy">Privacy policy</Link></footer>
    </div>
  </main></PublicPageTransition>;
}

export function AuthSceneMark() {
  return <Image className="auth-minimal-mark" src="/oxyyra-mark.svg" width={30} height={30} alt="" />;
}
