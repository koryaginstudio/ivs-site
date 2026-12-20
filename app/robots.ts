import type { MetadataRoute } from "next";
import { siteOrigin, allowIndexing } from "@/lib/indexing";

export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: allowIndexing() ? ["/admin", "/search"] : ["/", "/admin"] },
    sitemap: siteOrigin() + "/sitemap.xml",
  };
}
