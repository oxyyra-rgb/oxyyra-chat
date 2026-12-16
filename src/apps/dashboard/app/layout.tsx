import type { Metadata } from "next";
import "./globals.css";
import "./surface-theme.css";
import "./settings/ai-settings.css";
import "./settings/standard-settings.css";
import "./auth-minimal.css";
import "./app-navigation.css";
import "./conversation-panels.css";
import "./workspace/attachments.css";
import "./subscription-ui.css";
import "../../../packages/shared/ui/subscription-plan-card.css";
import CampaignPopup from "./campaign-popup";
import SessionGuard from "./session-guard";
import AiCreditsProvider from "./ai-credits";
import SupportNotificationsProvider from "./support-notifications";
import AppSearchProvider from "./app-search";
import {siteUrl,siteName} from "../lib/seo";

export const metadata: Metadata = {
  metadataBase:new URL(siteUrl),
  applicationName:siteName,
  title: "Oxyyra Chat",
  description: "AI reply assistance for human chat moderators.",
  // Public pages explicitly opt in. Account and private app screens stay out of search.
  robots:{index:false,follow:false},
  icons: {
    icon: "/oxyyra-mark.svg",
    shortcut: "/oxyyra-mark.svg",
    apple: "/oxyyra-mark.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="oxyyra-soft-surfaces" suppressHydrationWarning><AiCreditsProvider><SupportNotificationsProvider><AppSearchProvider>{children}<CampaignPopup /><SessionGuard /></AppSearchProvider></SupportNotificationsProvider></AiCreditsProvider></body>
    </html>
  );
}
