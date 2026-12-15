import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

// Le domaine vient de lib/site.ts : un seul endroit à modifier.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/api/", "/data/"] }, sitemap: `${SITE.url}/sitemap.xml` };
}
