import { updateExtensionConnection } from "../lib/connection";
import { getSupabaseClient } from "../lib/supabase";

type WebsiteMessage = {
  source?: string;
  type?: string;
  tokenHash?: string;
};

const postToWebsite = (type: string, detail: Record<string, unknown> = {}) => {
  window.postMessage(
    {
      source: "oxyyra-extension",
      type,
      ...detail,
    },
    window.location.origin,
  );
};

export default defineContentScript({
  matches: ["https://chat.oxyyra.com/*"],
  runAt: "document_idle",
  async main() {
    const supabase = getSupabaseClient();

    const reportPresence = async () => {
      const { data } = await supabase?.auth.getUser() ?? { data: { user: null } };
      if (data.user) {
        await updateExtensionConnection(data.user);
      }
      postToWebsite("OXYYRA_EXTENSION_PRESENT", {
        connected: Boolean(data.user),
        email: data.user?.email ?? null,
      });
    };

    window.addEventListener("message", async (event: MessageEvent<WebsiteMessage>) => {
      if (
        event.source !== window ||
        event.origin !== window.location.origin ||
        event.data?.source !== "oxyyra-website"
      ) {
        return;
      }

      if (event.data.type === "OXYYRA_EXTENSION_PING") {
        await reportPresence();
        return;
      }

      if (event.data.type === "OXYYRA_OPEN_EXTENSION") {
        chrome.runtime.sendMessage({ type: "OXYYRA_OPEN_SIDE_PANEL" });
        return;
      }

      if (
        event.data.type !== "OXYYRA_EXTENSION_CONNECT" ||
        typeof event.data.tokenHash !== "string" ||
        !event.data.tokenHash
      ) {
        return;
      }

      if (!supabase) {
        postToWebsite("OXYYRA_EXTENSION_CONNECTION_FAILED", {
          error: "extension_not_configured",
        });
        return;
      }

      const { data, error } = await supabase.auth.verifyOtp({
        token_hash: event.data.tokenHash,
        type: "magiclink",
      });
      if (error || !data.user) {
        postToWebsite("OXYYRA_EXTENSION_CONNECTION_FAILED", {
          error: "connection_token_invalid",
        });
        return;
      }

      await updateExtensionConnection(data.user);
      if (data.session) {
        await chrome.runtime.sendMessage({
          type: "OXYYRA_AUTH_SESSION_UPDATED",
          payload: {
            accessToken: data.session.access_token,
            refreshToken: data.session.refresh_token,
          },
        });
      }
      postToWebsite("OXYYRA_EXTENSION_CONNECTED", {
        connected: true,
        email: data.user.email ?? null,
      });
    });

    await reportPresence();
  },
});
