import type {MetadataRoute} from "next";
import {publicPagePaths,siteUrl} from "../lib/seo";

export default function sitemap():MetadataRoute.Sitemap {
  // Only public information pages; never include account IDs or conversation URLs.
  return publicPagePaths.map(path=>({url:new URL(path,siteUrl).href}));
}
