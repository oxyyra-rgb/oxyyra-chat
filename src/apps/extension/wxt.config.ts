import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  srcDir: ".",
  manifest: {
    name: "Oxyyra Chat",
    description: "Human-reviewed AI reply suggestions for chat moderators.",
    version: "0.2.2",
    permissions: ["sidePanel", "storage", "activeTab", "scripting"],
    // Capability only: no access until the user approves one specific website.
    optional_host_permissions: ["https://*/*", "http://*/*"],
    host_permissions: [
      "https://chat.oxyyra.com/*",
      "https://web.whatsapp.com/*",
      "https://agents.moderationinterface.com/*",
      "https://ikeenymyngipvdraievw.supabase.co/*",
    ],
    icons: {
      16: "icon/16.png",
      32: "icon/32.png",
      48: "icon/48.png",
      128: "icon/128.png",
    },
    action: {
      default_title: "Open Oxyyra Chat",
      default_icon: {
        16: "icon/16.png",
        32: "icon/32.png",
        48: "icon/48.png",
      },
    },
  },
});
