"use client";

const DEVICE_STORAGE_KEY = "oxyyra:device-key";

export function getDeviceLabel() {
  if (typeof navigator === "undefined") return "Web dashboard";

  const userAgent = navigator.userAgent;
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /OPR\//.test(userAgent)
      ? "Opera"
      : /CriOS\//.test(userAgent)
        ? "Chrome"
        : /FxiOS\//.test(userAgent)
          ? "Firefox"
          : /Chrome\//.test(userAgent)
            ? "Chrome"
            : /Firefox\//.test(userAgent)
              ? "Firefox"
              : /Safari\//.test(userAgent)
                ? "Safari"
                : "Browser";
  const platform = /Android/.test(userAgent)
    ? "Android"
    : /iPhone|iPod/.test(userAgent)
      ? "iPhone"
      : /iPad/.test(userAgent)
        ? "iPad"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Macintosh|Mac OS X/.test(userAgent)
            ? "macOS"
            : /Linux/.test(userAgent)
              ? "Linux"
              : "device";

  return `${browser} on ${platform}`;
}

export function getDeviceKey() {
  let deviceKey = window.localStorage.getItem(DEVICE_STORAGE_KEY);
  if (!deviceKey) {
    deviceKey = `${crypto.randomUUID()}-${crypto.randomUUID()}`;
    window.localStorage.setItem(DEVICE_STORAGE_KEY, deviceKey);
  }
  return deviceKey;
}

export function getDeviceHeaders() {
  const deviceKey = getDeviceKey();
  return {
    "x-oxyyra-device": deviceKey,
    "x-oxyyra-device-label": getDeviceLabel(),
  };
}

export async function getCurrentDeviceHash() {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(getDeviceKey()),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function forgetCurrentDevice() {
  window.localStorage.removeItem(DEVICE_STORAGE_KEY);
}
