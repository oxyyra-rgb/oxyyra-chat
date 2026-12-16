/** Local destinations only, including Mini pairing query parameters. */
export function safeAuthNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(value)) return "/";
  const target = new URL(value, "https://chat.oxyyra.com");
  return target.origin === "https://chat.oxyyra.com" ? target.pathname + target.search + target.hash : "/";
}
