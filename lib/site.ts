import { lu } from "./lucide";
import { ROUTES, type Locale, type RouteKey } from "./i18n";
import { getDict } from "./dict";

// =====================================================
//  À PERSONNALISER : coordonnées (communes aux deux langues)
//  Les textes (slogan, adresse affichée, horaires, contenus) sont dans lib/dict/fr.ts et lib/dict/en.ts
// =====================================================
export const SITE = {
  name: "AFRILAMES",
  fullName: "Africa Laboratory and Medical Services",
  url: "https://www.exemple.sn", // adresse définitive du site (SEO, plan du site)
  email: "contact.afrilames@gmail.com",
  phone: "+33 7 53 90 98 45",
  whatsapp: "33753909845", // numéro WhatsApp, format international sans + ni espaces
  // Coordonnées GPS pour la carte (centre de Nantes ; à affiner avec l'adresse exacte)
  lat: 47.2184,
  lon: -1.5536,
};

// Mentions légales (pages « Mentions légales » et « Politique de confidentialité »).
// Tout champ contenant « [À COMPLÉTER » doit être remplacé avant publication (npm run check:prod le signale).
export const LEGAL = {
  company: "[À COMPLÉTER : raison sociale et forme juridique, ex. AFRILAMES SAS, capital de … €]",
  siret: "[À COMPLÉTER : numéro SIRET]",
  rcs: "[À COMPLÉTER : ville du RCS, ex. Nantes]",
  address: "[À COMPLÉTER : adresse complète du siège]",
  publisher: "[À COMPLÉTER : nom du directeur de la publication]",
  host: "[À COMPLÉTER : nom de l'hébergeur]",
  hostAddress: "[À COMPLÉTER : adresse de l'hébergeur]",
  privacyEmail: "contact.afrilames@gmail.com", // adresse pour exercer les droits sur les données
  retention: "3 ans", // durée de conservation des demandes (à valider)
};

// Catalogue PDF téléchargeable : déposez le fichier dans public/ (ex. public/catalogue.pdf) puis indiquez "/catalogue.pdf".
// Tant que la valeur est vide, aucun bouton de téléchargement n'est affiché.
export const CATALOG_PDF: string = "";

// Marques / fabricants partenaires : ajoutez ici les noms réels (affichés en logos texte).
// Tant que la liste est vide, la section « Partenaires » est masquée (aucune marque n'est affichée sans confirmation).
export const PARTNER_BRANDS: string[] = [];

// ---------- Événements et rendez-vous ----------
// Les actualités et événements ne sont plus ici : un fichier JSON par élément dans content/news et content/events (voir README).
export const REASON_KEYS = ["demo", "conseil", "formation", "sav", "autre"] as const;
export type ReasonKey = (typeof REASON_KEYS)[number];
export const MODE_KEYS = ["locaux", "site", "visio", "tel"] as const;

// Créneaux proposés pour les rendez-vous (à garder identiques à ceux de public/contact.php).
export const RDV = {
  weekdaySlots: ["08:30", "09:30", "10:30", "11:30", "14:00", "15:00", "16:00", "17:00"],
  saturdaySlots: ["09:00", "10:00", "11:00", "12:00"],
  maxDays: 90,
};

// ---------- Éléments non traduits (pictogrammes, images) ----------
const FAMILY_META: { route: "equipment" | "consumables"; icon: string; image: string }[] = [
  { route: "equipment", icon: lu("microscope"), image: "/images/equipe-laboratoire.webp" },
  { route: "consumables", icon: lu("test-tubes"), image: "/images/consommables-laboratoire.webp" },
];

const SUB_ICONS: Record<string, string> = {
  centrifugation: lu("fan"),
  thermoregulation: lu("thermometer"),
  "pesee-analyse": lu("scale"),
  agitation: lu("waves"),
  "optique-mesure": lu("scan-search"),
  "pipetage-plasturgie": lu("pipette"),
  verrerie: lu("beaker"),
  filtration: lu("filter"),
  "diagnostic-prelevement": lu("syringe"),
  "protection-hygiene": lu("shield-check"),
  "ph-metrie": lu("droplets"),
  "amenagement-laboratoire": lu("wind"),
  "securite-stockage": lu("shield-alert"),
};

