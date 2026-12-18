"use client";
import { useEffect, useMemo, useState } from "react";
import { AnnPreview } from "../Announcements";
import { ANN_DISPLAYS, ANN_THEMES, ANN_TYPES, LINK_ROUTES, NEWS_CATEGORIES, REASONS, type AnnouncementItem, type EventItem, type NewsItem } from "@/lib/content-model";
import { MediaField } from "./MediaPicker";
import { Btn, Field, Ic, LinesField, Modal, Seg, Switch, fmtDate, slugify, useConfirm } from "./ui";

export const CAT_LABEL: Record<string, string> = { announcement: "Annonce", advice: "Conseil", product: "Produit", company: "Entreprise" };
export const REASON_LABEL: Record<string, string> = { demo: "Démonstration", conseil: "Conseil", formation: "Formation", sav: "Service après-vente", autre: "Autre" };
export const TYPE_LABEL: Record<string, string> = { promo: "Publicité / promotion", greeting: "Vœux / fête", info: "Information", important: "Important" };
export const DISPLAY_LABEL: Record<string, string> = { banner: "Bandeau visuel (accueil)", popup: "Fenêtre (une fois par visiteur)", bar: "Barre de texte (haut du site)" };
export const THEME_LABEL: Record<string, string> = { teal: "Turquoise", orange: "Orange", gold: "Or", violet: "Violet", green: "Vert", night: "Nuit" };
export const ROUTE_LABEL: Record<string, string> = { home: "Accueil", about: "À propos", equipment: "Équipements", consumables: "Consommables", sectors: "Secteurs", news: "Actualités", events: "Événements", appointment: "Prendre rendez-vous", contact: "Contact" };
export const THEME_COLOR: Record<string, string> = { teal: "#13929b", orange: "#f5a04a", gold: "#e0a826", violet: "#7a3fb0", green: "#2f9e5f", night: "#0f2a43" };

type Lang = "fr" | "en";
const LangTabs = ({ lang, set }: { lang: Lang; set: (l: Lang) => void }) => (
  <div className="ad-langs" role="tablist" aria-label="Langue">
    {(["fr", "en"] as const).map((l) => <button key={l} type="button" role="tab" aria-selected={lang === l} className={lang === l ? "on" : ""} onClick={() => set(l)}>{l === "fr" ? "Français" : "English"}</button>)}
  </div>
);

/** Brouillon local + détection de modifications non enregistrées. */
function useDraft<T>(initial: T) {
  const [d, setD] = useState<T>(initial);
  const [dirty, setDirty] = useState(false);
  const patch = (p: Partial<T>) => { setD((x) => ({ ...x, ...p })); setDirty(true); };
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  return { d, setD, patch, dirty, setDirty };
}

function Shell({ title, subtitle, dirty, saving, onBack, onSave, saveLabel, extra, children, side }: {
  title: string; subtitle?: string; dirty: boolean; saving: boolean; onBack: () => void; onSave: (draft: boolean) => void; saveLabel: string; extra?: React.ReactNode; children: React.ReactNode; side?: React.ReactNode;
}) {
  const confirm = useConfirm();
  const back = async () => { if (!dirty || (await confirm({ title: "Quitter sans enregistrer ?", text: "Vos modifications seront perdues.", ok: "Quitter", danger: true }))) onBack(); };
  return (
    <div className="ad-editor">
      <div className="ad-edhead">
        <button type="button" className="ad-back" onClick={back}><Ic n="back" size={16} /> Retour</button>
        <div className="ad-edtitle"><h1>{title}</h1>{subtitle && <span className="ad-muted">{subtitle}</span>}</div>
        <div className="ad-row">
          {extra}
          <Btn kind="ghost" disabled={saving} onClick={() => onSave(true)}>Enregistrer en brouillon</Btn>
          <Btn kind="primary" icon="check" disabled={saving} onClick={() => onSave(false)}>{saving ? "Enregistrement…" : saveLabel}</Btn>
        </div>
      </div>
      <div className={`ad-edbody${side ? " with-side" : ""}`}>
        <div className="ad-edmain">{children}</div>
        {side && <aside className="ad-edside">{side}</aside>}
      </div>
    </div>
  );
}

