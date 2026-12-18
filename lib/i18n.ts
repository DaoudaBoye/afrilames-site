// Gestion des langues : français à la racine (/), anglais sous /en/.
export type Locale = "fr" | "en";
export const LOCALES: Locale[] = ["fr", "en"];
export const DEFAULT_LOCALE: Locale = "fr";

export type RouteKey = "home" | "about" | "equipment" | "consumables" | "sectors" | "news" | "events" | "appointment" | "contact" | "legal" | "privacy" | "catalog";

// Adresse de chaque page selon la langue (les slugs anglais sont traduits pour le référencement).
export const ROUTES: Record<Locale, Record<RouteKey, string>> = {
  fr: { home: "/", about: "/a-propos/", equipment: "/equipements/", consumables: "/consommables/", sectors: "/secteurs/", news: "/actualites/", events: "/evenements/", appointment: "/rendez-vous/", catalog: "/catalogue/", contact: "/contact/", legal: "/mentions-legales/", privacy: "/politique-de-confidentialite/" },
  en: { home: "/en/", about: "/en/about/", equipment: "/en/equipment/", consumables: "/en/consumables/", sectors: "/en/sectors/", news: "/en/news/", events: "/en/events/", appointment: "/en/appointment/", catalog: "/en/catalogue/", contact: "/en/contact/", legal: "/en/legal-notice/", privacy: "/en/privacy-policy/" },
};

export const localePath = (l: Locale, route: RouteKey, suffix = "") => `${ROUTES[l][route]}${suffix}`;

// Retrouve la langue et la page à partir de l'URL courante (sélecteur FR | EN, menu actif).
export function routeFromPath(pathname: string | null): { locale: Locale; route: RouteKey | null } {
  const p = (pathname || "/").replace(/\/?$/, "/");
  const locale: Locale = p === "/en/" || p.startsWith("/en/") ? "en" : "fr";
  const found = (Object.keys(ROUTES[locale]) as RouteKey[]).find((k) => ROUTES[locale][k] === p);
  if (found) return { locale, route: found };
  // Pages de détail d'une actualité ou d'un événement : rattachées à leur rubrique (menu actif).
  const section = (["news", "events"] as const).find((k) => p.startsWith(ROUTES[locale][k]));
  return { locale, route: section ?? null };
}

// Adresse de la page équivalente dans l'autre langue (accueil si la page n'est pas reconnue).
export function switchLocalePath(pathname: string | null, to: Locale): string {
  const p = (pathname || "/").replace(/\/?$/, "/");
  const { locale, route } = routeFromPath(p);
  // Page de détail : même identifiant (slug) dans les deux langues.
  if ((route === "news" || route === "events") && p !== ROUTES[locale][route]) {
    let tail = p.slice(ROUTES[locale][route].length);
    // Page modèle des événements créés après le build : le nom diffère selon la langue.
    if (route === "events") tail = tail === "evenement/" && to === "en" ? "event/" : tail === "event/" && to === "fr" ? "evenement/" : tail;
    return ROUTES[to][route] + tail;
  }
  return ROUTES[to][route ?? "home"];
}

export const fill = (s: string, vars: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
