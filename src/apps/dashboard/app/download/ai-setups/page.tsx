import DownloadNav from "../download-nav";
import ShopClient from "./shop-client";
import { createClient } from "../../../lib/supabase/server";
import styles from "../downloads.module.css";
import { listSetupProducts,getSetupProduct } from "../../../lib/setup-catalog-server";
import type { SetupProduct } from "../../../lib/setup-catalog";
import { androidAccountError } from "../../../lib/android-checkout";
export const metadata = {
  title: "AI Plugins · Oxyyra",
  description:
    "Ready-made voices, instructions and reply examples for your Oxyyra workspace.",
};
export default async function SetupShop({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string; payment?: string; receipt?: string; android_user?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  let catalogError = false;
  const [products, auth] = await Promise.all([
    listSetupProducts(supabase).catch((): SetupProduct[] => { catalogError = true; return []; }),
    supabase.auth.getUser(),
  ]);
  const user = auth.data.user;
  const accountError=androidAccountError(params.android_user,user?.id);
  let owned: string[] = [];
  let active: string | null = null;
  let loadError = false;
  if (user) {
    const [purchases, selected, selection, profile] = await Promise.all([
      supabase
        .from("ai_setup_purchases")
        .select("setup_id")
        .eq("user_id", user.id),
      supabase
        .from("user_ai_active_setups")
        .select("setup_id,profile_version,setup_version")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase.from("user_ai_setup_selections").select("source,setup_id").eq("user_id",user.id).maybeSingle(),
      supabase
        .from("user_ai_voice_profiles")
        .select("profile_version")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    loadError = Boolean(purchases.error || selected.error || profile.error || selection.error);
    owned = (purchases.data ?? []).map((item) => item.setup_id);
    const hidden=await Promise.all(owned.filter(id=>!products.some(p=>p.id===id)).map(id=>getSetupProduct(supabase,id,true).catch(()=>null)));
    hidden.forEach(item=>{if(item)products.push(item.product);});
    if (
      !loadError &&
      selected.data?.profile_version === profile.data?.profile_version &&
      selected.data?.setup_version === products.find((item) => item.id === selected.data?.setup_id)?.version
    )
      active = selected.data?.setup_id ?? null;
    if (selection.data) active=selection.data.source==="purchased" ? selection.data.setup_id : null;
  }
  return (
    <main className={styles.page}>
      <DownloadNav shop />
      <h1 className={styles.visuallyHidden}>AI Plugins</h1>
      <ShopClient
        expectedUser={params.android_user}
        accountError={accountError}
        receipt={params.receipt}
        signedIn={Boolean(user)}
        products={products}
        catalogError={catalogError}
        initialCurrency="USD"
        owned={owned}
        active={active}
        loadError={loadError}
        initialSetup={params.setup}
        payment={params.payment}
      />
    </main>
  );
}