/** Aperçu fidèle du contenu tel que les visiteurs le liront (mise en forme simplifiée), dans les deux langues. */
function ItemPreview({ d, kind, onClose }: { d: NewsItem | EventItem; kind: "news" | "event"; onClose: () => void }) {
  const [l, setL] = useState<Lang>("fr");
  const t = d[l] as NewsItem["fr"] & { place?: string };
  const ev = d as EventItem; const nw = d as NewsItem;
  const when = kind === "event" ? (ev.date ? `${fmtDate(ev.date)}${ev.endDate ? ` → ${fmtDate(ev.endDate)}` : ""}${ev.time ? ` · ${ev.time}` : ""}` : (l === "fr" ? "Sur demande" : "On request")) : fmtDate(nw.date);
  return (
    <Modal title="Aperçu avant publication" onClose={onClose} wide>
      <div className="ad-row between" style={{ marginBottom: 12 }}><LangTabs lang={l} set={setL} /><span className="ad-muted ad-small">{d.status === "draft" ? "Brouillon : non visible sur le site" : "Visible sur le site après publication"}</span></div>
      <article className="ad-pv">
        {d.image && <img className="ad-pv-img" src={d.image} alt={d.alt?.[l] ?? ""} />}
        <p className="ad-pv-meta">{when}{kind === "event" && t.place ? ` · ${t.place}` : ""}</p>
        <h2>{t.title || <span className="ad-muted">(titre manquant)</span>}</h2>
        <p className="ad-pv-lead">{t.summary || <span className="ad-muted">(résumé manquant)</span>}</p>
        {(t.body ?? []).map((p, i) => <p key={i}>{p}</p>)}
        {kind === "news" && (t.points?.length ?? 0) > 0 && <ul>{t.points!.map((p, i) => <li key={i}>{p}</li>)}</ul>}
      </article>
    </Modal>
  );
}

const Card = ({ title, icon, children, hint }: { title: string; icon?: string; children: React.ReactNode; hint?: string }) => (
  <section className="ad-card ad-sec"><h2>{icon && <Ic n={icon} size={17} />}{title}</h2>{hint && <p className="ad-muted ad-sec-hint">{hint}</p>}<div className="ad-fields">{children}</div></section>
);

const SlugField = ({ value, isNew, auto, onChange, base }: { value: string; isNew: boolean; auto: boolean; onChange: (v: string) => void; base: string }) => (
  <Field label="Adresse (identifiant)" hint={isNew ? (base ? <>Adresse de la page : <code>{base}{value || "mon-titre"}/</code>. Générée depuis le titre, modifiable avant la première publication.</> : "Identifiant interne, généré depuis le titre.") : "Non modifiable après création."}>
    <input className="ad-input" value={value} readOnly={!isNew} disabled={!isNew} onChange={(e) => onChange(slugify(e.target.value))} placeholder="mon-titre" data-auto={auto} />
  </Field>
);