export const SECTOR_ICONS: Record<string, string> = {
  recherche: lu("dna"),
  industrie: lu("factory"),
  enseignement: lu("graduation-cap"),
};

export const SERVICE_ICONS = [
  lu("messages-square"),
  lu("handshake"),
  lu("package"),
  lu("hard-hat"),
  lu("wrench"),
  lu("headset"),
];

export const VALUE_ICONS = [
  lu("shield-check"),
  lu("map-pin"),
  lu("badge-check"),
  lu("heart-handshake"),
];

// ---------- Accès aux données traduites ----------
const SUB_PHOTOS: Record<string, { src: string; alt: { fr: string; en: string } }> = {
  centrifugation: { src: "/images/equipements/centrifugation.webp", alt: { fr: "Centrifugeuse de paillasse à rotor, vue de face", en: "Benchtop centrifuge with rotor, front view" } },
  thermoregulation: { src: "/images/equipements/thermoregulation.webp", alt: { fr: "Autoclave, étuves et incubateurs de laboratoire", en: "Laboratory autoclave, ovens and incubators" } },
  "pesee-analyse": { src: "/images/equipements/pesee-analyse.webp", alt: { fr: "Balance analytique et instrument de mesure sur paillasse", en: "Analytical balance and measuring instrument on a lab bench" } },
  "pipetage-plasturgie": { src: "/images/equipements/pipetage-plasturgie.webp", alt: { fr: "Pipettes, tubes à essai sur portoirs colorés, boîtes de Petri et éprouvettes", en: "Pipettes, test tubes in colourful racks, Petri dishes and graduated cylinders" } },
  verrerie: { src: "/images/equipements/verrerie.webp", alt: { fr: "Verrerie borosilicatée graduée : fiole jaugée, éprouvette, bécher, flacon et erlenmeyer", en: "Graduated borosilicate glassware: volumetric flask, cylinder, beaker, bottle and conical flask" } },
  filtration: { src: "/images/equipements/filtration.webp", alt: { fr: "Fioles à vide, entonnoir, papier filtre et filtres seringue", en: "Filtering flasks, funnel, filter paper and syringe filters" } },
  "diagnostic-prelevement": { src: "/images/equipements/diagnostic-prelevement.webp", alt: { fr: "Tests rapides, tubes de prélèvement sur portoirs et seringues", en: "Rapid tests, collection tubes in racks and syringes" } },
  "protection-hygiene": { src: "/images/equipements/protection-hygiene.webp", alt: { fr: "Blouse, gants, lunettes, charlotte, chaussures et produit d'hygiène", en: "Lab coat, gloves, glasses, cap, shoes and hygiene product" } },
  agitation: { src: "/images/equipements/agitation.webp", alt: { fr: "Agitateur vortex de laboratoire", en: "Laboratory vortex mixer" } },
  "optique-mesure": { src: "/images/equipements/optique-mesure.webp", alt: { fr: "Réfractomètres numérique, à main et d'Abbe, avec verrerie de laboratoire", en: "Digital, handheld and Abbe refractometers with laboratory glassware" } },
};
// Galeries : plusieurs images pour une gamme (grande image à gauche, deux petites à droite).
type GalleryImg = { src: string; alt: { fr: string; en: string }; fit?: "contain" };
const SUB_GALLERIES: Record<string, GalleryImg[]> = {
  "ph-metrie": [
    { src: "/images/equipements/ph-metrie-1.webp", alt: { fr: "pH-mètre de paillasse avec électrode dans un bécher posé sur un agitateur magnétique", en: "Benchtop pH meter with an electrode in a beaker on a magnetic stirrer" }, fit: "contain" },
    { src: "/images/equipements/ph-metrie-2.webp", alt: { fr: "Appareil portable multiparamètre : pH, redox, oxygène dissous et conductivité", en: "Portable multiparameter meter: pH, redox, dissolved oxygen and conductivity" }, fit: "contain" },
  ],
  "amenagement-laboratoire": [
    { src: "/images/equipements/amenagement-1.webp", alt: { fr: "Salle de laboratoire aménagée avec paillasses centrales blanches et meubles bas", en: "Laboratory room fitted with white island benches and base units" } },
    { src: "/images/equipements/amenagement-2.webp", alt: { fr: "Paillasse centrale de laboratoire avec éviers, robinetterie et étagère à pipettes", en: "Laboratory island bench with sinks, taps and a pipette rack" }, fit: "contain" },
    { src: "/images/equipements/amenagement-3.webp", alt: { fr: "Paillasse murale avec évier et caissons à tiroirs", en: "Wall bench with sink and drawer units" } },
  ],
  "securite-stockage": [
    { src: "/images/equipements/securite-1.webp", alt: { fr: "Armoire de sécurité blanche à deux portes pour produits corrosifs", en: "White two-door safety cabinet for corrosive products" }, fit: "contain" },
    { src: "/images/equipements/securite-2.webp", alt: { fr: "Armoires de sécurité jaunes et blanches pour produits chimiques", en: "Yellow and white safety cabinets for chemicals" }, fit: "contain" },
    { src: "/images/equipements/securite-3.webp", alt: { fr: "Armoires de stockage blanches pour produits corrosifs, plusieurs formats", en: "White storage cabinets for corrosive products, several sizes" }, fit: "contain" },
  ],
};
export type Sub = { slug: string; title: string; text: string; items: string[]; icon: string; href: string; image?: string; imageAlt?: string; gallery?: { src: string; alt: string; fit?: "contain" }[] };
export type Family = { key: string; route: "equipment" | "consumables"; icon: string; image: string; title: string; text: string; href: string; subs: Sub[] };

