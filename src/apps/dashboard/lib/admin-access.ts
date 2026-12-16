// Navigation is not authorization: the Edge API also checks the fixed Auth IDs,
// verified email, live Auth session and a separate, idle-expiring PIN session.
export const ADMIN_EMAILS = ["morganwashialialex@gmail.com", "oxyyra@gmail.com"] as const;
export function isAdminAccount(user: { id: string; email?: string; email_confirmed_at?: string | null } | null) {
  return Boolean(user?.email_confirmed_at && (
    user.id === "16b1fed5-405e-4a8f-842a-72bb9cb8d51a" && user.email?.toLowerCase() === ADMIN_EMAILS[0] ||
    user.id === "1e23672a-de97-457d-9631-6e71bd6e52f5" && user.email?.toLowerCase() === ADMIN_EMAILS[1]
  ));
}
