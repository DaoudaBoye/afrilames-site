// Crée un brouillon d'actualité ou d'événement :
//   npm run new:news -- "Titre en français" "English title"
//   npm run new:event -- "Titre en français" "English title" --date 2027-02-18 --time "9h–12h"
// Le fichier est créé avec "draft": true (ignoré au build) : complétez-le, puis supprimez cette ligne pour le publier.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const [kind, ...rest] = process.argv.slice(2);
if (!["news", "event", "announcement"].includes(kind)) { console.error("Usage : node scripts/new-content.mjs news|event|announcement \"Titre FR\" [\"Title EN\"] [--date AAAA-MM-JJ] [--start AAAA-MM-JJ --end AAAA-MM-JJ --type promo|greeting|info|important --display banner|popup|bar]"); process.exit(1); }
const flags = {};
const words = [];
for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith("--")) flags[rest[i].slice(2)] = rest[++i]; else words.push(rest[i]); }
const [titleFr, titleEn = ""] = words;
if (!titleFr) { console.error("Indiquez au moins le titre en français."); process.exit(1); }

const slug = titleFr.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const today = new Date().toISOString().slice(0, 10);
const folder = { news: "content/news", event: "content/events", announcement: "content/announcements" }[kind];
mkdirSync(folder, { recursive: true });
const file = `${folder}/${slug}.json`;
if (existsSync(file)) { console.error(`Existe déjà : ${file}`); process.exit(1); }

const text = (title, withPlace) => ({ title, summary: "", body: [""], ...(kind === "news" ? { points: [] } : {}), ...(withPlace ? { place: "" } : {}) });
const ann = { draft: true, type: flags.type || "promo", display: flags.display || "banner", theme: "teal", route: "contact", fr: { title: titleFr, text: "", cta: "" }, en: { title: titleEn, text: "", cta: "" } };
if (flags.start) ann.startDate = flags.start;
if (flags.end) ann.endDate = flags.end;
const data = kind === "announcement" ? ann : kind === "news"
  ? { draft: true, date: flags.date || today, category: "announcement", image: "", alt: { fr: "", en: "" }, fr: text(titleFr), en: text(titleEn) }
  : { draft: true, reason: "demo", ...(flags.date ? { date: flags.date } : {}), ...(flags.time ? { time: flags.time } : {}), image: "", alt: { fr: "", en: "" }, fr: text(titleFr, true), en: text(titleEn, true) };
// Les clés vides facultatives sont retirées pour ne pas échouer à la validation.
if (kind !== "announcement" && !data.image) { delete data.image; delete data.alt; }
for (const l of ["fr", "en"]) if (kind === "news" && !data[l].points.length) delete data[l].points;
writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log(`✓ Créé : ${file}\n  1. Complétez les textes FR et EN (summary, body…), ajoutez image/vidéo si besoin.\n  2. Supprimez la ligne "draft": true pour le publier.\n  3. npm run build`);
