import Link from "next/link";
import type {ReactNode} from "react";
import styles from "./landing-page.module.css";

export default function PublicSiteFooter({children}:{children?:ReactNode}) {
 return <footer className={styles.footer}><Link href="/">Oxyyra Chat</Link>{children}<nav className={styles.footerLinks} aria-label="Footer navigation"><Link href="/how-it-works">How it works</Link><Link href="/pricing">Pricing</Link><Link href="/download">Downloads</Link><Link href="/privacy">Privacy</Link></nav></footer>;
}
