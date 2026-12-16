import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { createClient } from "../../lib/supabase/server";
import styles from "./downloads.module.css";
export default async function DownloadNav({
  shop = false,
}: {
  shop?: boolean;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return (
    <nav className={styles.nav} aria-label="Download navigation">
      <Link className={styles.brand} href="/">
        <Image src="/oxyyra-mark.svg" alt="" width={32} height={32} />
        <strong>Oxyyra</strong>
        <span>{shop ? "AI Plugins" : "Downloads"}</span>
      </Link>
      <div>
        <Link className={styles.back} href={shop ? "/download" : "/"}>
          <ArrowLeft size={14} />
          {shop ? "Downloads" : "Back home"}
        </Link>
        <Link
          className={styles.account}
          href={
            user
              ? "/settings"
              : `/login?next=${encodeURIComponent(shop ? "/download/ai-setups" : "/download")}`
          }
        >
          {user ? "My settings" : "Sign in"}
          <ArrowRight size={14} />
        </Link>
      </div>
    </nav>
  );
}
