import "server-only";
import { createPublicKey, publicEncrypt, constants } from "node:crypto";

/** Public pairing data only. The receiving private key never leaves the phone unencrypted. */
export function androidPairingKey(state: unknown, encoded: unknown) {
  if (typeof state !== "string" || !/^[\w-]{43}$/.test(state) || typeof encoded !== "string" || !/^[\w-]{390,410}$/.test(encoded)) return null;
  try {
    const der = Buffer.from(encoded, "base64url");
    if (der.toString("base64url") !== encoded) return null;
    const key = createPublicKey({ key: der, format: "der", type: "spki" });
    if (key.asymmetricKeyType !== "rsa" || key.asymmetricKeyDetails?.modulusLength !== 2048 || key.asymmetricKeyDetails?.publicExponent !== 65537n) return null;
    return key;
  } catch { return null; }
}

export function androidConnectCallback(state: string, encoded: string, tokenHash: string) {
  const key = androidPairingKey(state, encoded);
  if (!key || !/^[a-f0-9]{64}$/.test(tokenHash)) throw new Error("invalid_connection");
  // Only a single-use hash is handed off. No browser cookies, password or refresh/access token.
  const encrypted = publicEncrypt({ key, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: "sha256" }, Buffer.from(JSON.stringify({ s: state, t: tokenHash })));
  return `oxyyra-chat://auth/callback?state=${state}&payload=${encrypted.toString("base64url")}`;
}
