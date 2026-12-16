/** Display/navigation only. Prices and access are always checked by checkout. */
export function billingIntent(plan: unknown, currency: unknown) {
  const planId = typeof plan === "string" && ["solo", "pro", "team"].includes(plan) ? plan : "";
  const displayCurrency = currency === "KES" ? "KES" : "USD";
  const next = planId ? `/billing?plan=${planId}&currency=${displayCurrency}` : "/billing";
  return { planId, currency: displayCurrency as "USD" | "KES", next };
}