function extractYoutube(v: string) {
  const m = v.trim().match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/) || v.trim().match(/^([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : "";
}

function MediaBlock<T extends NewsItem | EventItem>({ d, patch }: { d: T; patch: (p: Partial<T>) => void }) {
  const [cur, setCur] = useState<"none" | "youtube" | "mp4">(d.video?.youtube ? "youtube" : d.video?.src !== undefined ? "mp4" : "none");
  const [yt, setYt] = useState(d.video?.youtube ?? "");
  const [ytErr, setYtErr] = useState("");
  const setMode = (m: string) => {
    setCur(m as "none" | "youtube" | "mp4");
    if (m === "none") patch({ video: undefined } as Partial<T>);
    if (m === "youtube") patch({ video: extractYoutube(yt) ? { youtube: extractYoutube(yt) } : undefined } as Partial<T>);
    if (m === "mp4") patch({ video: { src: "" } } as Partial<T>);
  };
  return (
    <Card title="Image et vidéo" icon="image" hint="Affichées sur la carte et en tête de la page détail. Image conseillée : 1200 × 800 px (JPG, WebP).">
      <MediaField label="Image principale" value={d.image} onChange={(v) => patch({ image: v } as Partial<T>)} />
      {(d.image || d.video) && (
        <div className="ad-two">
          <Field label="Description de l'image (FR)" hint="Lue par les lecteurs d'écran"><input className="ad-input" maxLength={200} value={d.alt?.fr ?? ""} onChange={(e) => patch({ alt: { fr: e.target.value, en: d.alt?.en ?? "" } } as Partial<T>)} /></Field>
          <Field label="Image description (EN)"><input className="ad-input" maxLength={200} value={d.alt?.en ?? ""} onChange={(e) => patch({ alt: { fr: d.alt?.fr ?? "", en: e.target.value } } as Partial<T>)} /></Field>
        </div>
      )}
      <div className="ad-field"><span className="ad-label">Vidéo</span>
        <Seg label="Type de vidéo" value={cur} onChange={setMode} options={[{ v: "none", label: "Aucune" }, { v: "youtube", label: "YouTube", icon: "video" }, { v: "mp4", label: "Fichier MP4", icon: "upload" }]} />
      </div>
      {cur === "youtube" && (
        <Field label="Lien ou identifiant YouTube" error={ytErr} hint="Collez l'adresse de la vidéo (https://www.youtube.com/watch?v=…).">
          <input className="ad-input" value={yt} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => {
            const raw = e.target.value; const id = extractYoutube(raw);
            setYt(id || raw); setYtErr(raw && !id ? "Adresse YouTube non reconnue." : "");
            patch({ video: id ? { youtube: id } : undefined } as Partial<T>);
          }} />
        </Field>
      )}
      {cur === "mp4" && (
        <>
          <MediaField label="Fichier vidéo MP4" kind="video" value={d.video?.src || undefined} onChange={(v) => patch({ video: { ...d.video, src: v ?? "" } } as Partial<T>)} hint="Maximum 60 Mo — préférez YouTube pour les longues vidéos." />
          <MediaField label="Image d'aperçu de la vidéo" value={d.video?.poster} onChange={(v) => patch({ video: { ...d.video, poster: v } } as Partial<T>)} />
        </>
      )}
    </Card>
  );
}

type SaveFn<T> = (item: T) => Promise<boolean>;
/* Horaire d'un événement : deux champs « heure » ; le texte enregistré reste « 9h – 17h » / « 12h15 ». */
const T_RE = /^\s*(\d{1,2})\s*h\s*(\d{2})?\s*(?:[-–—]\s*(\d{1,2})\s*h\s*(\d{2})?)?\s*$/i;
const hhmm = (h: string, m?: string) => `${h.padStart(2, "0")}:${(m ?? "00").padStart(2, "0")}`;
function parseTime(v?: string): { from: string; to: string } | null {
  const m = v ? T_RE.exec(v) : null;
  if (!m || +m[1] > 23 || (m[2] && +m[2] > 59) || (m[3] && +m[3] > 23) || (m[4] && +m[4] > 59)) return null;
  return { from: hhmm(m[1], m[2]), to: m[3] ? hhmm(m[3], m[4]) : "" };
}
const showT = (t: string) => { const [h, m] = t.split(":"); return `${+h}h${m === "00" ? "" : m}`; };
const composeTime = (from: string, to: string) => (from ? (to ? `${showT(from)} – ${showT(to)}` : showT(from)) : undefined);
function TimeRange({ value, disabled, onChange }: { value?: string; disabled?: boolean; onChange: (v?: string) => void }) {
  const p = parseTime(value);
  const from = p?.from ?? "", to = p?.to ?? "";
  const unknown = !!value && !p;
  const bad = !!from && !!to && to <= from;
  return (
    <Field label="Horaire (facultatif)" error={bad ? "L'heure de fin doit être après l'heure de début." : undefined} hint={unknown ? <>Horaire actuel non reconnu : « {value} ». Choisissez les heures pour le remplacer.</> : undefined}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, alignItems: "center" }}>
        <input type="time" aria-label="Heure de début" className="ad-input" value={from} disabled={disabled} onChange={(e) => onChange(composeTime(e.target.value, to))} />
        <input type="time" aria-label="Heure de fin" className="ad-input" value={to} min={from || undefined} disabled={disabled || !from} onChange={(e) => onChange(composeTime(from, e.target.value))} />
        {value ? <button type="button" className="ad-btn soft" disabled={disabled} onClick={() => onChange(undefined)} aria-label="Effacer l'horaire">Effacer</button> : <span />}
      </div>
    </Field>
  );
}