export function families(l: Locale): Family[] {
  return getDict(l).families.map((f, i) => {
    const m = FAMILY_META[i];
    return {
      ...f, ...m, href: ROUTES[l][m.route],
      subs: f.subs.map((s) => ({ ...s, icon: SUB_ICONS[s.slug], gallery: SUB_GALLERIES[s.slug]?.map((g) => ({ src: g.src, alt: g.alt[l], fit: g.fit })), image: SUB_PHOTOS[s.slug]?.src, imageAlt: SUB_PHOTOS[s.slug]?.alt[l], href: `${ROUTES[l][m.route]}#${s.slug}` })),
    };
  });
}
export const allSubs = (l: Locale): (Sub & { familyTitle: string })[] =>
  families(l).flatMap((f) => f.subs.map((s) => ({ ...s, familyTitle: f.title })));

// Titre français d'une gamme : valeur envoyée par le formulaire (les e-mails restent en français pour l'équipe).
export const subFrTitle = (slug: string) => allSubs("fr").find((s) => s.slug === slug)?.title ?? slug;

export const sectors = (l: Locale) => {
  const subs = allSubs(l);
  return getDict(l).sectors.map((s) => ({
    ...s, icon: SECTOR_ICONS[s.slug], href: `${ROUTES[l].sectors}#${s.slug}`,
    links: s.ranges.map((r) => subs.find((x) => x.slug === r)!).filter(Boolean),
  }));
};
export const services = (l: Locale) => getDict(l).services.map((s, i) => ({ ...s, icon: SERVICE_ICONS[i] }));
export const values = (l: Locale) => getDict(l).values.map((s, i) => ({ ...s, icon: VALUE_ICONS[i] }));

// Index de la recherche du site (familles, gammes, produits, secteurs) : calculé au build, filtré dans le navigateur.
export type SearchItem = { label: string; href: string; group: string; type: "family" | "range" | "product" | "sector" | "news" | "event" };
export function searchItems(l: Locale): SearchItem[] {
  const out: SearchItem[] = [];
  for (const f of families(l)) {
    out.push({ label: f.title, href: f.href, group: "", type: "family" });
    for (const s of f.subs) {
      out.push({ label: s.title, href: s.href, group: f.title, type: "range" });
      for (const it of s.items) out.push({ label: it, href: s.href, group: s.title, type: "product" });
    }
  }
  for (const s of sectors(l)) out.push({ label: s.title, href: s.href, group: "", type: "sector" });
  return out;
}

export const tel = (p: string) => p.replace(/ /g, "");
export const waLink = (l: Locale, text?: string) =>
  `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text ?? getDict(l).whatsapp.text)}`;

export type { RouteKey };
