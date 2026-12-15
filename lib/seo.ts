import type { Metadata, Viewport } from "next";
import { SITE } from "./site";
import { ROUTES, fill, type Locale, type RouteKey } from "./i18n";
import { getDict } from "./dict";
import { getEvent, getNews, seedEventHref as eventHref, seedNewsHref as newsHref } from "./content";

export const viewport: Viewport = { themeColor: "#0e7c86", width: "device-width", initialScale: 1 };

export const siteDescription = (l: Locale) => fill(getDict(l).seoDescription, { name: SITE.name });

// Liens canoniques + équivalents dans l'autre langue (hreflang)
const alternates = (l: Locale, route: RouteKey): Metadata["alternates"] => ({
  canonical: ROUTES[l][route],
  languages: { fr: ROUTES.fr[route], en: ROUTES.en[route], "x-default": ROUTES.fr[route] },
});

export function rootMetadata(l: Locale): Metadata {
  const d = getDict(l);
  const title = `${SITE.name} | ${d.tagline}`;
  const description = siteDescription(l);
  return {
    metadataBase: new URL(SITE.url),
    title: { default: title, template: `%s | ${SITE.name}` },
    description,
    openGraph: {
      title, description, type: "website", locale: d.ogLocale, siteName: SITE.name,
      images: [{ url: "/og.png", width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  };
}

export function pageMetadata(l: Locale, route: RouteKey): Metadata {
  if (route === "home") return { alternates: alternates(l, route) };
  const m = getDict(l).meta[route];
  return { title: m.title, description: fill(m.description, { name: SITE.name }), alternates: alternates(l, route) };
}

// Pages de détail (actualité / événement) : titre et description propres, lien vers la version dans l'autre langue, image de partage.
function detailMetadata(l: Locale, kind: "news" | "events", slug: string, c: { title: string; summary: string }, media: { image?: string; video?: { poster?: string } }): Metadata {
  const href = kind === "news" ? newsHref : eventHref;
  const img = media.video?.poster ?? media.image;
  return {
    title: c.title,
    description: c.summary,
    alternates: { canonical: href(l, slug), languages: { fr: href("fr", slug), en: href("en", slug), "x-default": href("fr", slug) } },
    openGraph: { title: c.title, description: c.summary, type: kind === "news" ? "article" : "website", locale: getDict(l).ogLocale, siteName: SITE.name, images: [{ url: img ?? "/og.png" }] },
  };
}
export const newsMetadata = (l: Locale, slug: string) => detailMetadata(l, "news", slug, getNews(slug)![l], getNews(slug)!);
export const eventMetadata = (l: Locale, slug: string) => detailMetadata(l, "events", slug, getEvent(slug)![l], getEvent(slug)!);
