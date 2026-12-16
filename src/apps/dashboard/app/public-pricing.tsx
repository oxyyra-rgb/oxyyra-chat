"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import SubscriptionPlanCard, { type SubscriptionCardPlan } from "../../../packages/shared/ui/subscription-plan-card";
import { billingIntent } from "../lib/billing-intent";
import styles from "./public-pricing.module.css";

export type PublicPlan = SubscriptionCardPlan & { kes_cents: number; usd_cents: number; additional_seat_kes_cents: number; additional_seat_usd_cents: number };
const money = (amount: number, currency: string) => new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount / 100);

export default function PublicPricing({ plans,standalone=false }: { plans: PublicPlan[];standalone?:boolean }) {
  const [currency, setCurrency] = useState<"USD" | "KES">("USD");
  const Heading=standalone?"h1":"h2";
  return <section id="pricing" className={styles.section} aria-labelledby="public-pricing-title">
    <div className={styles.heading}>
      <div><p className={styles.eyebrow}>MONTHLY PLANS</p><Heading id="public-pricing-title">Find your plan.</Heading><p>One plan. All your Oxyyra tools.</p></div>
      <div className={styles.currencies} role="group" aria-label="Pricing display currency">{(["USD", "KES"] as const).map(value => <button type="button" key={value} aria-pressed={currency === value} onClick={() => setCurrency(value)}>{value}</button>)}</div>
    </div>
    <p className={styles.note}>Billed in KES · M-PESA or card</p>
    {plans.length ? <div className={styles.grid}>{plans.map(plan => {
      const intent = billingIntent(plan.id, currency);
      const seats = currency === "KES" ? plan.additional_seat_kes_cents : plan.additional_seat_usd_cents;
      return <SubscriptionPlanCard key={plan.id} plan={plan} price={money(currency === "KES" ? plan.kes_cents : plan.usd_cents, currency)}
        additionalSeats={seats > 0 ? money(seats, currency) : undefined}
        action={<Link className={styles.choose} href={`/login?next=${encodeURIComponent(intent.next)}`}>Choose {plan.name}<ArrowUpRight size={15} aria-hidden="true" /></Link>}>
        <p className={styles.charge}>Billed {money(plan.kes_cents, "KES")}/mo before offers</p>
      </SubscriptionPlanCard>;
    })}</div> : <p className={styles.unavailable}>Prices couldn’t load just now. <a href="/pricing">Refresh pricing</a> or <Link href="/billing">view plans after sign-in</Link>.</p>}
    <p className={styles.footnote}><Link href="/signup">Try 5 free generations</Link> — shared across all tools, once per account.</p>
    <details className={styles.details}><summary>Usage & billing details</summary><p>One generation = one Workspace answer or request for reply ideas. Idea counts and allowances vary by plan.</p><p>USD estimates use US$1 = KSh130. You pay in KES; your bank sets the final conversion. M-PESA renews manually; card payments renew monthly until canceled. Eligible offers appear after sign-in, before payment.</p></details>
  </section>;
}
