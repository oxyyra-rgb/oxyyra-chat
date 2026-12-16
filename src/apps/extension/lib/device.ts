const DEVICE_STORAGE_KEY = "oxyyra:device-key";

export async function getDeviceHeaders() {
  const stored = await chrome.storage.local.get(DEVICE_STORAGE_KEY);
  let deviceKey =
    typeof stored[DEVICE_STORAGE_KEY] === "string"
      ? stored[DEVICE_STORAGE_KEY]
      : "";

  if (!deviceKey) {
    deviceKey = `${crypto.randomUUID()}-${crypto.randomUUID()}`;
    await chrome.storage.local.set({ [DEVICE_STORAGE_KEY]: deviceKey });
  }

  return {
    "x-oxyyra-device": deviceKey,
    "x-oxyyra-device-label": "Chrome extension",
  };
}
