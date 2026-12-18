import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { allEvents, allNews, isEventArchived, seedEventHref as eventHref, seedNewsHref as newsHref, todayUTC } from "@/lib/content";
import { LOCALES, ROUTES, type RouteKey } from "@/lib/i18n";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const keys = (Object.keys(ROUTES.fr) as RouteKey[]).filter((k) => k !== "catalog"); // page non référencée : son contenu dépend du PDF publié
  const pages = LOCALES.flatMap((l) =>
    keys.map((k) => ({
      url: `${SITE.url}${ROUTES[l][k]}`,
      changeFrequency: "monthly" as const,
      priority: k === "home" ? 1 : k === "legal" || k === "privacy" ? 0.2 : 0.8,
      alternates: { languages: { fr: `${SITE.url}${ROUTES.fr[k]}`, en: `${SITE.url}${ROUTES.en[k]}` } },
    }))
  );
  // Pages de détail : les archives restent référencées (priorité plus faible).
  const details = LOCALES.flatMap((l) => [
    ...allNews().map((n) => ({ url: `${SITE.url}${newsHref(l, n.slug)}`, lastModified: n.date, changeFrequency: "yearly" as const, priority: 0.5, alternates: { languages: { fr: `${SITE.url}${newsHref("fr", n.slug)}`, en: `${SITE.url}${newsHref("en", n.slug)}` } } })),
    ...allEvents().map((e) => ({ url: `${SITE.url}${eventHref(l, e.slug)}`, lastModified: e.date, changeFrequency: "monthly" as const, priority: isEventArchived(e, todayUTC()) ? 0.3 : 0.6, alternates: { languages: { fr: `${SITE.url}${eventHref("fr", e.slug)}`, en: `${SITE.url}${eventHref("en", e.slug)}` } } })),
  ]);
  return [...pages, ...details];
}
