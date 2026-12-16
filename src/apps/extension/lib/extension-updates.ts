export const RELEASE_URL = "https://chat.oxyyra.com/downloads/extension-release.json";
export const DOWNLOAD_URL = "https://chat.oxyyra.com/download";
export const UPDATE_CACHE_KEY = "oxyyra:extensionRelease:v1";
export const UPDATE_SNOOZE_KEY = "oxyyra:extensionUpdateSnooze:v1";
export const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
export const SNOOZE_MS = 24 * 60 * 60 * 1000;

export type ExtensionRelease = { version: string };

function versionParts(value: unknown): number[] | null {
  if (typeof value !== "string" || !/^(0|[1-9]\d{0,4})(\.(0|[1-9]\d{0,4})){2,3}$/.test(value)) return null;
  const parts = value.split(".").map(Number);
  return parts.every(part => part <= 65535) ? [...parts, ...Array(4 - parts.length).fill(0)] : null;
}

export function newerVersion(latest: unknown, installed: unknown): boolean {
  const next = versionParts(latest), current = versionParts(installed);
  if (!next || !current) return false;
  for (let index = 0; index < 4; index++) {
    if (next[index] !== current[index]) return next[index]! > current[index]!;
  }
  return false;
}

export function parseRelease(value: unknown): ExtensionRelease | null {
  if (!value || typeof value !== "object") return null;
  const release = value as Record<string, unknown>;
  return release.format === "oxyyra-extension-release" && release.schema === 1 && versionParts(release.version)
    ? { version: release.version as string } : null;
}

async function readLocal(key: string): Promise<unknown> {
  try { return (await chrome.storage.local.get(key))[key]; }
  catch { return null; }
}

async function latestRelease(now: number): Promise<ExtensionRelease | null> {
  const cached = await readLocal(UPDATE_CACHE_KEY) as { checkedAt?: unknown; release?: unknown } | null;
  const previous = parseRelease(cached?.release);
  if (previous && typeof cached?.checkedAt === "number" && now >= cached.checkedAt && now - cached.checkedAt < CHECK_INTERVAL_MS) return previous;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    // Public metadata only: no account, active-tab URL or conversation data.
    // Never trust a remote download URL or executable code from this response.
    const response = await fetch(RELEASE_URL, {
      credentials: "omit", cache: "no-store", redirect: "error",
      referrerPolicy: "no-referrer", signal: controller.signal,
    });
    if (!response.ok) return previous;
    const body = await response.text();
    if (body.length > 2048) return previous;
    const release = parseRelease(JSON.parse(body));
    if (!release) return previous;
    await chrome.storage.local.set({ [UPDATE_CACHE_KEY]: {
      checkedAt: now, release: { format: "oxyyra-extension-release", schema: 1, ...release },
    } }).catch(() => {});
    return release;
  } catch { return previous; }
  finally { clearTimeout(timeout); }
}

let pendingCheck: Promise<ExtensionRelease | null> | null = null;

export async function availableUpdate(installed: string, now = Date.now()): Promise<ExtensionRelease | null> {
  if (!versionParts(installed)) return null;
  // Deduplicate simultaneous mounts in this panel; the local cache also limits
  // checks across panel openings to once every six hours after a valid response.
  if (!pendingCheck) pendingCheck = latestRelease(now).finally(() => { pendingCheck = null; });
  const release = await pendingCheck;
  if (!release || !newerVersion(release.version, installed)) return null;
  const snooze = await readLocal(UPDATE_SNOOZE_KEY) as { version?: unknown; until?: unknown } | null;
  if (snooze?.version === release.version && typeof snooze.until === "number" && snooze.until > now && snooze.until <= now + SNOOZE_MS) return null;
  return release;
}

export async function snoozeUpdate(version: string, now = Date.now()): Promise<void> {
  if (!versionParts(version)) return;
  try { await chrome.storage.local.set({ [UPDATE_SNOOZE_KEY]: { version, until: now + SNOOZE_MS } }); }
  catch { /* Dismissing still works for the current panel if storage is unavailable. */ }
}
