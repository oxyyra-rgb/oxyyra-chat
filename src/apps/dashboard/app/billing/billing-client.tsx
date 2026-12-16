"use client";

import { ArrowUpRight, ChevronRight, CircleHelp, CreditCard, Gauge, LayoutDashboard, Laptop, MessageSquareText, ReceiptText, Sparkles, Trash2, WalletCards } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import {
  forgetCurrentDevice,
  getDeviceLabel,
  getCurrentDeviceHash,
} from "../../lib/device";
import MobileDashboardMenu from "../mobile-dashboard-menu";
import { SearchButton, SidebarIdentityMenu } from "../sidebar-tools";
import SidebarRecentChats, { SidebarSupportLink } from "../sidebar-recent-chats";
import SettingsSelect from "../settings/settings-select";
import ReceiptHistory from "./receipt-history";
import {useAiCredits} from "../ai-credits";
import {currentSubscriptionPrice} from "../../lib/billing-display";
import SubscriptionPlanCard from "../../../../packages/shared/ui/subscription-plan-card";
import styles from "./selected-plan.module.css";

type Currency = "USD" | "KES";
type PlanPrice = { plan_id: string; currency: Currency; price_cents: number; additional_seat_price_cents: number };
function money(cents: number, currency: string) {
  return new Intl.NumberFormat("en", { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(cents / 100);
}

type Plan = {
  id: string;
  name: string;
  price_cents: number;
  currency: string;
  billing_interval: "day" | "monthly";
  monthly_action_limit: number;
  included_seats: number;
  additional_seat_price_cents: number;
  device_limit_per_user: number;
  features: string[];
};

type Subscription = {
  billing_provider: string | null;
  provider_customer_id: string | null;
  plan_id: string;
  status: string;
  additional_seats: number;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  billing_currency: Currency;
  billing_amount_cents: number | null;
  provider_subscription_id: string | null;
};

type UsageEvent = {
  estimated_cost_micros: number;
  source: "reply_generation" | "workspace_chat";
};

type UserDevice = {
  id: string;
  device_key_hash: string;
  label: string;
  last_seen_at: string;
  created_at: string;
};

export type BillingUser = {
  organizationId: string;
  displayName: string;
  initials: string;
  organizationName: string;
  organizationInitials: string;
  role: string;
  roleLabel: string;
  adminAccess?: boolean;
};

export default function BillingClient({ data, initialCurrency = "USD", initialPlan = "" }: { data: BillingUser; initialCurrency?: Currency; initialPlan?: string }) {
  const {balance}=useAiCredits();
  const supabase = useMemo(() => createClient(), []);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [prices, setPrices] = useState<PlanPrice[]>([]);
  const [quotes,setQuotes]=useState<Record<string,import("../../../../packages/shared/src/commerce").Quote>>({});
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [usage, setUsage] = useState<UsageEvent[]>([]);
  const [devices, setDevices] = useState<UserDevice[]>([]);
  const [currentDeviceHash, setCurrentDeviceHash] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkoutPlanId, setCheckoutPlanId] = useState("");
  const [notice, setNotice] = useState("");
  const [testPlanEligible, setTestPlanEligible] = useState(false);
  const canManage = data.role === "owner" || data.role === "admin";
  const selectedPlan = plans.find(plan => plan.id === initialPlan && plan.id !== "day");
  const selectedQuote = selectedPlan ? quotes[selectedPlan.id] : undefined;
  const selectedKesPrice = selectedPlan ? prices.find(price => price.plan_id === selectedPlan.id && price.currency === "KES") : undefined;
  const selectedAmount = selectedQuote?.amount_cents ?? selectedKesPrice?.price_cents;
  const selectedIsCurrent = Boolean(selectedPlan && subscription?.plan_id === selectedPlan.id && subscription.status === "active" && new Date(subscription.current_period_end).getTime() > Date.now());

  useEffect(() => {
    async function loadBilling() {
      setLoading(true);
      const [plansResult, subscriptionResult, devicesResult, pricesResult,quoteResult,testEligibility] = await Promise.all([
        supabase
          .from("subscription_plans")
          .select("*")
          .eq("is_public", true)
          .order("display_order", { ascending: true }),
        supabase
          .from("organization_subscriptions")
          .select(
            "plan_id,status,additional_seats,current_period_start,current_period_end,cancel_at_period_end,billing_currency,billing_amount_cents,provider_subscription_id,billing_provider,provider_customer_id",
          )
          .eq("organization_id", data.organizationId)
          .maybeSingle(),
        supabase
          .from("user_devices")
          .select("id,device_key_hash,label,last_seen_at,created_at")
          .is("revoked_at", null)
          .order("last_seen_at", { ascending: false }),
        supabase.from("subscription_plan_prices").select("plan_id,currency,price_cents,additional_seat_price_cents"),
        supabase.rpc("my_commerce_quotes",{p_scope:"billing"}),
        supabase.rpc("my_test_plan_eligible"),
      ]);

      if (
        plansResult.error ||
        subscriptionResult.error ||
        devicesResult.error || pricesResult.error || quoteResult.error
      ) {
        setNotice(
          "Billing data is not ready. Apply the billing and teams migration, then refresh.",
        );
        setLoading(false);
        return;
      }

      const current = subscriptionResult.data as Subscription | null;
      setPlans((plansResult.data ?? []).map((plan) => ({ ...plan,
        price_cents: plan.price_cents ?? plan.monthly_price_cents,
        currency: plan.currency ?? "USD", billing_interval: plan.billing_interval ?? "monthly",
      })) as Plan[]);
      setSubscription(current);
      setTestPlanEligible(testEligibility.data === true);
      setPrices((pricesResult.data ?? []) as PlanPrice[]);
      setQuotes(quoteResult.data??{});
      setDevices((devicesResult.data ?? []) as UserDevice[]);
      setCurrentDeviceHash(await getCurrentDeviceHash());

      if (current) {
        const { data: usageRows } = await supabase
          .from("ai_usage_events")
          .select("estimated_cost_micros,source")
          .eq("organization_id", data.organizationId)
          .gte("created_at", current.current_period_start)
          .lt("created_at", current.current_period_end);
        setUsage((usageRows ?? []) as UsageEvent[]);
      }
      setLoading(false);
    }
    void loadBilling();
  }, [data.organizationId, supabase]);

  const currentPlan =
    plans.find((plan) => plan.id === subscription?.plan_id) ?? null;
  const deviceLimit = currentPlan?.device_limit_per_user ?? 2;
  const currentAmount=currentSubscriptionPrice(subscription,currentPlan,prices,currency);
  const currentPriceLabel=currentAmount===null?"Price unavailable":money(currentAmount,currency);
  const currentDeviceIsRegistered = devices.some(
    (device) => device.device_key_hash === currentDeviceHash,
  );
  const actionsUsed = balance?.used ?? usage.length;
  const actionLimit = balance?.limit ?? currentPlan?.monthly_action_limit ?? 3;
  const usagePercentage = Math.min(
    100,
    Math.round((actionsUsed / Math.max(1, actionLimit)) * 100),
  );
  const extensionActions = usage.filter(
    (event) => event.source === "reply_generation",
  ).length;
  const workspaceActions = usage.filter(
    (event) => event.source === "workspace_chat",
  ).length;
  const estimatedCost =
    usage.reduce((sum, event) => sum + event.estimated_cost_micros, 0) /
    1_000_000;

  async function choosePlan(plan: Plan, manage = false) {
    if (!canManage) {
      setNotice("Only the workspace owner or an admin can change plans.");
      return;
    }

    setCheckoutPlanId(plan.id);
    setNotice("");
    try {
      const response = await fetch("/api/billing/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planId: plan.id, currency, manage }),
      });
      const result = (await response.json()) as {
        activated?: boolean;
        checkoutUrl?: string;
        error?: string;
      };
      if(response.ok && result.activated === true){window.location.assign("/billing?testPlan=active");return;}
      if (!response.ok || !result.checkoutUrl) {
        throw new Error(result.error ?? "Oxyyra Pay could not start checkout.");
      }
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Oxyyra Pay could not start checkout.",
      );
      setCheckoutPlanId("");
    }
  }

  async function removeDevice(device: UserDevice) {
    const { error } = await supabase
      .from("user_devices")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", device.id);
    if (error) {
      setNotice("Oxyyra could not remove that device. Refresh and try again.");
      return;
    }
    if (device.device_key_hash === currentDeviceHash) {
      forgetCurrentDevice();
      setCurrentDeviceHash("");
    }
    setDevices((current) => current.filter((item) => item.id !== device.id));
    setNotice("Device removed. It will need an available slot before using AI again.");
  }

  return (
    <main className="app-shell management-shell">
      <MobileDashboardMenu />
      <aside className="sidebar">
        <div className="brand">
          <img src="/oxyyra-mark.svg" alt="" />
          <strong>Oxyyra</strong>
          <span className="product-pill">Chat</span>
        </div>
        <SidebarIdentityMenu workspace initials={data.organizationInitials} name={data.organizationName} detail="Primary workspace" />
        
        <SearchButton />
        <nav>
          <div className="nav-group">
            <p>Workspace</p>
            <Link className="nav-item" href="/">
              <LayoutDashboard size={17} />
              <span>Overview</span>
            </Link>
            <Link className="nav-item" href="/workspace">
              <Sparkles size={17} />
              <span>AI workspace</span>
            </Link>
            <Link className="nav-item" href="/history">
              <MessageSquareText size={17} />
              <span>Reply history</span>
            </Link>
          </div>
          <SidebarRecentChats />
        </nav>
        <div className="sidebar-bottom">
          <SidebarSupportLink />
          <SidebarIdentityMenu initials={data.initials} name={data.displayName} detail={data.roleLabel} adminAccess={data.adminAccess} />
        </div>
      </aside>

      <section className="main-panel management-main">
        <header className="topbar">
          <div className="breadcrumb">
            <CreditCard size={15} />
            <span>/</span>
            <strong>Billing</strong>
          </div>
        </header>

        <div className="management-content billing-content">
          <div className="management-heading">
            <div>
              <p className="eyebrow">PLAN & USAGE</p>
              <h1>Subscription</h1>
              <p>
                Predictable monthly actions with hard limits—never an unexpected
                AI bill.
              </p>
            </div>
            <span className="billing-status">
              <i /> {subscription && new Date(subscription.current_period_end).getTime() <= Date.now() ? "expired" : subscription?.status ?? "plugin required"}
            </span>
          </div>

          {notice && <div className="management-notice">{notice}</div>}
          {testPlanEligible && <div className="management-notice">Testing account: choose any plan without payment. Its normal features, credits, expiry and device limits apply. Test plans do not auto-renew.</div>}
          {initialPlan && <section className={styles.review} aria-label="Your selected subscription">
            <div className={styles.copy}>
              <p className="eyebrow">YOUR SELECTION, KEPT FOR YOU</p>
              <h2>{selectedPlan ? `Continue with ${selectedPlan.name}.` : loading ? "Loading your selected plan…" : "This plan couldn’t load."}</h2>
              <p>Review your plan. You won’t be charged until you confirm payment.</p>
              {selectedAmount !== undefined && <p className={styles.exact}>Charged {money(selectedAmount, "KES")} / month{currency === "USD" ? ` · approximately ${money(Math.round(selectedAmount / 130), "USD")}` : ""}</p>}
              <p className={styles.terms}>Monthly card subscriptions renew automatically until cancelled. Your bank determines any currency conversion.</p>
              {!canManage && <p>Ask your workspace owner or admin to subscribe.</p>}
              {subscription?.provider_subscription_id && <p>You already have a recurring subscription. Use Manage billing below to avoid a second subscription.</p>}
              <Link href="/billing">View all plans instead</Link>
            </div>
            {selectedPlan && <SubscriptionPlanCard plan={selectedPlan}
              price={selectedAmount === undefined ? "Unavailable" : money(currency === "KES" ? selectedAmount : Math.round(selectedAmount / 130), currency)}
              promotion={selectedQuote?.promotion_name ? `${selectedQuote.promotion_name} · ${selectedQuote.percent_off}% off · recurring price for this new subscription` : undefined}
              action={<button disabled={!canManage || selectedIsCurrent || selectedAmount === undefined || Boolean(checkoutPlanId) || Boolean(subscription?.provider_subscription_id)} onClick={() => void choosePlan(selectedPlan)}>
                {selectedIsCurrent ? "Current plan" : checkoutPlanId === selectedPlan.id ? "Opening checkout…" : testPlanEligible ? `Activate ${selectedPlan.name} test plan` : `Continue with ${selectedPlan.name}`} <ArrowUpRight size={14} />
              </button>} />}
          </section>}
          <section className="billing-mobile-summary" aria-label="Your subscription">
            <article className="subscription-current-card">
              <div><small>CURRENT PLAN</small><h2>{balance?.unlimited?"Unlimited access":balance?.kind==="free"?"Free trial":currentPlan?.name??(loading?"Loading…":"Free trial")}</h2>
                <p>{balance?.kind==="free"||!currentPlan?"5 free generations · All tools":currentPriceLabel+ (currentPlan.billing_interval==="day"?" / 24 hours":" / month")}</p>
                {subscription&&<span>{subscription.cancel_at_period_end||!subscription.provider_subscription_id?"Access until":"Renews on"} {new Date(subscription.current_period_end).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</span>}
              </div><span className="subscription-current-mark"><Sparkles size={29}/></span>
            </article>
            <nav className="subscription-quick-links" aria-label="Subscription shortcuts">
              {subscription?.provider_subscription_id&&currentPlan?<button disabled={!canManage||Boolean(checkoutPlanId)} onClick={()=>void choosePlan(currentPlan,true)}><CreditCard size={20}/><span><strong>Manage billing</strong><small>Payment method & renewal</small></span><ChevronRight size={17}/></button>:<a href="#billing-plans"><CreditCard size={20}/><span><strong>Choose a plan</strong><small>Find the right allowance</small></span><ChevronRight size={17}/></a>}
              <a href="#billing-receipts"><ReceiptText size={20}/><span><strong>Billing history</strong><small>View your receipts</small></span><ChevronRight size={17}/></a>
              <a href="#billing-usage"><Gauge size={20}/><span><strong>Plan details</strong><small>Credits, usage & device limits</small></span><ChevronRight size={17}/></a>
              <Link href="/help"><CircleHelp size={20}/><span><strong>Need a hand?</strong><small>Talk to Oxyyra support</small></span><ChevronRight size={17}/></Link>
            </nav>
          </section>
          {subscription?.provider_subscription_id && currentPlan && (
            <div className="billing-renewal billing-desktop-renewal">
              <p>{subscription.cancel_at_period_end ? "Renewal canceled. Paid access remains available until" : "Your plan renews automatically. Current paid access ends"} {new Date(subscription.current_period_end).toLocaleDateString()}.</p>
              <button disabled={!canManage || Boolean(checkoutPlanId)} onClick={() => void choosePlan(currentPlan, true)}>Manage subscription</button>
            </div>
          )}

          <div id="billing-receipts"><ReceiptHistory /></div>
          <div className="billing-overview" id="billing-usage">
            <article>
              <span>
                <WalletCards size={18} />
              </span>
              <div>
                <small>CURRENT PLAN</small>
                  <strong>{balance?.unlimited?"Unlimited access":balance?.kind==="free"?"Free trial":currentPlan?.name ?? "Trial"}</strong>
                <p>
                    {subscription?.provider_customer_id==="oxyyra:test-plan"?`${currentPriceLabel} ${currentPlan?.billing_interval==="day"?"for 24 hours":"per month"} · No-payment test plan`:balance?.unlimited?"Permanent account allowance exemption":balance?.kind==="free"?"5 free generations · Workspace, Mini & extension":currentPlan
                    ? `${currentPriceLabel} ${
                        currentPlan.billing_interval === "day"
                          ? "for 24 hours"
                          : "per month"
                      }`
                    : "5 free generations · Workspace, Mini & extension"}
                </p>
              </div>
            </article>
            <article className="usage-card">
              <span>
                <Gauge size={18} />
              </span>
              <div>
                <small>AI ACTIONS THIS PERIOD</small>
                <strong>
                  {actionsUsed.toLocaleString()}{" "}
                    <b>/ {balance?.unlimited?"Unlimited":actionLimit.toLocaleString()}</b>
                </strong>
                <i>
                  <b style={{ width: `${usagePercentage}%` }} />
                </i>
              </div>
            </article>
            <article>
              <span>
                <ReceiptText size={18} />
              </span>
              <div>
                <small>USAGE BREAKDOWN</small>
                <strong>{extensionActions + workspaceActions}</strong>
                <p>
                  {extensionActions} moderation · {workspaceActions} workspace
                </p>
              </div>
            </article>
            <article>
              <span>
                <Sparkles size={18} />
              </span>
              <div>
                <small>ESTIMATED AI COST</small>
                <strong>${estimatedCost.toFixed(2)}</strong>
                <p>Internal usage estimate</p>
              </div>
            </article>
          </div>

          <section className="device-section">
            <div>
              <p className="eyebrow">ACCOUNT SECURITY</p>
              <h2>
                Active AI devices
                <span className="device-count">
                  {devices.length} of {deviceLimit} slots
                </span>
              </h2>
              <p>
                Signing in does not claim a slot. A browser or extension claims
                one when it first uses AI; IP address changes do not create a
                new device.
              </p>
            </div>
            <div>
              {devices.length === 0 ? (
                <p className="device-empty">
                  A browser appears here after its first AI action.
                </p>
              ) : (
                devices.map((device) => (
                  <article key={device.id}>
                    <span>
                      <Laptop size={16} />
                    </span>
                    <div>
                      <strong>
                        {device.label}
                        {device.device_key_hash === currentDeviceHash
                          ? " · This device"
                          : ""}
                      </strong>
                      <small>
                        Last used {new Date(device.last_seen_at).toLocaleString()}
                      </small>
                    </div>
                    <button
                      aria-label={`Remove ${device.label}`}
                      onClick={() => void removeDevice(device)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </article>
                ))
              )}
              {!loading &&
                currentDeviceHash &&
                !currentDeviceIsRegistered &&
                devices.length >= deviceLimit && (
                  <article className="device-waiting">
                    <span>
                      <Laptop size={16} />
                    </span>
                    <div>
                      <strong>{getDeviceLabel()} · This device</strong>
                      <small>
                        Waiting for a slot—remove an active device above to use
                        AI here.
                      </small>
                    </div>
                    <em>Blocked</em>
                  </article>
                )}
            </div>
          </section>

          <section className="pricing-section" id="billing-plans">
            <div>
              <p className="eyebrow">CHOOSE WHAT FITS</p>
              <h2>Choose your plan</h2>
              <p>1 generation = reply ideas or a Workspace answer.</p>
              <div className="billing-currency">
                <SettingsSelect label="Billing currency" value={currency} onChange={(value) => setCurrency(value as Currency)} disabled={Boolean(checkoutPlanId)}>
                  <option value="USD">USD · US dollars</option><option value="KES">KES · Kenyan shillings</option>
                </SettingsSelect>
                <small>Pay using M-PESA Paybill Â· Paybill: 247247 Â· Account Number: 0440287931540</small>
              </div>
            </div>
            <div className="pricing-grid">
              {loading
                ? [1, 2, 3].map((value) => (
                    <article className="pricing-card loading" key={value} />
                  ))
                : plans.filter((plan) => plan.id !== "day").map((basePlan) => {
                    const price = prices.find((item) => item.plan_id === basePlan.id && item.currency === currency);
                    const quote=quotes[basePlan.id];
                    const displayPrice=quote?Math.round(quote.amount_cents/(currency==="KES"?1:130)):price?.price_cents;
                    const plan = { ...basePlan, ...price };
                    const isCurrent = plan.id === subscription?.plan_id && subscription?.status === "active" && new Date(subscription.current_period_end).getTime() > Date.now();
                    return (
                      <SubscriptionPlanCard
                        key={plan.id}
                        plan={plan}
                        price={displayPrice!==undefined ? money(displayPrice, currency) : "Unavailable"}
                        promotion={quote?.promotion_name ? `${quote.promotion_name} · ${quote.percent_off}% off · ${plan.billing_interval==="monthly"?"recurring price for this new subscription":"one-time discount"}` : undefined}
                        additionalSeats={plan.additional_seat_price_cents > 0 ? money(plan.additional_seat_price_cents, currency) : undefined}
                        action={<button
                          disabled={!canManage || !price || isCurrent || Boolean(checkoutPlanId) || Boolean(subscription?.provider_subscription_id)}
                          onClick={() => void choosePlan(plan)}
                        >
                          {isCurrent ? (
                            "Current plan"
                          ) : checkoutPlanId === plan.id ? (
                            "Opening Oxyyra Pay..."
                          ) : (
                            <>
                              Choose {plan.name} <ArrowUpRight size={14} />
                            </>
                          )}
                        </button>}
                      />
                    );
                  })}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
