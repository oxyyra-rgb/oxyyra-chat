import {publicPageMetadata} from "../../lib/seo";
import Link from "next/link";
import PublicPricing,{type PublicPlan} from "../public-pricing";
import PublicSiteNav from "../public-site-nav";
import PublicSiteFooter from "../public-site-footer";
import PublicPageTransition from "../public-page-transition";
import {createClient} from "../../lib/supabase/server";
import home from "../landing-page.module.css";
import styles from "../public-guide.module.css";

export const metadata=publicPageMetadata("/pricing","Pricing | Oxyyra Chat","Compare Oxyyra plans for Workspace, the browser extension and Windows Mini. Start with five shared free generations and choose the plan that fits.");

export default async function PricingPage(){
 const supabase=await createClient();
 let plans:PublicPlan[]=[];
 try{const result=await supabase.rpc("public_subscription_catalogue");if(!result.error&&Array.isArray(result.data))plans=result.data;}
 catch{console.error("Public pricing catalogue unavailable");}
 return <PublicPageTransition><div className={home.scene}><PublicSiteNav active="pricing"/><main>
  <PublicPricing plans={plans} standalone/>
  <section className={styles.pricingHelp} aria-labelledby="pricing-help-title"><div><span className={styles.eyebrow}>QUICK ANSWERS</span><h2 id="pricing-help-title">New to Oxyyra?</h2><p>See how a message becomes your next draft.</p><Link className={styles.textLink} href="/how-it-works">How it works <span aria-hidden="true">↗</span></Link></div><div className={styles.faq}>
   <details><summary>What is one generation?</summary><p>One Workspace answer or request for reply ideas. Idea counts depend on your plan. Copying or inserting an idea costs no extra generation.</p></details>
   <details><summary>How does the free trial work?</summary><p>Five successful generations per account, shared across Workspace, extension and Mini—not per tool. This is a lifetime allowance. Failed attempts don’t count; attachments depend on your plan.</p></details>
   <details><summary>What happens after I choose?</summary><p>Sign in, review your selected plan in Billing, then confirm checkout. Choosing a plan does not charge you.</p></details>
  </div></section>
 </main><PublicSiteFooter/></div></PublicPageTransition>;
}
