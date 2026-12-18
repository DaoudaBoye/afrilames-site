// Modèle de contenu (actualités, événements, annonces, partenaires) et fonctions pures.
// Utilisable côté serveur (build) ET côté navigateur (contenu en direct publié par l'espace d'administration).
import { ROUTES, type Locale, type RouteKey } from "./i18n";
import type { ReasonKey, SearchItem } from "./site";

// Garder ces listes identiques à scripts/check.mjs et public/api/admin.php
export const NEWS_CATEGORIES = ["announcement", "advice", "product", "company"] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];
export const REASONS = ["demo", "conseil", "formation", "sav", "autre"] as const;
export const ANN_TYPES = ["promo", "greeting", "info", "important"] as const;
export type AnnType = (typeof ANN_TYPES)[number];
export const ANN_DISPLAYS = ["banner", "popup", "bar"] as const;
export type AnnDisplay = (typeof ANN_DISPLAYS)[number];
export const ANN_THEMES = ["teal", "orange", "gold", "violet", "green", "night"] as const;
export type AnnTheme = (typeof ANN_THEMES)[number];
export const LINK_ROUTES = ["home", "about", "equipment", "consumables", "sectors", "news", "events", "appointment", "contact"] as const;

/** Nombre d'actualités affichées sur la page principale ; les suivantes passent aux archives. */
export const NEWS_RECENT = 9;

export type Media = { image?: string; video?: { src?: string; youtube?: string; poster?: string }; alt?: { fr: string; en: string } };
export type Flags = { slug: string; archived?: boolean; draft?: boolean; status?: "published" | "draft"; sample?: boolean };
export type NewsText = { title: string; summary: string; body?: string[]; points?: string[] };
export type NewsItem = Media & Flags & { date: string; category: NewsCategory; fr: NewsText; en: NewsText };
export type EventText = { title: string; summary: string; body?: string[]; place: string };
export type EventItem = Media & Flags & { reason: ReasonKey; date?: string; endDate?: string; time?: string; fr: EventText; en: EventText };
export type AnnText = { title: string; text?: string; cta?: string; alt?: string };
export type AnnouncementItem = Flags & {
  type: AnnType; display?: AnnDisplay; theme?: AnnTheme; overlay?: boolean;
  image?: string; imageMobile?: string; startDate?: string; endDate?: string; route?: RouteKey; url?: string;
  fr: AnnText; en: AnnText;
};
export type PartnerInfo = { url?: string; fr?: string; en?: string; hidden?: boolean; group?: "logistics" };
/** Images d'en-tête modifiables depuis l'administration (page d'accueil et pages d'en-tête illustrées). */
export const HERO_KEYS = ["home", "equipment", "consumables", "sectors", "about"] as const;
export type HeroKey = (typeof HERO_KEYS)[number];
export const HERO_FOCUS = ["top left", "top", "top right", "left", "center", "right", "bottom left", "bottom", "bottom right"] as const;
export type HeroFocus = (typeof HERO_FOCUS)[number];
export type HeroOverride = { image: string; focus?: HeroFocus; alt?: { fr?: string; en?: string } };
export type LiveContent = { rev?: number; heroes?: Partial<Record<HeroKey, HeroOverride>>; updatedAt?: string; news: NewsItem[]; events: EventItem[]; announcements: AnnouncementItem[]; partners: string[]; partnerLogos?: Record<string, string>; partnerInfo?: Record<string, PartnerInfo>; catalogPdf: string };
export const emptyContent = (): LiveContent => ({ news: [], events: [], announcements: [], partners: [], partnerLogos: {}, partnerInfo: {}, heroes: {}, catalogPdf: "" });

/** Données d'une annonce prêtes à afficher dans une langue. */
export type AnnouncementView = {
  id: string; type: AnnType; display: AnnDisplay; theme: AnnTheme; overlay: boolean; image?: string; imageMobile?: string;
  start?: string; end?: string; href?: string; title: string; text?: string; cta?: string; alt: string;
};

export const isPublished = (x: { status?: string; draft?: boolean }) => x.status !== "draft" && !x.draft;
export const published = <T extends { status?: string; draft?: boolean }>(a: T[] | undefined): T[] => (a ?? []).filter(isPublished);
export const yearOf = (iso: string) => iso.slice(0, 4);

