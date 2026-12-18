"use client";
import { PARTNER_PRESET } from "./partnerPreset";
import { useCallback, useEffect, useState } from "react";
import { HERO_FOCUS, HERO_KEYS, type EventItem, isEventArchived, isPublished, sortNews, todayLocal, type HeroKey, type HeroOverride, type LiveContent } from "@/lib/content-model";
import { api, type Backup } from "./api";
import { CAT_LABEL, REASON_LABEL, TYPE_LABEL, DISPLAY_LABEL } from "./Editors";
import { MediaField, MediaPicker } from "./MediaPicker";
import { Badge, Btn, Field, Ic, PasswordInput, STRENGTH, Skeleton, Switch, bytes, fmtDate, fmtDateTime, strength, useConfirm, useToast } from "./ui";

type Section = "news" | "events" | "announcements";
const SECTION_TITLE: Record<Section, string> = { news: "Actualités", events: "Événements", announcements: "Annonces" };

// ====================== TABLEAU DE BORD ======================
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const greeting = () => { const h = new Date().getHours(); return h < 5 ? "Bonsoir" : h < 18 ? "Bonjour" : "Bonsoir"; };
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

/** « À surveiller » : ce qui demande une action, calculé sur les contenus réels. */
function WatchCard({ c, go }: { c: LiveContent; go: (r: string) => void }) {
  const today = todayLocal();
  const day = (iso: string) => new Date(iso + "T12:00:00").getTime();
  const left = (iso: string) => Math.round((day(iso) - day(today)) / 864e5);
  const inDays = (n: number) => (n <= 0 ? "aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`);
  type Item = { key: string; icon: string; title: string; sub: string; to: string; warn?: boolean };
  const items: Item[] = [];
  for (const a of c.announcements) {
    if (!isPublished(a) || !a.endDate || a.endDate < today || (a.startDate && a.startDate > today)) continue;
    const n = left(a.endDate);
    if (n <= 14) items.push({ key: "a" + a.slug, icon: "megaphone", title: a.fr.title, sub: `Se termine ${inDays(n)} · ${fmtDate(a.endDate)}`, to: `/announcements/edit/${a.slug}`, warn: n <= 3 });
  }
  for (const e of c.events) {
    if (!isPublished(e) || !e.date || e.date < today) continue;
    const n = left(e.date);
    if (n <= 30) items.push({ key: "e" + e.slug, icon: "event", title: e.fr.title, sub: `${n <= 0 ? "Aujourd'hui" : n === 1 ? "Demain" : `Dans ${n} jours`} · ${fmtDate(e.date)}`, to: `/events/edit/${e.slug}` });
  }
  const dn = c.news.filter((x) => x.status === "draft").length, de = c.events.filter((x) => x.status === "draft").length, da = c.announcements.filter((x) => x.status === "draft").length;
  if (dn) items.push({ key: "dn", icon: "news", title: plural(dn, "actualité en brouillon", "actualités en brouillon"), sub: "À terminer et publier", to: "/news" });
  if (de) items.push({ key: "de", icon: "event", title: plural(de, "événement en brouillon", "événements en brouillon"), sub: "À terminer et publier", to: "/events" });
  if (da) items.push({ key: "da", icon: "megaphone", title: plural(da, "annonce en brouillon", "annonces en brouillon"), sub: "À terminer et publier", to: "/announcements" });
  const shown = items.slice(0, 7);
  return (
    <section className="ad-card ad-chart ad-watch" aria-label="À surveiller">
      <div className="ad-chart-h"><div><h2>À surveiller</h2><p>Ce qui demande votre attention : fins d'annonces, événements proches, brouillons.</p></div></div>
      {shown.length === 0 ? <p className="ad-chart-empty">Rien à signaler pour le moment.</p> : (
        <ul className="ad-watch-l">
          {shown.map((it) => (
            <li key={it.key}><button type="button" onClick={() => go(it.to)}>
              <span className={`ic${it.warn ? " warn" : ""}`}><Ic n={it.icon} size={17} /></span>
              <span className="tx"><b>{it.title}</b><small>{it.sub}</small></span>
              <Ic n="chevr" size={15} />
            </button></li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Activité récente : les sauvegardes créées à chaque publication (données réelles du serveur). */
function ActivityCard({ go, rev }: { go: (r: string) => void; rev: number }) {
  const [list, setList] = useState<Backup[] | null>(null);
  useEffect(() => { let off = false; api<{ backups: Backup[] }>("backups").then((r) => { if (!off) setList(r.ok ? r.backups : []); }).catch(() => { if (!off) setList([]); }); return () => { off = true; }; }, [rev]);
  const days: { k: string; label: string; n: number; manual: number; last: string }[] = [];
  const nowD = new Date(), yest = new Date(); yest.setDate(nowD.getDate() - 1);
  for (const b of list ?? []) {
    const d = new Date(b.time), k = d.toDateString();
    let g = days.find((x) => x.k === k);
    if (!g) { if (days.length >= 4) continue; g = { k, label: k === nowD.toDateString() ? "aujourd'hui" : k === yest.toDateString() ? "hier" : "le " + d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }), n: 0, manual: 0, last: b.time }; days.push(g); }
    if (b.manual) g.manual++; else g.n++;
  }
  return (
    <section className="ad-card ad-sec ad-act">
      <h2><Ic n="clock" size={17} />Activité récente</h2>
      {list === null ? <p className="ad-muted ad-small">Chargement…</p> : list.length === 0 ? <p className="ad-muted ad-small">Aucune publication enregistrée pour le moment. Chaque publication crée une sauvegarde qui apparaîtra ici.</p> : (
        <ul>
          {days.map((d) => (
            <li key={d.k}><span className="ad-act-dot"><Ic n="save" size={14} /></span><span><b>{d.n > 0 ? `${d.n} publication${d.n > 1 ? "s" : ""} ${d.label}` : `Sauvegarde manuelle ${d.label}`}</b><small>Dernière à {new Date(d.last).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}{d.manual && d.n > 0 ? ` · ${d.manual} sauvegarde${d.manual > 1 ? "s" : ""} manuelle${d.manual > 1 ? "s" : ""}` : ""}</small></span></li>
          ))}
        </ul>
      )}
      <button type="button" className="ad-link" onClick={() => go("/backups")}>Voir les sauvegardes →</button>
    </section>
  );
}

export function Dashboard({ c, go, rev, updatedAt, onToggleAnn }: { c: LiveContent; go: (r: string) => void; rev: number; updatedAt?: string; onToggleAnn: (slug: string) => void }) {
  const today = todayLocal();
  const [q, setQ] = useState(""); const [flt, setFlt] = useState<"all" | "news" | "events">("all"); const [page, setPage] = useState(0);
  const [menu, setMenu] = useState(false);
  const samples = [...c.news, ...c.events, ...c.announcements].filter((x) => x.sample).length;
  const isActive = (a: LiveContent["announcements"][number]) => isPublished(a) && (!a.startDate || a.startDate <= today) && (!a.endDate || a.endDate >= today);
  const activeAnn = c.announcements.filter(isActive);
  const upcoming = c.events.filter((e) => isPublished(e) && !isEventArchived(e, today));
  const newsPub = c.news.filter(isPublished).length;
  const shownP = c.partners.filter((p) => !c.partnerInfo?.[p]?.hidden);
  const logos = shownP.filter((p) => c.partnerLogos?.[p]).length;
  const pct = (n: number, t: number) => (t > 0 ? Math.round((n / t) * 100) : 0);
  const stats = [
    { icon: "megaphone", title: "Annonces actives", n: activeAnn.length, sub: `${plural(c.announcements.length, "annonce", "annonces")} au total`, to: "/announcements", p: pct(activeAnn.length, c.announcements.length), tone: "orange" },
    { icon: "news", title: "Actualités publiées", n: newsPub, sub: plural(c.news.length - newsPub, "brouillon", "brouillons"), to: "/news", p: pct(newsPub, c.news.length), tone: "teal" },
    { icon: "event", title: "Événements à venir", n: upcoming.length, sub: `${c.events.length - upcoming.length} ${c.events.length - upcoming.length > 1 ? "passés ou brouillons" : "passé ou brouillon"}`, to: "/events", p: pct(upcoming.length, c.events.length), tone: "violet" },
    { icon: "handshake", title: "Partenaires", n: shownP.length, sub: shownP.length ? `${logos} logo(s) sur ${shownP.length}${c.partners.length > shownP.length ? ` · ${c.partners.length - shownP.length} masqué(s)` : ""}` : "Aucun partenaire affiché", to: "/partners", p: pct(logos, shownP.length), tone: "green" },
  ];
  type Row = { key: string; kind: "news" | "events"; slug: string; title: string; status?: string; sample?: boolean; date: string; over?: boolean };
  const rows: Row[] = [
    ...c.news.map((n) => ({ key: "n" + n.slug, kind: "news" as const, slug: n.slug, title: n.fr.title, status: n.status, sample: n.sample, date: n.date })),
    ...c.events.map((e) => ({ key: "e" + e.slug, kind: "events" as const, slug: e.slug, title: e.fr.title, status: e.status, sample: e.sample, date: e.date ?? "", over: isEventArchived(e, today) })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const filtered = rows.filter((r) => (flt === "all" || r.kind === flt) && (!q || r.title.toLowerCase().includes(q.toLowerCase())));
  const PER = 5; const pages = Math.max(1, Math.ceil(filtered.length / PER)); const cur = Math.min(page, pages - 1);
  const shown = filtered.slice(cur * PER, cur * PER + PER);
  const summary = [plural(activeAnn.length, "annonce active", "annonces actives"), plural(upcoming.length, "événement à venir", "événements à venir"), plural(newsPub, "actualité publiée", "actualités publiées")].join(" · ");
  return (
    <div>
      <section className="ad-welcome">
        <div className="ad-welcome-t">
          <div className="ad-wl"><h1>{greeting()}</h1><span>{summary}.</span></div>
          <span className="ad-online">Site en ligne{updatedAt ? ` · dernière publication ${fmtDateTime(updatedAt)}` : " · contenu d'origine, rien publié encore"}</span>
        </div>
        <div className="ad-pop">
          <Btn kind="primary" icon="plus" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>Nouvelle publication</Btn>
          {menu && (
            <div className="ad-menu" role="menu" onMouseLeave={() => setMenu(false)}>
              <button type="button" role="menuitem" onClick={() => go("/announcements/new")}><Ic n="megaphone" size={16} />Annonce ou vœux</button>
              <button type="button" role="menuitem" onClick={() => go("/news/new")}><Ic n="news" size={16} />Actualité</button>
              <button type="button" role="menuitem" onClick={() => go("/events/new")}><Ic n="event" size={16} />Événement</button>
            </div>
          )}
        </div>
      </section>
      {samples > 0 && (
        <div className="ad-alert warn"><Ic n="info" /><div><b>{samples} élément(s) d'exemple sont encore en ligne.</b> Modifiez-les ou supprimez-les pour les remplacer par vos vrais contenus.</div></div>
      )}
      <div className="ad-stats">
        {stats.map((s) => (
          <button key={s.title} type="button" className={`ad-card ad-stat tone-${s.tone}`} onClick={() => go(s.to)}>
            <span className="ad-stat-top"><span className="ad-stat-ic"><Ic n={s.icon} size={20} /></span><Ic n="chevr" size={16} /></span>
            <b>{s.n}</b>
            <span className="ad-stat-h">{s.title}</span>
            <small>{s.sub}</small>
            <span className="ad-prog" aria-hidden="true"><i style={{ width: `${s.p}%` }} /></span>
          </button>
        ))}
      </div>
      <div className="ad-dgrid">
        <div className="ad-dleft">
          <WatchCard c={c} go={go} />
          <section className="ad-card ad-tbl">
            <div className="ad-tbl-h">
              <h2>Dernières actualités et événements</h2>
              <div className="ad-tbl-tools">
                <div className="ad-search"><Ic n="search" size={16} /><input className="ad-input" type="search" placeholder="Rechercher" aria-label="Rechercher" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} /></div>
                <select className="ad-input ad-sel" aria-label="Filtrer" value={flt} onChange={(e) => { setFlt(e.target.value as typeof flt); setPage(0); }}>
                  <option value="all">Tout</option><option value="news">Actualités</option><option value="events">Événements</option>
                </select>
              </div>
            </div>
            <div className="ad-tbl-w">
              <table>
                <thead><tr><th>Titre</th><th>Type</th><th>Statut</th><th>Date</th><th className="r">Actions</th></tr></thead>
                <tbody>
                  {shown.length === 0 && <tr><td colSpan={5} className="ad-muted" style={{ textAlign: "center", padding: 28 }}>Aucun résultat.</td></tr>}
                  {shown.map((r) => (
                    <tr key={r.key}>
                      <td className="t"><button type="button" onClick={() => go(`/${r.kind}/edit/${r.slug}`)}>{r.title}</button>{r.sample && <span className="ad-ex" title="Contenu d'exemple à remplacer">Exemple</span>}</td>
                      <td><Badge kind={r.kind === "news" ? "teal" : "violet"}>{r.kind === "news" ? "Actualité" : "Événement"}</Badge></td>
                      <td>{r.status === "draft" ? <Badge kind="orange">Brouillon</Badge> : r.over ? <Badge kind="gray">Archivé</Badge> : <Badge kind="green">Publié</Badge>}</td>
                      <td className="d">{r.date ? fmtDate(r.date) : "Sur demande"}</td>
                      <td className="r"><Btn kind="ghost" icon="edit" aria-label="Modifier" title="Modifier" onClick={() => go(`/${r.kind}/edit/${r.slug}`)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ad-tbl-f">
              <span>{filtered.length === 0 ? "Aucun élément" : `Affichage de ${cur * PER + 1}-${Math.min(filtered.length, cur * PER + PER)} sur ${filtered.length}`}</span>
              <span className="ad-pager"><button type="button" disabled={cur === 0} onClick={() => setPage(cur - 1)}>Précédent</button><button type="button" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)}>Suivant</button></span>
            </div>
          </section>
        </div>
        <aside className="ad-side-col">
          <section className="ad-card ad-sec ad-short">
            <h2><Ic n="bolt" size={17} />Raccourcis</h2>
            <ul className="ad-short-l">
              {([["news", "Nouvelle actualité", "/news/new"], ["megaphone", "Nouvelle annonce", "/announcements/new"], ["event", "Nouvel événement", "/events/new"], ["handshake", "Nouveau partenaire", "/partners"], ["image", "Images d'en-tête", "/heroes"], ["folder", "Gérer les médias", "/media"]] as const).map(([ic, label, to]) => (
                <li key={to}><button type="button" onClick={() => go(to)}><Ic n={ic} size={17} /><span>{label}</span><Ic n="chevr" size={15} /></button></li>
              ))}
            </ul>
          </section>
          <section className="ad-card ad-sec ad-quick">
            <h2><Ic n="megaphone" size={17} />Annonces</h2>
            {c.announcements.length === 0 ? <p className="ad-muted">Aucune annonce. <button type="button" className="ad-link" onClick={() => go("/announcements/new")}>Créer la première</button></p> : (
              <ul>
                {c.announcements.slice(0, 4).map((a) => (
                  <li key={a.slug} className="ad-qa">
                    <div className="ad-qa-h"><b>{a.fr.title}</b>
                      <Switch checked={isPublished(a)} onChange={() => onToggleAnn(a.slug)} label="Afficher cette annonce" /></div>
                    <div className="ad-qa-b"><span><small>{isActive(a) ? "Affichée en ce moment" : isPublished(a) ? "Publiée, hors période" : "Brouillon"}</small><em>{TYPE_LABEL[a.type]}{a.endDate ? ` · jusqu'au ${fmtDate(a.endDate)}` : ""}</em></span>
                      <Btn kind="ghost" icon="edit" aria-label="Modifier" onClick={() => go(`/announcements/edit/${a.slug}`)} /></div>
                  </li>
                ))}
              </ul>
            )}
            {c.announcements.length > 0 && <button type="button" className="ad-link" onClick={() => go("/announcements")}>Voir toutes les annonces →</button>}
          </section>
          <ActivityCard go={go} rev={rev} />
        </aside>
      </div>
    </div>
  );
}

// ====================== LISTES ======================
type Row = { slug: string; status?: "published" | "draft"; sample?: boolean; archived?: boolean };
export type ItemState = { k: string; label: string; kind: "gray" | "green" | "orange" | "teal" | "violet" | "red" };
export function ItemList<T extends Row>({ section, items, title, meta, thumb, badges, go, onToggle, onDuplicate, onDelete, publicHref, state, extra }: {
  section: Section; items: T[]; title: (x: T) => string; meta: (x: T) => string; thumb: (x: T) => string | undefined; badges: (x: T) => React.ReactNode;
  go: (r: string) => void; onToggle: (x: T) => void; onDuplicate: (x: T) => void; onDelete: (x: T) => void; publicHref?: (x: T) => string;
  /** État affiché et filtrable (ex. Active, Expirée, Brouillon). Sans cette fonction : Publié / Brouillon. */
  state?: (x: T) => ItemState; extra?: React.ReactNode;
}) {
  const [q, setQ] = useState(""); const [f, setF] = useState("all");
  const st = (x: T): ItemState => (state ? state(x) : x.status === "draft" ? { k: "draft", label: "Brouillon", kind: "orange" } : { k: "published", label: "Publié", kind: "green" });
  const counts = new Map<string, { s: ItemState; n: number }>();
  for (const x of items) { const s = st(x); const e = counts.get(s.k); if (e) e.n++; else counts.set(s.k, { s, n: 1 }); }
  const filters = [{ k: "all", label: "Tous", n: items.length }, ...[...counts.values()].map((e) => ({ k: e.s.k, label: e.s.label, n: e.n }))];
  const cur = filters.some((x) => x.k === f) ? f : "all";
  const list = items.filter((x) => (cur === "all" || st(x).k === cur) && (!q || (title(x) + " " + x.slug).toLowerCase().includes(q.toLowerCase())));
  return (
    <div>
      <div className="ad-toolbar">
        <div className="ad-search"><Ic n="search" size={16} /><input className="ad-input" type="search" placeholder="Rechercher…" aria-label="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="ad-seg" role="group" aria-label="Filtrer par état">{filters.map((x) => <button key={x.k} type="button" className={cur === x.k ? "on" : ""} aria-pressed={cur === x.k} onClick={() => setF(x.k)}>{x.label} <small>{x.n}</small></button>)}</div>
        {extra}
        <Btn kind="primary" icon="plus" onClick={() => go(`/${section}/new`)}>Ajouter</Btn>
      </div>
      {list.length === 0 ? (
        <div className="ad-empty"><Ic n={section === "news" ? "news" : section === "events" ? "event" : "megaphone"} size={36} /><p>{items.length === 0 ? `Aucun élément dans « ${SECTION_TITLE[section]} » pour le moment.` : "Aucun résultat."}</p>{items.length === 0 && <Btn kind="primary" icon="plus" onClick={() => go(`/${section}/new`)}>Créer le premier</Btn>}</div>
      ) : (
        <ul className="ad-list">
          {list.map((x) => {
            const img = thumb(x);
            return (
              <li key={x.slug} className="ad-card ad-item">
                <button type="button" className="ad-item-main" onClick={() => go(`/${section}/edit/${x.slug}`)}>
                  <span className="ad-item-thumb">{img ? <img src={img} alt="" loading="lazy" /> : <span className="ad-noimg"><Ic n={section === "news" ? "news" : section === "events" ? "event" : "megaphone"} size={20} /><small>Sans image</small></span>}</span>
                  <span className="ad-item-txt"><b>{title(x) || "(sans titre)"}</b><small>{meta(x)}</small><span className="ad-badges"><Badge kind={st(x).kind}>{st(x).label}</Badge>{x.sample && <Badge kind="gray">Exemple</Badge>}{x.archived && !state && <Badge kind="gray">Archivé</Badge>}{badges(x)}</span></span>
                </button>
                <div className="ad-item-act">
                  <Btn kind="ghost" icon="edit" title="Modifier" aria-label="Modifier" onClick={() => go(`/${section}/edit/${x.slug}`)} />
                  <Btn kind="ghost" icon={x.status === "draft" ? "check" : "eye"} title={x.status === "draft" ? "Publier" : "Passer en brouillon"} aria-label={x.status === "draft" ? "Publier" : "Passer en brouillon"} onClick={() => onToggle(x)} />
                  <Btn kind="ghost" icon="copy" title="Dupliquer" aria-label="Dupliquer" onClick={() => onDuplicate(x)} />
                  <Btn kind="ghost" icon="trash" title="Supprimer" aria-label="Supprimer" onClick={() => onDelete(x)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
export const newsMeta = (n: { date: string; category: string }) => `${fmtDate(n.date)} · ${CAT_LABEL[n.category]}`;
export const eventMeta = (e: { date?: string; endDate?: string; reason: string }) => `${e.date ? fmtDate(e.date) + (e.endDate ? " → " + fmtDate(e.endDate) : "") : "Sur demande"} · ${REASON_LABEL[e.reason]}`;
export const annMeta = (a: { type: string; startDate?: string; endDate?: string }) => `${TYPE_LABEL[a.type]}${a.startDate || a.endDate ? ` · ${a.startDate ? "du " + fmtDate(a.startDate) : ""}${a.endDate ? " au " + fmtDate(a.endDate) : ""}` : ""}`;
export const newsState = (n: { status?: string; archived?: boolean }): ItemState => n.status === "draft" ? { k: "draft", label: "Brouillon", kind: "orange" } : n.archived ? { k: "archived", label: "Archivée", kind: "gray" } : { k: "published", label: "Publiée", kind: "green" };
export const eventState = (e: { status?: string; archived?: boolean; date?: string; endDate?: string }): ItemState => {
  const t = todayLocal();
  if (e.status === "draft") return { k: "draft", label: "Brouillon", kind: "orange" };
  if (e.archived || (e.date && (e.endDate || e.date) < t)) return { k: "past", label: "Terminé", kind: "gray" };
  if (!e.date) return { k: "request", label: "Sur demande", kind: "teal" };
  if (e.date <= t) return { k: "now", label: "En cours", kind: "violet" };
  return { k: "soon", label: "À venir", kind: "green" };
};
export const annState = (a: { status?: string; startDate?: string; endDate?: string }): ItemState => {
  const t = todayLocal();
  if (a.status === "draft") return { k: "draft", label: "Brouillon", kind: "orange" };
  if (a.endDate && a.endDate < t) return { k: "expired", label: "Expirée", kind: "red" };
  if (a.startDate && a.startDate > t) return { k: "scheduled", label: "Programmée", kind: "violet" };
  return { k: "active", label: "Active", kind: "green" };
};
export const isEventOver = (e: Parameters<typeof isEventArchived>[0]) => isEventArchived(e, todayLocal());
export { sortNews };

// ====================== CALENDRIER DES ÉVÉNEMENTS ======================
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function EventsCalendar({ items, go }: { items: EventItem[]; go: (r: string) => void }) {
  const t = todayLocal();
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7; // lundi en premier
  const nDays = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: nDays }, (_, i) => iso(new Date(m.getFullYear(), m.getMonth(), i + 1)))];
  while (cells.length % 7) cells.push(null);
  const dated = items.filter((e) => e.date);
  const on = (day: string) => dated.filter((e) => e.date! <= day && day <= (e.endDate || e.date!));
  const monthStart = iso(first), monthEnd = iso(new Date(m.getFullYear(), m.getMonth() + 1, 0));
  const inMonth = dated.filter((e) => e.date! <= monthEnd && (e.endDate || e.date!) >= monthStart).sort((a, b) => a.date!.localeCompare(b.date!));
  const undated = items.filter((e) => !e.date);
  const label = m.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return (
    <div className="ad-cal-wrap">
      <section className="ad-card ad-cal">
        <header className="ad-cal-h">
          <h2 style={{ textTransform: "capitalize" }}>{label}</h2>
          <div className="ad-row">
            <Btn kind="ghost" icon="chevl" aria-label="Mois précédent" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))} />
            <Btn kind="soft" onClick={() => { const d = new Date(); setM(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Aujourd'hui</Btn>
            <Btn kind="ghost" icon="chevr" aria-label="Mois suivant" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))} />
          </div>
        </header>
        <div className="ad-cal-grid" role="grid" aria-label={label}>
          {DAYS.map((d) => <div key={d} className="ad-cal-dow" role="columnheader">{d}</div>)}
          {cells.map((day, i) => {
            if (!day) return <div key={i} className="ad-cal-cell void" role="gridcell" />;
            const ev = on(day);
            return (
              <div key={day} className={`ad-cal-cell${day === t ? " today" : ""}`} role="gridcell">
                <span className="n">{Number(day.slice(8))}</span>
                {ev.slice(0, 3).map((e) => { const s = eventState(e); return <button key={e.slug} type="button" className={`ad-cal-ev ${s.kind}`} title={`${e.fr.title} — ${s.label}`} onClick={() => go(`/events/edit/${e.slug}`)}>{e.fr.title}</button>; })}
                {ev.length > 3 && <span className="ad-cal-more">+{ev.length - 3}</span>}
              </div>
            );
          })}
        </div>
      </section>
      <aside className="ad-card ad-sec ad-agenda">
        <h2><Ic n="event" size={17} />Ce mois-ci</h2>
        {inMonth.length === 0 ? <p className="ad-muted">Aucun événement daté ce mois-ci.</p> : (
          <ul>{inMonth.map((e) => { const s = eventState(e); return (
            <li key={e.slug}><button type="button" onClick={() => go(`/events/edit/${e.slug}`)}><b>{e.fr.title}</b><small>{fmtDate(e.date)}{e.endDate ? ` → ${fmtDate(e.endDate)}` : ""}{e.time ? ` · ${e.time}` : ""}</small></button><Badge kind={s.kind}>{s.label}</Badge></li>
          ); })}</ul>
        )}
        {undated.length > 0 && (<>
          <h3>Sur demande (sans date)</h3>
          <ul>{undated.map((e) => <li key={e.slug}><button type="button" onClick={() => go(`/events/edit/${e.slug}`)}><b>{e.fr.title}</b><small>{e.fr.place}</small></button><Badge kind={eventState(e).kind}>{eventState(e).label}</Badge></li>)}</ul>
        </>)}
      </aside>
    </div>
  );
}

// ====================== PARTENAIRES ======================
type PInfo = NonNullable<LiveContent["partnerInfo"]>[string];
const cleanInfo = (i?: PInfo): PInfo => { const o: PInfo = {}; if (i?.url?.trim()) o.url = i.url.trim(); if (i?.fr?.trim()) o.fr = i.fr.trim(); if (i?.en?.trim()) o.en = i.en.trim(); if (i?.hidden) o.hidden = true; if (i?.group === "logistics") o.group = "logistics"; return o; };
export function PartnersView({ c, onSave }: { c: LiveContent; onSave: (p: string[], pdf: string, logos: Record<string, string>, info: Record<string, PInfo>) => Promise<boolean> }) {
  const [list, setList] = useState<string[]>(c.partners);
  const [pdf, setPdf] = useState<string | undefined>(c.catalogPdf || undefined);
  const [logos, setLogos] = useState<Record<string, string>>(c.partnerLogos ?? {});
  const [info, setInfo] = useState<Record<string, PInfo>>(c.partnerInfo ?? {});
  const [open, setOpen] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState<{ logo: string; name: string } | null>(null);
  const cleanLogos = Object.fromEntries(list.filter((b) => logos[b]).map((b) => [b, logos[b]]));
  const cleanInfos = Object.fromEntries(list.map((b) => [b, cleanInfo(info[b])]).filter(([, i]) => Object.keys(i as PInfo).length > 0)) as Record<string, PInfo>;
  const urlBad = (b: string) => { const u = info[b]?.url?.trim(); return !!u && !/^https:\/\/[^\s]+\.[^\s]+$/i.test(u); };
  const anyBad = list.some(urlBad);
  const dirty = JSON.stringify(list) !== JSON.stringify(c.partners) || (pdf ?? "") !== c.catalogPdf || JSON.stringify(cleanLogos) !== JSON.stringify(c.partnerLogos ?? {}) || JSON.stringify(cleanInfos) !== JSON.stringify(c.partnerInfo ?? {});
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h); return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
  const toast = useToast();
  const add = () => {
    const n = name.trim();
    if (!n) { toast("info", "Saisissez d'abord le nom de la marque, puis cliquez sur Ajouter."); return; }
    if (list.some((x) => x.toLowerCase() === n.toLowerCase())) { toast("info", `« ${n} » est déjà dans la liste.`); return; }
    setList([...list, n]); setName(""); setOpen(n);
    toast("ok", `« ${n} » ajoutée. Complétez ses détails puis cliquez sur « Enregistrer et publier ».`);
  };
  const nameFromFile = (u: string) => {
    let f = u.split("/").pop() ?? "";
    try { f = decodeURIComponent(f); } catch { /* nom laissé tel quel */ }
    f = f.replace(/\.[a-z0-9]+$/i, "").replace(/[-_](?=[0-9a-f]*\d)[0-9a-f]{6}$/i, "").replace(/^[0-9]{6,}[-_ ]*/, "").replace(/[-_]+/g, " ").replace(/\b(logo|png|jpg|jpeg|webp)\b/gi, " ").replace(/\s+/g, " ").trim();
    return f ? f.charAt(0).toUpperCase() + f.slice(1) : "";
  };
  const addFresh = () => {
    if (!fresh) return;
    const n = fresh.name.trim();
    if (!n) { toast("info", "Saisissez le nom de la marque."); return; }
    if (list.some((x) => x.toLowerCase() === n.toLowerCase())) { toast("info", `« ${n} » est déjà dans la liste.`); return; }
    setList([...list, n]); setLogos((o) => ({ ...o, [n]: fresh.logo })); setFresh(null);
    toast("ok", `« ${n} » ajoutée avec son logo. Cliquez sur « Enregistrer et publier » pour la mettre en ligne.`);
  };
  const move = (i: number, d: number) => { const a = [...list]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setList(a); };
  const setI = (b: string, p: Partial<PInfo>) => setInfo((o) => ({ ...o, [b]: { ...o[b], ...p } }));
  const hiddenCount = list.filter((b) => info[b]?.hidden).length;
  const missing = PARTNER_PRESET.filter((p) => !list.some((x) => x.toLowerCase() === p.name.toLowerCase()));
  const importPreset = () => {
    setList([...list, ...missing.map((p) => p.name)]);
    setLogos((o) => ({ ...o, ...Object.fromEntries(missing.filter((p) => p.logo).map((p) => [p.name, p.logo as string])) }));
    setInfo((o) => ({ ...o, ...Object.fromEntries(missing.filter((p) => p.group).map((p) => [p.name, { ...o[p.name], group: p.group }])) }));
    toast("ok", `${missing.length} partenaires ajoutés. Vérifiez la liste puis cliquez sur « Enregistrer et publier ».`);
  };
  return (
    <div className="ad-two-col">
      <section className="ad-card ad-sec">
        <h2><Ic n="handshake" size={17} />Marques et partenaires</h2>
        <p className="ad-muted ad-sec-hint">Affichées sur À propos et l'accueil (12 premières). Uniquement vos marques distribuées, avec l'accord du partenaire pour son logo.</p>
        <form className="ad-addrow" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input className="ad-input" value={name} maxLength={60} placeholder="Nom de la marque" aria-label="Nom de la marque" onChange={(e) => setName(e.target.value)} />
          <Btn kind="teal" icon="plus" type="submit">Ajouter</Btn>
        </form>
        <p className="ad-small ad-muted ad-fromlogo">Vous ne connaissez pas le nom ? <button type="button" className="ad-linkbtn" onClick={() => setPick("__new__")}>Commencer par le logo</button></p>
        {fresh && (
          <form className="ad-fresh" onSubmit={(e) => { e.preventDefault(); addFresh(); }}>
            <img src={fresh.logo} alt="" />
            <Field label="Nom de la marque" hint="Prérempli d'après le nom du fichier : corrigez-le si besoin.">
              <input className="ad-input" autoFocus value={fresh.name} maxLength={60} onChange={(e) => setFresh({ ...fresh, name: e.target.value })} />
            </Field>
            <div className="ad-row"><Btn kind="teal" icon="plus" type="submit">Ajouter avec ce logo</Btn><Btn kind="ghost" onClick={() => setFresh(null)}>Annuler</Btn></div>
          </form>
        )}
        {list.length === 0 ? <p className="ad-muted">Aucun partenaire pour le moment.</p> : (
          <ul className="ad-sort ad-plist">{list.map((b, i) => {
            const hid = !!info[b]?.hidden; const isOpen = open === b;
            return (
            <li key={b} className={hid ? "is-hidden" : ""}>
              <div className="ad-prow">
                {logos[b] ? <img className="ad-plogo" src={logos[b]} alt="" /> : <span className="ad-plogo none"><Ic n="image" size={16} /></span>}
                <span className="ad-pname"><span className="nm">{b}</span>{info[b]?.group === "logistics" && <Badge kind="teal">Logistique</Badge>}{hid && <Badge kind="gray">Masqué</Badge>}{urlBad(b) && <Badge kind="orange">Lien invalide</Badge>}</span>
                <Switch checked={!hid} onChange={(v) => setI(b, { hidden: !v })} label="Afficher sur le site" />
                <Btn kind="ghost" icon="edit" aria-expanded={isOpen} aria-label={`Détails de ${b}`} onClick={() => setOpen(isOpen ? null : b)}>Détails</Btn>
                <Btn kind="ghost" icon="up" aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)} />
                <Btn kind="ghost" icon="down" aria-label="Descendre" disabled={i === list.length - 1} onClick={() => move(i, 1)} />
                <Btn kind="ghost" icon="trash" aria-label="Retirer" onClick={() => { setList(list.filter((x) => x !== b)); if (open === b) setOpen(null); }} />
              </div>
              {isOpen && (
                <div className="ad-pdet">
                  <div className="ad-pdet-logo">
                    <span className="ad-label">Logo</span>
                    <div className="ad-row">
                      <Btn kind="soft" icon="upload" onClick={() => setPick(b)}>{logos[b] ? "Changer le logo" : "Ajouter un logo"}</Btn>
                      {logos[b] && <Btn kind="ghost" icon="x" onClick={() => setLogos((o) => { const n = { ...o }; delete n[b]; return n; })}>Retirer</Btn>}
                    </div>
                  </div>
                  <Field label="Catégorie" hint="Les partenaires logistiques s'affichent dans un bloc séparé, sous les marques.">
                    <select className="ad-input" value={info[b]?.group === "logistics" ? "logistics" : "brand"} onChange={(e) => setI(b, { group: e.target.value === "logistics" ? "logistics" : undefined })}>
                      <option value="brand">Marque ou fabricant</option>
                      <option value="logistics">Partenaire logistique</option>
                    </select>
                  </Field>
                  <Field label="Site du partenaire" hint="Adresse complète commençant par https:// (facultatif). Le logo devient cliquable.">
                    <input className="ad-input" type="url" inputMode="url" placeholder="https://www.exemple.com" value={info[b]?.url ?? ""} onChange={(e) => setI(b, { url: e.target.value })} aria-invalid={urlBad(b)} />
                  </Field>
                  <div className="ad-two">
                    <Field label="Description (français)" hint="220 caractères maximum"><textarea className="ad-input" rows={3} maxLength={220} value={info[b]?.fr ?? ""} onChange={(e) => setI(b, { fr: e.target.value })} /></Field>
                    <Field label="Description (anglais)" hint="Facultatif"><textarea className="ad-input" rows={3} maxLength={220} value={info[b]?.en ?? ""} onChange={(e) => setI(b, { en: e.target.value })} /></Field>
                  </div>
                </div>
              )}
            </li>
          );})}</ul>
        )}
        {hiddenCount > 0 && <p className="ad-muted ad-small">{hiddenCount} marque(s) masquée(s) : conservée(s) ici, mais absente(s) du site.</p>}
      </section>
      <section className="ad-card ad-sec ad-ppv">
        <h2><Ic n="eye" size={17} />Aperçu sur le site</h2>
        {list.filter((b) => !info[b]?.hidden).length === 0 ? <p className="ad-muted">Aucune marque affichée.</p> : (
          <ul className="ad-ppv-grid">{list.filter((b) => !info[b]?.hidden).map((b) => (
            <li key={b} title={b}>{logos[b] ? <img src={logos[b]} alt={b} /> : <span>{b}</span>}</li>
          ))}</ul>
        )}
      </section>
      <section className="ad-card ad-sec">
        <h2><Ic n="file" size={17} />Catalogue PDF</h2>
        <MediaField label="Fichier du catalogue" kind="pdf" value={pdf} onChange={setPdf} hint="Un bouton « Télécharger le catalogue » apparaît sur le site dès qu'un PDF est choisi." />
      </section>
      <div className="ad-savebar"><Btn kind="primary" icon="save" disabled={!dirty || busy || anyBad} onClick={async () => { setBusy(true); await onSave(list, pdf ?? "", cleanLogos, cleanInfos); setBusy(false); }}>{anyBad ? "Corrigez les liens invalides" : dirty ? "Enregistrer et publier" : "Rien à enregistrer"}</Btn></div>
      {pick && <MediaPicker kind="image" onClose={() => setPick(null)} onPick={(u) => { if (pick === "__new__") setFresh({ logo: u, name: nameFromFile(u) }); else setLogos((o) => ({ ...o, [pick]: u })); setPick(null); }} />}
    </div>
  );
}

// ====================== IMAGES D'EN-TÊTE ======================
const HERO_INFO: Record<HeroKey, { label: string; where: string; src: string; href: string }> = {
  home: { label: "Accueil", where: "Grande image à droite du titre d'accueil", src: "/images/hero-laboratoire.webp", href: "/" },
  equipment: { label: "Équipements", where: "En-tête de la page Équipements", src: "/images/equipements/hero-equipements.webp", href: "/equipements/" },
  consumables: { label: "Consommables", where: "En-tête de la page Consommables", src: "/images/equipements/hero-consommables.webp", href: "/consommables/" },
  sectors: { label: "Secteurs", where: "En-tête de la page Secteurs", src: "/images/photos/secteurs-hero.webp", href: "/secteurs/" },
  about: { label: "À propos", where: "En-tête de la page À propos", src: "/images/photos/analyseur-hematologie.webp", href: "/a-propos/" },
};
const heroClean = (h: Partial<Record<HeroKey, HeroOverride>>) => Object.fromEntries(HERO_KEYS.filter((k) => h[k]?.image).map((k) => {
  const o = h[k]!; const alt: { fr?: string; en?: string } = {};
  if (o.alt?.fr?.trim()) alt.fr = o.alt.fr.trim();
  if (o.alt?.en?.trim()) alt.en = o.alt.en.trim();
  return [k, { image: o.image, ...(o.focus && o.focus !== "center" ? { focus: o.focus } : {}), ...(alt.fr || alt.en ? { alt } : {}) }];
})) as Partial<Record<HeroKey, HeroOverride>>;

const FOCUS_LABEL: Record<(typeof HERO_FOCUS)[number], string> = { "top left": "Haut gauche", top: "Haut", "top right": "Haut droite", left: "Gauche", center: "Centre (par défaut)", right: "Droite", "bottom left": "Bas gauche", bottom: "Bas", "bottom right": "Bas droite" };
export function HeroesView({ c, onSave }: { c: LiveContent; onSave: (h: Partial<Record<HeroKey, HeroOverride>>) => Promise<boolean> }) {
  const [h, setH] = useState<Partial<Record<HeroKey, HeroOverride>>>(c.heroes ?? {});
  const [pick, setPick] = useState<HeroKey | null>(null);
  const [busy, setBusy] = useState(false);
  const clean = heroClean(h);
  const dirty = JSON.stringify(clean) !== JSON.stringify(heroClean(c.heroes ?? {}));
  useEffect(() => {
    if (!dirty) return;
    const f = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f);
  }, [dirty]);
  const set = (k: HeroKey, o: HeroOverride | undefined) => setH((x) => { const n = { ...x }; if (o) n[k] = o; else delete n[k]; return n; });
  return (
    <div className="ad-hero-grid">
      {HERO_KEYS.map((k) => {
        const i = HERO_INFO[k]; const o = h[k];
        return (
          <section key={k} className="ad-card ad-sec ad-hero-card">
            <h2><Ic n="image" size={17} />{i.label}{o?.image && <Badge kind="teal">Image personnalisée</Badge>}</h2>
            <p className="ad-muted ad-sec-hint">{i.where}.</p>
            <div className="ad-hero-prev"><img src={o?.image || i.src} alt="" style={o?.image && o.focus ? { objectPosition: o.focus } : undefined} /></div>
            <div className="ad-row">
              <Btn kind="soft" icon="upload" onClick={() => setPick(k)}>{o?.image ? "Changer l'image" : "Remplacer l'image"}</Btn>
              {o?.image && <Btn kind="ghost" icon="restore" onClick={() => set(k, undefined)}>Rétablir l'image d'origine</Btn>}
              <a className="ad-btn ghost" href={i.href} target="_blank" rel="noopener noreferrer"><Ic n="eye" size={15} />Voir la page</a>
            </div>
            {o?.image && (
              <Field label="Zone à conserver au recadrage" hint="Sur mobile et grands écrans la photo est recadrée : choisissez la partie importante.">
                <select className="ad-input" value={o.focus ?? "center"} onChange={(e) => set(k, { ...o, focus: e.target.value as HeroOverride["focus"] })}>
                  {HERO_FOCUS.map((f) => <option key={f} value={f}>{FOCUS_LABEL[f]}</option>)}
                </select>
              </Field>
            )}
            {o?.image && (
              <div className="ad-two">
                <Field label="Description (français)" hint="Lue par les lecteurs d'écran. Décrivez ce que montre la photo."><input className="ad-input" maxLength={200} value={o.alt?.fr ?? ""} onChange={(e) => set(k, { ...o, alt: { ...o.alt, fr: e.target.value } })} /></Field>
                <Field label="Description (anglais)" hint="Facultatif"><input className="ad-input" maxLength={200} value={o.alt?.en ?? ""} onChange={(e) => set(k, { ...o, alt: { ...o.alt, en: e.target.value } })} /></Field>
              </div>
            )}
          </section>
        );
      })}
      <p className="ad-muted ad-small ad-hero-tip">Photo horizontale, 1200 × 800 px minimum, moins de 300 Ko, dont vous détenez les droits. Gardez le sujet au centre.</p>
      <div className="ad-savebar"><Btn kind="primary" icon="save" disabled={!dirty || busy} onClick={async () => { setBusy(true); await onSave(clean); setBusy(false); }}>{dirty ? "Enregistrer et publier" : "Rien à enregistrer"}</Btn></div>
      {pick && <MediaPicker kind="image" onClose={() => setPick(null)} onPick={(u) => { set(pick, { ...h[pick], image: u }); setPick(null); }} />}
    </div>
  );
}

// ====================== SAUVEGARDES ======================
export function BackupsView({ onRestored }: { onRestored: () => void }) {
  const [list, setList] = useState<Backup[] | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(""); const [shown, setShown] = useState(10);
  const toast = useToast(); const confirm = useConfirm();
  const load = useCallback(async () => { try { const r = await api<{ backups: Backup[] }>("backups"); setList(r.ok ? r.backups : []); setErr(r.ok ? "" : r.error || "Chargement impossible."); } catch (e) { setList([]); setErr((e as Error).message || "Chargement impossible."); } }, []);
  useEffect(() => { load(); }, [load]);
  const create = async () => {
    setBusy(true); const r = await api("backup_now", {}); setBusy(false);
    if (r.ok) { toast("ok", "Sauvegarde créée."); load(); } else toast("err", r.error || "Sauvegarde impossible.");
  };
  const restore = async (b: Backup) => {
    if (!(await confirm({ title: `Restaurer la version ${b.rev} ?`, text: "Le contenu publié sera remplacé par cette version. Le contenu actuel est sauvegardé juste avant, vous pourrez donc revenir en arrière.", ok: "Restaurer" }))) return;
    const r = await api("restore", { id: b.id }); if (r.ok) { toast("ok", `Version ${b.rev} restaurée.`); onRestored(); load(); } else toast("err", r.error || "Restauration impossible.");
  };
  const del = async (b: Backup) => {
    if (!(await confirm({ title: "Supprimer cette sauvegarde ?", text: "Cette action est définitive.", ok: "Supprimer", danger: true }))) return;
    const r = await api("delete_backup", { id: b.id }); if (r.ok) { toast("ok", "Sauvegarde supprimée."); load(); } else toast("err", r.error || "Suppression impossible.");
  };
  const sum = (b: Backup) => b.counts ? [`${b.counts.news} actualité${b.counts.news > 1 ? "s" : ""}`, `${b.counts.events} événement${b.counts.events > 1 ? "s" : ""}`, `${b.counts.announcements} annonce${b.counts.announcements > 1 ? "s" : ""}`, `${b.counts.partners} partenaire${b.counts.partners > 1 ? "s" : ""}`].join(" · ") : "Contenu illisible";
  const dayKey = (t: string) => new Date(t).toDateString();
  const dayLabel = (t: string) => {
    const d = new Date(t), now = new Date(); const y = new Date(); y.setDate(now.getDate() - 1);
    if (d.toDateString() === now.toDateString()) return "Aujourd'hui";
    if (d.toDateString() === y.toDateString()) return "Hier";
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  };
  const hour = (t: string) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const manual = (list ?? []).filter((b) => b.manual);
  const auto = (list ?? []).filter((b) => !b.manual);
  const autoShown = auto.slice(0, shown);
  const groups: { k: string; label: string; items: Backup[] }[] = [];
  for (const b of autoShown) { const k = dayKey(b.time); const g = groups[groups.length - 1]; if (g && g.k === k) g.items.push(b); else groups.push({ k, label: dayLabel(b.time), items: [b] }); }
  const Row = (b: Backup) => (
    <li key={b.id} title={sum(b)}>
      <span className="ad-bk-i"><b>Version {b.rev}</b><span className="ad-muted">{hour(b.time)} · {bytes(b.size)}</span><small className="ad-muted">{sum(b)}</small></span>
      <span className="ad-bk-b">{b.manual && <Badge kind="teal">Manuelle</Badge>}{b.valid === false && <Badge kind="red">Illisible</Badge>}</span>
      <span className="ad-row"><Btn kind="soft" icon="restore" disabled={b.valid === false} onClick={() => restore(b)}>Restaurer</Btn><Btn kind="ghost" icon="trash" title="Supprimer cette sauvegarde" aria-label="Supprimer cette sauvegarde" onClick={() => del(b)} /></span>
    </li>
  );
  return (
    <section className="ad-card ad-sec">
      <div className="ad-row between bk-head">
        <div><h2><Ic n="restore" size={17} />Historique des sauvegardes</h2>
          <p className="ad-muted ad-sec-hint">Une sauvegarde est créée à chaque publication.</p></div>
        <Btn kind="primary" icon="save" disabled={busy} onClick={create}>{busy ? "Création…" : "Créer une sauvegarde"}</Btn>
      </div>
      {err && <div className="ad-alert err" role="alert"><Ic n="warn" />{err}</div>}
      {list === null ? <Skeleton rows={4} h={44} /> : list.length === 0 ? (
        <div className="ad-empty"><Ic n="restore" size={34} /><p>Aucune sauvegarde pour le moment : les automatiques apparaissent dès la deuxième publication.</p></div>
      ) : (<>
        {manual.length > 0 && (<><h3 className="ad-bk-day"><Ic n="star" size={13} />Sauvegardes manuelles</h3><ul className="ad-bk">{manual.map((b) => Row({ ...b }))}</ul></>)}
        {groups.map((g) => (<div key={g.k}><h3 className="ad-bk-day" style={{ textTransform: "capitalize" }}>{g.label}</h3><ul className="ad-bk">{g.items.map((b) => Row(b))}</ul></div>))}
        {auto.length > shown && <div className="ad-bk-more"><Btn kind="soft" onClick={() => setShown(shown + 10)}>Afficher les {Math.min(10, auto.length - shown)} suivantes ({auto.length - shown} restantes)</Btn></div>}
      </>)}
    </section>
  );
}

// ====================== COMPTE ======================
type AccountInfo = { passwordChanged: string | null; created: string | null; sessionMinutes: number; https: boolean; loginAt: string | null };
export function AccountView({ onLogout }: { onLogout: () => void }) {
  const [info, setInfo] = useState<AccountInfo | null>(null);
  useEffect(() => { api<AccountInfo>("account").then((r) => { if (r.ok) setInfo(r as unknown as AccountInfo); }).catch(() => {}); }, []);
  const [cur, setCur] = useState(""); const [n1, setN1] = useState(""); const [n2, setN2] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const toast = useToast();
  const score = n1 ? strength(n1) : 0;
  const mismatch = n2.length > 0 && n1 !== n2;
  const matches = n2.length > 0 && n1 === n2;
  return (
    <div className="ad-acc">
      <form className="ad-card ad-acc-main" onSubmit={async (e) => {
        e.preventDefault(); setErr("");
        if (n1.length < 10) return setErr("Le nouveau mot de passe doit contenir au moins 10 caractères.");
        if (n1 !== n2) return setErr("Les deux mots de passe ne correspondent pas.");
        setBusy(true); const r = await api("password", { current: cur, new: n1 }); setBusy(false);
        if (r.ok) { toast("ok", "Mot de passe modifié."); setCur(""); setN1(""); setN2(""); } else setErr(r.error || "Modification impossible.");
      }}>
        <header className="ad-acc-head">
          <span className="ad-acc-ic"><Ic n="lock" size={20} /></span>
          <div><h2>Changer le mot de passe</h2><p>Choisissez un mot de passe que vous n'utilisez nulle part ailleurs.</p></div>
        </header>
        <div className="ad-acc-fields">
          <Field label="Mot de passe actuel"><PasswordInput value={cur} onChange={setCur} autoComplete="current-password" /></Field>
          <div className="ad-acc-sep" />
          <Field label="Nouveau mot de passe"><PasswordInput value={n1} onChange={setN1} autoComplete="new-password" placeholder="10 caractères minimum" /></Field>
          <div className="ad-meter" aria-live="polite"><div className="bars">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= score ? `on s${score}` : ""} />)}</div><span>{n1 ? STRENGTH[score] : "Une phrase facile à retenir fonctionne très bien."}</span></div>
          <Field label="Confirmer le nouveau mot de passe"><PasswordInput value={n2} onChange={setN2} autoComplete="new-password" /></Field>
          {mismatch && <p className="ad-acc-note bad"><Ic n="warn" size={14} />Les deux saisies diffèrent.</p>}
          {matches && <p className="ad-acc-note good"><Ic n="check" size={14} />Les deux saisies correspondent.</p>}
          {err && <div className="ad-alert err" role="alert"><Ic n="warn" />{err}</div>}
          <div className="ad-acc-act"><Btn kind="primary" icon="check" disabled={busy || !cur || !n1 || !n2} type="submit">{busy ? "Enregistrement…" : "Enregistrer le mot de passe"}</Btn></div>
        </div>
      </form>
      <aside className="ad-acc-side">
        <section className="ad-card ad-acc-card">
          <header className="ad-acc-head sm"><span className="ad-acc-ic"><Ic n="user" size={18} /></span><h3>Profil</h3></header>
          <dl className="ad-dl">
            <dt>Compte créé le</dt><dd>{info?.created ? fmtDateTime(info.created) : "—"}</dd>
            <dt>Mot de passe modifié</dt><dd>{info?.passwordChanged ? fmtDateTime(info.passwordChanged) : "Jamais depuis la création"}</dd>
          </dl>
        </section>
        <section className="ad-card ad-acc-card">
          <header className="ad-acc-head sm"><span className="ad-acc-ic"><Ic n="lock" size={18} /></span><h3>Sécurité</h3></header>
          <dl className="ad-dl">
            <dt>Connexion actuelle</dt><dd>{info?.loginAt ? fmtDateTime(info.loginAt) : info ? "Session en cours" : "—"}</dd>
            <dt>Connexion chiffrée (HTTPS)</dt><dd>{info ? (info.https ? <Badge kind="green">Oui</Badge> : <Badge kind="orange">Non — à activer en ligne</Badge>) : "—"}</dd>
            <dt>Déconnexion automatique</dt><dd>{info ? `${info.sessionMinutes >= 60 ? info.sessionMinutes / 60 + " h" : info.sessionMinutes + " min"} d'inactivité` : "—"}</dd>
          </dl>
        </section>
      </aside>
    </div>
  );
}
