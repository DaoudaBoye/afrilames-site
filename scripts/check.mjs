// Signale les valeurs de démonstration encore présentes avant publication.
// `npm run check` : avertit seulement (appelé avant chaque build). `npm run check:prod` : échoue s'il reste une valeur à remplacer.
import { readFileSync, existsSync, readdirSync } from "node:fs";

const strict = process.argv.includes("--strict");
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : "");
const site = read("lib/site.ts");
const php = read("public/contact.php");

const required = [];
const notes = [];
if (/exemple\.sn/.test(site)) required.push("lib/site.ts : domaine, e-mail ou adresse « exemple.sn » à remplacer");
if (/000 00 00|221770000000/.test(site)) required.push("lib/site.ts : numéros de téléphone / WhatsApp fictifs");
if (/\[À COMPLÉTER/.test(site)) required.push("lib/site.ts : informations légales (LEGAL) à compléter — raison sociale, NINEA, RCCM, adresse, hébergeur…");
if (/exemple\.sn/.test(php)) required.push("public/contact.php : $TO et $FROM à remplacer par vos adresses");
if (/CHANGER-CETTE-VALEUR/.test(php)) required.push("public/contact.php : $SECRET à remplacer par une chaîne aléatoire");
if (/PARTNER_BRANDS: string\[\] = \[\]/.test(site)) notes.push("Aucune marque partenaire renseignée : la section « Partenaires » est masquée.");
if (/CATALOG_PDF: string = ""/.test(site)) notes.push("Aucun catalogue PDF : le bouton de téléchargement est masqué.");
notes.push("Rendez-vous : vérifier que les créneaux (RDV dans lib/site.ts, identiques dans public/contact.php) correspondent à vos horaires réels.");
notes.push("Vérifier les textes commerciaux (délais, garanties, livraison, installation, maintenance) et les photos (droits d'usage).");

// ---------- Contenu (content/news, content/events) : erreurs bloquantes ----------
// Listes à garder identiques à lib/content.ts (NEWS_CATEGORIES) et lib/site.ts (REASON_KEYS).
const CATEGORIES = ["announcement", "advice", "product", "company"];
const REASONS = ["demo", "conseil", "formation", "sav", "autre"];
const errors = [];
const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
const mediaOk = (p) => typeof p === "string" && p.startsWith("/") && existsSync("public" + p);
let samples = 0, drafts = 0, total = { news: 0, events: 0, ann: 0 };
// Annonces (publicités, vœux)
const ROUTE_KEYS = ["home", "about", "equipment", "consumables", "sectors", "news", "events", "appointment", "contact", "legal", "privacy"];
if (existsSync("content/announcements")) {
  for (const f of readdirSync("content/announcements").filter((x) => x.endsWith(".json") && !x.startsWith("_"))) {
    const where = `content/announcements/${f}`;
    const bad = (m) => errors.push(`${where} : ${m}`);
    let j;
    try { j = JSON.parse(readFileSync(where, "utf8")); } catch (e) { bad("JSON invalide (" + e.message + ")"); continue; }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\.json$/.test(f)) bad("nom de fichier invalide (minuscules, chiffres, tirets)");
    if (j.draft) { drafts++; continue; }
    total.ann++;
    if (j.sample) samples++;
    const display = j.display ?? "banner";
    if (!["promo", "greeting", "info", "important"].includes(j.type)) bad("type doit être : promo, greeting, info ou important");
    if (!["banner", "popup", "bar"].includes(display)) bad("display doit être : banner, popup ou bar");
    if (j.theme !== undefined && !["teal", "orange", "gold", "violet", "green", "night"].includes(j.theme)) bad("theme doit être : teal, orange, gold, violet, green ou night");
    for (const lang of ["fr", "en"]) {
      if (!j[lang]?.title?.trim()) bad(`${lang}.title manquant`);
      if (display === "bar" && !j[lang]?.text?.trim()) bad(`${lang}.text manquant (le bandeau texte en a besoin)`);
    }
    if (j.startDate !== undefined && !validDate(j.startDate)) bad("startDate invalide (AAAA-MM-JJ)");
    if (j.endDate !== undefined && (!validDate(j.endDate) || (j.startDate && j.endDate < j.startDate))) bad("endDate invalide ou antérieure à startDate");
    if (j.route !== undefined && !ROUTE_KEYS.includes(j.route)) bad(`route doit être l'une de : ${ROUTE_KEYS.join(", ")}`);
    if (j.url !== undefined && !/^https:\/\//.test(j.url)) bad("url doit commencer par https://");
    if (j.route && j.url) bad("indiquez route OU url, pas les deux");
    for (const k of ["image", "imageMobile"]) if (j[k] !== undefined && !mediaOk(j[k])) bad(`${k} introuvable : « ${j[k]} » (déposez le fichier dans public/images/annonces/)`);
    if (display === "bar" && j.image) notes.push(`${where} : l'image est ignorée pour un bandeau texte (display « bar »).`);
    if ((j.image || j.imageMobile) && j.overlay === false) for (const lang of ["fr", "en"]) if (!j[lang]?.alt?.trim()) bad(`${lang}.alt requis : l'image est une affiche sans texte superposé (overlay: false)`);
    if (j.overlay === false && !j.image && !j.imageMobile) bad("overlay: false n'a de sens qu'avec une image");
    if (j.overlay === false && display === "bar") bad("overlay: false ne s'applique pas à un bandeau texte");
  }
}
for (const kind of ["news", "events"]) {
  const dir = `content/${kind}`;
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json") && !x.startsWith("_"))) {
    const where = `${dir}/${f}`;
    const bad = (m) => errors.push(`${where} : ${m}`);
    let j;
    try { j = JSON.parse(readFileSync(where, "utf8")); } catch (e) { bad("JSON invalide (" + e.message + ")"); continue; }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*\.json$/.test(f)) bad("nom de fichier invalide : lettres minuscules, chiffres et tirets uniquement (il devient l'adresse de la page)");
    if (j.draft) { drafts++; continue; }
    total[kind]++;
    if (j.sample) samples++;
    for (const lang of ["fr", "en"]) {
      const c = j[lang];
      if (!c || typeof c !== "object") { bad(`bloc « ${lang} » manquant`); continue; }
      if (!c.title?.trim()) bad(`${lang}.title manquant`);
      if (!c.summary?.trim()) bad(`${lang}.summary manquant`);
      if (c.body !== undefined && !(Array.isArray(c.body) && c.body.every((x) => typeof x === "string"))) bad(`${lang}.body doit être une liste de paragraphes (texte)`);
      if (c.points !== undefined && !(Array.isArray(c.points) && c.points.every((x) => typeof x === "string"))) bad(`${lang}.points doit être une liste de textes`);
      if (kind === "events" && !c.place?.trim()) bad(`${lang}.place (lieu) manquant`);
    }
    if (kind === "news") {
      if (!validDate(j.date)) bad("date manquante ou invalide (format AAAA-MM-JJ)");
      if (!CATEGORIES.includes(j.category)) bad(`category doit être l'une de : ${CATEGORIES.join(", ")}`);
    } else {
      if (!REASONS.includes(j.reason)) bad(`reason doit être l'une de : ${REASONS.join(", ")}`);
      if (j.date !== undefined && !validDate(j.date)) bad("date invalide (format AAAA-MM-JJ) ; omettez-la pour un événement « sur rendez-vous »");
      if (j.endDate !== undefined && (!validDate(j.endDate) || !j.date || j.endDate < j.date)) bad("endDate invalide ou antérieure à date");
      if ((j.endDate || j.time) && !j.date) bad("time/endDate nécessitent une date");
    }
    if (j.image !== undefined && !mediaOk(j.image)) bad(`image introuvable : « ${j.image} » (déposez le fichier dans public/, ex. /images/mon-image.webp)`);
    if (j.video !== undefined) {
      const v = j.video;
      if (!v.src && !v.youtube) bad("video : indiquez src (MP4 dans public/videos/) ou youtube (identifiant)");
      if (v.src && !mediaOk(v.src)) bad(`video.src introuvable : « ${v.src} »`);
      if (v.poster && !mediaOk(v.poster)) bad(`video.poster introuvable : « ${v.poster} »`);
      if (v.youtube && !/^[\w-]{11}$/.test(v.youtube)) bad("video.youtube doit être l'identifiant de 11 caractères (pas l'adresse complète)");
      if (v.src && !v.poster && !j.image) notes.push(`${where} : vidéo sans image d'aperçu (poster) : la vignette des listes sera vide.`);
    }
    if ((j.image || j.video) && !(j.alt?.fr && j.alt?.en)) bad("alt.fr et alt.en (description de l'image) requis pour l'accessibilité");
  }
}
notes.unshift(`Contenu : ${total.news} actualité(s), ${total.events} événement(s), ${total.ann} annonce(s)${drafts ? `, ${drafts} brouillon(s) ignoré(s)` : ""}.`);
if (samples) notes.push(`${samples} actualité(s)/événement(s) par défaut (« sample »: true) : exemples à remplacer ou archiver (dossier content/).`);
if (errors.length) {
  console.log("\n✖  Contenu invalide (corrigez avant de construire le site) :");
  errors.forEach((e) => console.log("   - " + e));
}

if (required.length) {
  console.log("\n⚠  Avant publication, il reste à remplacer :");
  required.forEach((r) => console.log("   - " + r));
}
if (notes.length) {
  console.log("\nℹ  À noter :");
  notes.forEach((n) => console.log("   - " + n));
}
console.log(required.length ? "\n(Valeurs de démonstration détectées : `npm run check:prod` fait échouer la vérification tant qu'elles restent.)\n" : "\n✓ Aucune valeur de démonstration détectée.\n");
if (strict && required.length) process.exit(1);
if (errors.length) process.exit(1);
