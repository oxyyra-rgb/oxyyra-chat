/** The native account ID is only an expected recipient, never proof of identity or payment. */
export function androidAccountError(expected: unknown, actual: string | undefined) {
  if (expected === undefined) return null;
  if (typeof expected !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(expected)) return "Open checkout again from the Android app.";
  if (expected !== actual) return "Sign in to the same Oxyyra account used in Android before purchasing or activating a plugin.";
  return null;
}