/** Date du jour AAAA-MM-JJ dans le fuseau local (navigateur) ou UTC (build). */
export const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const todayUTC = () => new Date().toISOString().slice(0, 10);

export function groupByYear<T>(items: T[], date: (x: T) => string): [string, T[]][] {
  const m = new Map<string, T[]>();
  for (const x of items) { const y = yearOf(date(x)); m.set(y, [...(m.get(y) ?? []), x]); }
  return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0]));
}

// ---------- Actualités ----------
export const sortNews = (items: NewsItem[]) => [...items].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
/** Actualités courantes (les plus récentes, non archivées) et archives (tout le reste). Reçoit des actualités publiées. */
export function newsSplit(items: NewsItem[]) {
  const all = sortNews(items);
  const current = all.filter((n) => !n.archived).slice(0, NEWS_RECENT);
  return { current, archive: all.filter((n) => !current.includes(n)) };
}

// ---------- Événements ----------
export const isPastEvent = (e: EventItem, today: string) => !!e.date && (e.endDate || e.date) < today;
export const isEventArchived = (e: EventItem, today: string) => !!e.archived || isPastEvent(e, today);
export function eventsSplit(items: EventItem[], today: string) {
  const live = items.filter((e) => !isEventArchived(e, today));
  return {
    upcoming: live.filter((e) => e.date).sort((a, b) => a.date!.localeCompare(b.date!)),
    onRequest: live.filter((e) => !e.date),
    archive: items.filter((e) => isEventArchived(e, today)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")),
  };
}

// ---------- Adresses ----------
// Les pages « jolies » (/actualites/mon-article/) n'existent que pour les éléments connus au build ; les éléments créés
// ensuite dans l'administration s'ouvrent via une page unique (/actualites/article/?s=mon-article).
export const NEWS_VIEW = { fr: "article", en: "article" } as const;
export const EVENT_VIEW = { fr: "evenement", en: "event" } as const;
export const newsHref = (l: Locale, slug: string, seed: string[] = []) =>
  seed.includes(slug) ? `${ROUTES[l].news}${slug}/` : `${ROUTES[l].news}${NEWS_VIEW[l]}/?s=${encodeURIComponent(slug)}`;
export const eventHref = (l: Locale, slug: string, seed: string[] = []) =>
  seed.includes(slug) ? `${ROUTES[l].events}${slug}/` : `${ROUTES[l].events}${EVENT_VIEW[l]}/?s=${encodeURIComponent(slug)}`;

// ---------- Annonces ----------
const annRank = (a: AnnouncementItem) => (a.type === "important" ? 0 : a.type === "promo" ? 1 : a.type === "greeting" ? 2 : 3);
/** Annonces publiées, non expirées à la date donnée, les plus importantes d'abord, dans la langue demandée. */
export function announcementViews(items: AnnouncementItem[], l: Locale, today: string): AnnouncementView[] {
  return published(items)
    .filter((a) => !a.endDate || a.endDate >= today)
    .sort((a, b) => annRank(a) - annRank(b) || (b.startDate ?? "").localeCompare(a.startDate ?? "") || a.slug.localeCompare(b.slug))
    .map((a) => ({
      id: a.slug, type: a.type, display: a.display ?? "banner", theme: a.theme ?? "teal", overlay: a.overlay !== false,
      image: a.image, imageMobile: a.imageMobile, start: a.startDate, end: a.endDate,
      href: a.route ? ROUTES[l][a.route] : a.url, title: a[l].title, text: a[l].text, cta: a[l].cta, alt: a[l].alt ?? "",
    }));
}

// ---------- Recherche du site ----------
export function contentSearchItems(c: LiveContent, l: Locale, catLabel: (k: NewsCategory) => string): SearchItem[] {
  const news = published(c.news).map((n) => ({ label: n[l].title, href: newsHref(l, n.slug), group: catLabel(n.category), type: "news" as const }));
  const events = published(c.events).map((e) => ({ label: e[l].title, href: eventHref(l, e.slug), group: "", type: "event" as const }));
  return [...news, ...events];
}
