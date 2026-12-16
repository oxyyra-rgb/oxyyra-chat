import type {MetadataRoute} from "next";
import {siteUrl} from "../lib/seo";

export default function robots():MetadataRoute.Robots {
  return {
    rules:{userAgent:"*",allow:"/",disallow:["/admin","/api/","/auth/","/workspace","/settings","/billing","/history","/training","/team","/help","/onboarding","/suspended","/extension/connect","/desktop/connect","/android/connect","/downloads/","/download/ai-setups"]},
    sitemap:`${siteUrl}/sitemap.xml`,
  };
}
