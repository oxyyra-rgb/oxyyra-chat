export type ExtensionConnectionRecord = { status: string; last_seen_at: string };

export function extensionConnectionStatus(connection: ExtensionConnectionRecord | null, now = Date.now()) {
  const lastSeen = connection ? Date.parse(connection.last_seen_at) : NaN;
  return {
    // Setup is historical; closing the panel must not restart onboarding.
    setupComplete: connection !== null,
    connected: connection?.status === "connected" && Number.isFinite(lastSeen)
      && lastSeen >= now - 5 * 60 * 1000 && lastSeen <= now + 60 * 1000,
    lastSeen: connection?.last_seen_at ?? null,
  };
}