const need = (v: string | undefined, what: string) => (v && v.trim() ? null : `${what} est obligatoire.`);

// ====================== ACTUALITÉ ======================
export function NewsEditor({ item, isNew, onSave, onBack }: { item: NewsItem; isNew: boolean; onSave: SaveFn<NewsItem>; onBack: () => void }) {
  const { d, patch, dirty, setDirty } = useDraft<NewsItem>(item);
  const [lang, setLang] = useState<Lang>("fr");
  const [auto, setAuto] = useState(isNew && !item.slug);
  const [saving, setSaving] = useState(false);
  const [prev, setPrev] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const setT = (l: Lang, p: Partial<NewsItem["fr"]>) => patch({ [l]: { ...d[l], ...p } } as Partial<NewsItem>);
  const submit = async (draft: boolean) => {
    const e = [need(d.fr.title, "Le titre français"), need(d.fr.summary, "Le résumé français"), need(d.date, "La date"), need(d.slug, "L'adresse")].filter(Boolean) as string[];
    setErrs(e); if (e.length) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setSaving(true); const ok = await onSave({ ...d, status: draft ? "draft" : "published", draft: undefined, sample: undefined }); setSaving(false); if (ok) { setDirty(false); onBack(); }
  };
  return (
    <Shell title={isNew ? "Nouvelle actualité" : "Modifier l'actualité"} subtitle={d.status === "draft" ? "Brouillon" : "Publiée"} dirty={dirty} saving={saving} onBack={onBack} onSave={submit} saveLabel="Publier" extra={<Btn kind="soft" icon="eye" onClick={() => setPrev(true)}>Aperçu</Btn>} side={
      <Card title="Réglages" icon="star">
        <Field label="Date de publication *"><input type="date" className="ad-input" value={d.date} onChange={(e) => patch({ date: e.target.value })} /></Field>
        <Field label="Catégorie"><select className="ad-input" value={d.category} onChange={(e) => patch({ category: e.target.value as NewsItem["category"] })}>{NEWS_CATEGORIES.map((c) => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}</select></Field>
        <SlugField value={d.slug} isNew={isNew} auto={auto} base="/actualites/" onChange={(v) => { setAuto(false); patch({ slug: v }); }} />
        <Switch checked={!!d.archived} onChange={(v) => patch({ archived: v || undefined })} label="Archiver" hint="Déplace l'article dans les archives, même s'il est récent." />
        <p className="ad-muted ad-small">Les 9 articles les plus récents restent affichés ; les suivants passent automatiquement aux archives.</p>
      </Card>
    }>
      {errs.length > 0 && <div className="ad-alert err" role="alert"><Ic n="warn" /><ul>{errs.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <Card title="Contenu" icon="news">
        <div className="ad-between-row"><LangTabs lang={lang} set={setLang} />
          {lang === "en" && <Btn kind="soft" icon="copy" onClick={() => patch({ en: { ...d.fr } })}>Copier le texte français</Btn>}
        </div>
        {lang === "en" && !d.en.title.trim() && <p className="ad-muted ad-small ad-en-note"><Ic n="info" size={14} />Version anglaise facultative : tant qu'elle est vide, le site anglais affiche le texte français.</p>}
        <Field label={lang === "fr" ? "Titre *" : "Title"}><input className="ad-input" maxLength={160} value={d[lang].title} onChange={(e) => { setT(lang, { title: e.target.value }); if (lang === "fr" && auto) patch({ fr: { ...d.fr, title: e.target.value }, slug: slugify(e.target.value) } as Partial<NewsItem>); }} /></Field>
        <Field label={lang === "fr" ? "Résumé * (affiché sur la carte)" : "Summary"} hint={`${d[lang].summary.length}/400`}><textarea className="ad-input" rows={3} maxLength={400} value={d[lang].summary} onChange={(e) => setT(lang, { summary: e.target.value })} /></Field>
        <LinesField paragraphs label={lang === "fr" ? "Texte de l'article" : "Article text"} hint="Séparez les paragraphes par une ligne vide." rows={9} value={d[lang].body ?? []} onChange={(v) => setT(lang, { body: v })} />
        <LinesField label={lang === "fr" ? "Points clés (une ligne = une puce)" : "Key points (one per line)"} rows={4} value={d[lang].points ?? []} onChange={(v) => setT(lang, { points: v })} />
      </Card>
      <MediaBlock d={d} patch={patch} />
      {prev && <ItemPreview d={d} kind="news" onClose={() => setPrev(false)} />}
    </Shell>
  );
}

// ====================== ÉVÉNEMENT ======================
export function EventEditor({ item, isNew, onSave, onBack }: { item: EventItem; isNew: boolean; onSave: SaveFn<EventItem>; onBack: () => void }) {
  const { d, patch, dirty, setDirty } = useDraft<EventItem>(item);
  const [lang, setLang] = useState<Lang>("fr");
  const [auto, setAuto] = useState(isNew && !item.slug);
  const [saving, setSaving] = useState(false);
  const [prev, setPrev] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const setT = (l: Lang, p: Partial<EventItem["fr"]>) => patch({ [l]: { ...d[l], ...p } } as Partial<EventItem>);
  const submit = async (draft: boolean) => {
    const e = [need(d.fr.title, "Le titre français"), need(d.fr.summary, "Le résumé français"), need(d.fr.place, "Le lieu français"), need(d.slug, "L'adresse"),
      d.endDate && (!d.date || d.endDate < d.date) ? "La date de fin doit suivre la date de début." : null, d.time && !d.date ? "L'horaire nécessite une date." : null, d.time && !parseTime(d.time) ? "L'horaire n'est pas reconnu : choisissez les heures de début et de fin." : null, (() => { const t = parseTime(d.time); return t && t.to && t.to <= t.from ? "L'heure de fin doit être après l'heure de début." : null; })()].filter(Boolean) as string[];
    setErrs(e); if (e.length) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setSaving(true); const ok = await onSave({ ...d, status: draft ? "draft" : "published", draft: undefined, sample: undefined }); setSaving(false); if (ok) { setDirty(false); onBack(); }
  };
  return (
    <Shell title={isNew ? "Nouvel événement" : "Modifier l'événement"} subtitle={d.status === "draft" ? "Brouillon" : "Publié"} dirty={dirty} saving={saving} onBack={onBack} onSave={submit} saveLabel="Publier" extra={<Btn kind="soft" icon="eye" onClick={() => setPrev(true)}>Aperçu</Btn>} side={
      <Card title="Réglages" icon="star">
        <Field label="Motif"><select className="ad-input" value={d.reason} onChange={(e) => patch({ reason: e.target.value as EventItem["reason"] })}>{REASONS.map((r) => <option key={r} value={r}>{REASON_LABEL[r]}</option>)}</select></Field>
        <Field label="Date de début" hint="Laissez vide pour un événement « sur demande »."><input type="date" className="ad-input" value={d.date ?? ""} onChange={(e) => patch({ date: e.target.value || undefined, ...(e.target.value ? {} : { endDate: undefined, time: undefined }) })} /></Field>
        <Field label="Date de fin (facultatif)"><input type="date" className="ad-input" value={d.endDate ?? ""} min={d.date} disabled={!d.date} onChange={(e) => patch({ endDate: e.target.value || undefined })} /></Field>
        <TimeRange value={d.time} disabled={!d.date} onChange={(v) => patch({ time: v })} />
        <SlugField value={d.slug} isNew={isNew} auto={auto} base="/evenements/" onChange={(v) => { setAuto(false); patch({ slug: v }); }} />
        <Switch checked={!!d.archived} onChange={(v) => patch({ archived: v || undefined })} label="Archiver maintenant" hint="Un événement daté passe seul aux archives le lendemain de sa fin." />
      </Card>
    }>
      {errs.length > 0 && <div className="ad-alert err" role="alert"><Ic n="warn" /><ul>{errs.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <Card title="Contenu" icon="event">
        <div className="ad-between-row"><LangTabs lang={lang} set={setLang} />
          {lang === "en" && <Btn kind="soft" icon="copy" onClick={() => patch({ en: { ...d.fr } })}>Copier le texte français</Btn>}
        </div>
        {lang === "en" && !d.en.title.trim() && <p className="ad-muted ad-small ad-en-note"><Ic n="info" size={14} />Version anglaise facultative : tant qu'elle est vide, le site anglais affiche le texte français.</p>}
        <Field label={lang === "fr" ? "Titre *" : "Title"}><input className="ad-input" maxLength={160} value={d[lang].title} onChange={(e) => { setT(lang, { title: e.target.value }); if (lang === "fr" && auto) patch({ fr: { ...d.fr, title: e.target.value }, slug: slugify(e.target.value) } as Partial<EventItem>); }} /></Field>
        <Field label={lang === "fr" ? "Lieu *" : "Place"}><input className="ad-input" maxLength={160} value={d[lang].place} onChange={(e) => setT(lang, { place: e.target.value })} /></Field>
        <Field label={lang === "fr" ? "Résumé *" : "Summary"} hint={`${d[lang].summary.length}/400`}><textarea className="ad-input" rows={3} maxLength={400} value={d[lang].summary} onChange={(e) => setT(lang, { summary: e.target.value })} /></Field>
        <LinesField paragraphs label={lang === "fr" ? "Description détaillée" : "Detailed description"} hint="Séparez les paragraphes par une ligne vide." rows={8} value={d[lang].body ?? []} onChange={(v) => setT(lang, { body: v })} />
      </Card>
      <MediaBlock d={d} patch={patch} />
      {prev && <ItemPreview d={d} kind="event" onClose={() => setPrev(false)} />}
    </Shell>
  );
}

// ====================== ANNONCE ======================
export function AnnouncementEditor({ item, isNew, onSave, onBack }: { item: AnnouncementItem; isNew: boolean; onSave: SaveFn<AnnouncementItem>; onBack: () => void }) {
  const { d, patch, dirty, setDirty } = useDraft<AnnouncementItem>(item);
  const [lang, setLang] = useState<Lang>("fr");
  const [mode, setMode] = useState<"desktop" | "mobile">("desktop");
  const [auto, setAuto] = useState(isNew && !item.slug);
  const [saving, setSaving] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const [link, setLink] = useState<"none" | "page" | "url">(d.route ? "page" : d.url ? "url" : "none");
  const display = d.display ?? "banner";
  const overlay = d.overlay !== false;
  const setT = (l: Lang, p: Partial<AnnouncementItem["fr"]>) => patch({ [l]: { ...d[l], ...p } } as Partial<AnnouncementItem>);
  const setLinkMode = (m: "none" | "page" | "url") => { setLink(m); patch({ route: m === "page" ? d.route ?? "contact" : undefined, url: m === "url" ? d.url ?? "" : undefined }); };
  const submit = async (draft: boolean) => {
    const e = [need(d.fr.title, "Le titre français"), need(d.en.title, "Le titre anglais"), need(d.slug, "L'adresse"),
      d.endDate && d.startDate && d.endDate < d.startDate ? "La date de fin doit suivre la date de début." : null,
      link === "url" && d.url && !/^https:\/\//.test(d.url) ? "Le lien externe doit commencer par https://" : null,
      !overlay && !d.image && !d.imageMobile ? "« Image seule » nécessite une image." : null,
      !overlay && (!d.fr.alt || !d.en.alt) ? "Décrivez l'image en français et en anglais (accessibilité)." : null].filter(Boolean) as string[];
    setErrs(e); if (e.length) { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setSaving(true); const ok = await onSave({ ...d, url: link === "url" && d.url ? d.url : undefined, route: link === "page" ? d.route : undefined, status: draft ? "draft" : "published", draft: undefined, sample: undefined }); setSaving(false); if (ok) { setDirty(false); onBack(); }
  };
  const preview = useMemo(() => ({ ...d }), [d]);
  return (
    <Shell title={isNew ? "Nouvelle annonce" : "Modifier l'annonce"} subtitle={d.status === "draft" ? "Brouillon" : "Publiée"} dirty={dirty} saving={saving} onBack={onBack} onSave={submit} saveLabel="Publier" side={
      <>
        <section className="ad-card ad-sec ad-preview">
          <h2><Ic n="eye" size={17} />Aperçu</h2>
          <div className="ad-between-row"><LangTabs lang={lang} set={setLang} />{display !== "bar" && <Seg label="Appareil" value={mode} onChange={setMode} options={[{ v: "desktop", label: "Ordinateur" }, { v: "mobile", label: "Mobile" }]} />}</div>
          <div className="ad-prev-stage"><AnnPreview item={preview} l={lang} mode={mode} /></div>
          <p className="ad-muted ad-small">Rendu identique à celui du site.</p>
        </section>
        <Card title="Période d'affichage" icon="clock" hint="Laissez vide pour afficher tout de suite et sans limite.">
          <Field label="Début"><input type="date" className="ad-input" value={d.startDate ?? ""} onChange={(e) => patch({ startDate: e.target.value || undefined })} /></Field>
          <Field label="Fin (incluse)"><input type="date" className="ad-input" value={d.endDate ?? ""} min={d.startDate} onChange={(e) => patch({ endDate: e.target.value || undefined })} /></Field>
        </Card>
      </>
    }>
      {errs.length > 0 && <div className="ad-alert err" role="alert"><Ic n="warn" /><ul>{errs.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <Card title="Type et affichage" icon="megaphone">
        <div className="ad-field"><span className="ad-label">Type</span>
          <Seg label="Type" value={d.type} onChange={(v) => patch({ type: v })} options={ANN_TYPES.map((t) => ({ v: t, label: TYPE_LABEL[t] }))} /></div>
        <div className="ad-field"><span className="ad-label">Où l'afficher ?</span>
          <div className="ad-choices">{ANN_DISPLAYS.map((x) => <button key={x} type="button" className={display === x ? "on" : ""} aria-pressed={display === x} onClick={() => patch({ display: x })}><b>{DISPLAY_LABEL[x]}</b><small>{x === "banner" ? "Grande bannière avec image, sous l'en-tête de l'accueil. Carrousel s'il y en a plusieurs." : x === "popup" ? "S'ouvre une seule fois par visiteur. Idéal pour les vœux de fête." : "Fine barre fermable tout en haut de chaque page."}</small></button>)}</div></div>
        <div className="ad-field"><span className="ad-label">Couleur</span>
          <div className="ad-swatches">{ANN_THEMES.map((t) => <button key={t} type="button" className={(d.theme ?? "teal") === t ? "on" : ""} aria-pressed={(d.theme ?? "teal") === t} onClick={() => patch({ theme: t })} title={THEME_LABEL[t]}><i style={{ background: THEME_COLOR[t] }} />{THEME_LABEL[t]}</button>)}</div>
          <span className="ad-hint">La barre de texte prend la couleur du type (Important = orange, Publicité = violet, sinon bleu nuit).</span></div>
      </Card>
      {display !== "bar" && (
        <Card title="Visuel" icon="image" hint="Bandeau : 1600 × 520 px. Fenêtre : 800 × 1000 px. Sans image, un fond coloré décoré est utilisé.">
          <MediaField label="Image (ordinateur)" value={d.image} onChange={(v) => patch({ image: v })} />
          <MediaField label="Image pour mobile (facultatif)" value={d.imageMobile} onChange={(v) => patch({ imageMobile: v })} hint="Format plus haut, lisible sur petit écran." />
          <Switch checked={overlay} onChange={(v) => patch({ overlay: v ? undefined : false })} label="Afficher le texte sur l'image" hint="Désactivez si votre image est déjà une affiche complète (texte intégré)." />
        </Card>
      )}
      <Card title="Texte" icon="edit">
        <LangTabs lang={lang} set={setLang} />
        <Field label={lang === "fr" ? "Titre *" : "Title *"}><input className="ad-input" maxLength={160} value={d[lang].title} onChange={(e) => { setT(lang, { title: e.target.value }); if (lang === "fr" && auto) patch({ fr: { ...d.fr, title: e.target.value }, slug: slugify(e.target.value) } as Partial<AnnouncementItem>); }} /></Field>
        <Field label={lang === "fr" ? "Texte (facultatif)" : "Text (optional)"} hint={`${(d[lang].text ?? "").length}/300`}><textarea className="ad-input" rows={3} maxLength={300} value={d[lang].text ?? ""} onChange={(e) => setT(lang, { text: e.target.value })} /></Field>
        <Field label={lang === "fr" ? "Texte du bouton" : "Button label"}><input className="ad-input" maxLength={60} placeholder={lang === "fr" ? "En savoir plus" : "Learn more"} value={d[lang].cta ?? ""} onChange={(e) => setT(lang, { cta: e.target.value })} /></Field>
        {display !== "bar" && <Field label={lang === "fr" ? `Description de l'image${overlay ? "" : " *"}` : `Image description${overlay ? "" : " *"}`} hint="Pour les lecteurs d'écran. Obligatoire si l'image seule porte le message."><input className="ad-input" maxLength={200} value={d[lang].alt ?? ""} onChange={(e) => setT(lang, { alt: e.target.value })} /></Field>}
        {lang === "en" && <Btn kind="soft" icon="copy" onClick={() => patch({ en: { ...d.fr } })}>Copier le texte français</Btn>}
      </Card>
      <Card title="Lien" icon="link" hint="Où mène le bouton (ou la bannière entière si elle n'a pas de texte).">
        <Seg label="Lien" value={link} onChange={setLinkMode} options={[{ v: "none", label: "Aucun" }, { v: "page", label: "Page du site" }, { v: "url", label: "Site externe" }]} />
        {link === "page" && <Field label="Page"><select className="ad-input" value={d.route ?? "contact"} onChange={(e) => patch({ route: e.target.value as AnnouncementItem["route"] })}>{LINK_ROUTES.map((r) => <option key={r} value={r}>{ROUTE_LABEL[r]}</option>)}</select></Field>}
        {link === "url" && <Field label="Adresse (https://…)"><input className="ad-input" type="url" maxLength={300} placeholder="https://" value={d.url ?? ""} onChange={(e) => patch({ url: e.target.value })} /></Field>}
        <SlugField value={d.slug} isNew={isNew} auto={auto} base="" onChange={(v) => { setAuto(false); patch({ slug: v }); }} />
      </Card>
    </Shell>
  );
}

export const blankNews = (): NewsItem => ({ slug: "", status: "published", date: new Date().toISOString().slice(0, 10), category: "announcement", fr: { title: "", summary: "" }, en: { title: "", summary: "" } });
export const blankEvent = (): EventItem => ({ slug: "", status: "published", reason: "demo", fr: { title: "", summary: "", place: "" }, en: { title: "", summary: "", place: "" } });
export const blankAnn = (): AnnouncementItem => ({ slug: "", status: "published", type: "promo", display: "banner", theme: "teal", fr: { title: "" }, en: { title: "" } });
