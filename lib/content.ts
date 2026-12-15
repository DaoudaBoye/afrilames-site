// Contenu « de départ » : un fichier JSON par élément (content/news, content/events, content/announcements), lu au build.
// Ce contenu est affiché tant que l'espace d'administration n'a rien publié ; il alimente aussi les pages « jolies »
// (/actualites/mon-article/). Serveur uniquement : ne pas importer dans un composant client.
import fs from "node:fs";
import path from "node:path";
import { ROUTES, type Locale } from "./i18n";
import { getDict } from "./dict";
import { PARTNER_BRANDS, CATALOG_PDF, type SearchItem } from "./site";
import { contentSearchItems as searchFrom, newsHref, eventHref, published, type AnnouncementItem, type EventItem, type Flags, type LiveContent, type NewsItem } from "./content-model";

export * from "./content-model";

function readAll<T>(folder: string): T[] {
  const dir = path.join(process.cwd(), "content", folder);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
    .map((f) => {
      const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Flags & Record<string, unknown>;
      return { ...j, slug: f.replace(/\.json$/, ""), status: j.draft ? "draft" : "published" } as unknown as T;
    });
}

let cache: LiveContent | undefined;
/** Contenu de départ (lu une fois en production, relu à chaque requête en développement). */
export function seedContent(): LiveContent {
  if (process.env.NODE_ENV === "production" && cache) return cache;
  cache = {
    news: readAll<NewsItem>("news").sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)),
    events: readAll<EventItem>("events"),
    announcements: readAll<AnnouncementItem>("announcements"),
    partners: [...PARTNER_BRANDS],
    catalogPdf: CATALOG_PDF,
  };
  return cache;
}

// Raccourcis utilisés au build (pages statiques, métadonnées, plan du site).
export const allNews = () => published(seedContent().news);
export const getNews = (slug: string) => allNews().find((n) => n.slug === slug);
export const allEvents = () => published(seedContent().events);
export const getEvent = (slug: string) => allEvents().find((e) => e.slug === slug);
export const seedNewsHref = (l: Locale, slug: string) => `${ROUTES[l].news}${slug}/`;
export const seedEventHref = (l: Locale, slug: string) => `${ROUTES[l].events}${slug}/`;
export function seedSearchItems(l: Locale): SearchItem[] {
  return searchFrom(seedContent(), l, (k) => getDict(l).news.categories[k]);
}
export { newsHref, eventHref };
