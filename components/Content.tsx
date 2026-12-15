"use client";
import { lu } from "@/lib/lucide";
// Actualités et événements : listes, archives, pages de détail.
// Rendu au build avec le contenu de départ, puis remplacé par le contenu publié dans l'espace d'administration.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Icon from "./Icon";
import Reveal from "./Reveal";
import { CtaBand } from "./CtaBand";
import { useContentData } from "./LiveProvider";
import {
  eventHref, eventsSplit, groupByYear, isEventArchived, isPastEvent, newsHref, newsSplit, published,
  type EventItem, type LiveContent, type Media, type NewsItem,
} from "@/lib/content-model";
import { SITE } from "@/lib/site";
import { localePath, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";

type L = { l: Locale };
type D = L & { seed: LiveContent; today: string };

const dateFmt = (l: Locale, iso: string) => new Date(iso + "T12:00:00").toLocaleDateString(l === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
const eventWhen = (l: Locale, e: EventItem) =>
  e.date ? dateFmt(l, e.date) + (e.endDate && e.endDate !== e.date ? " – " + dateFmt(l, e.endDate) : "") + (e.time ? " · " + e.time : "") : getDict(l).events.onRequest;
const NEWS_ICON = "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5";
const EVENT_ICON = "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 3v4M8 3v4M3 11h18";
const absolute = (p?: string) => (p ? (p.startsWith("http") ? p : SITE.url + p) : undefined);
const Ld = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
const seedSlugs = (seed: LiveContent) => ({ news: seed.news.map((n) => n.slug), events: seed.events.map((e) => e.slug) });

// ---------- Médias ----------
/** Lecteur complet (page de détail) : vidéo MP4, YouTube ou image. */
function MediaPlayer({ m, l, title }: { m: Media; l: Locale; title: string }) {
  const alt = m.alt?.[l] ?? title;
  const cap = (node: React.ReactNode) => m.alt?.[l] ? <figure className="media-fig">{node}<figcaption>{m.alt[l]}</figcaption></figure> : node;
  if (m.video?.youtube) {
    return cap(<div className="media"><iframe src={`https://www.youtube-nocookie.com/embed/${m.video.youtube}`} title={title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen /></div>);
  }
  if (m.video?.src) {
    return cap(<div className="media"><video controls preload="metadata" playsInline poster={m.video.poster} aria-label={alt}><source src={m.video.src} type="video/mp4" /></video></div>);
  }
  if (m.image) return <div className="media"><img src={m.image} alt={alt} width={960} height={540} /></div>;
  return null;
}

/** Vignette (listes) : image ou affiche de la vidéo, avec pictogramme de lecture ; lien vers la page de détail. */
/** Image par défaut des vignettes sans photo (illustration provisoire, remplaçable par une vraie photo dans l'administration). */
const DEFAULT_MEDIA = "/images/photos/centrifugeuse-incubateur.webp";
function CardMedia({ m, href, label, icon }: { m: Media; href: string; label: string; icon: string }) {
  const src = m.video?.poster ?? m.image ?? DEFAULT_MEDIA;
  return (
    <Link className="media" href={href} tabIndex={-1} aria-hidden="true">
      <img src={src} alt="" loading="lazy" decoding="async" width={640} height={360} />
      {m.video && <span className="play"><span className="sr-only">{label}</span></span>}
    </Link>
  );
}

function Thumb({ m }: { m: Media }) {
  const src = m.video?.poster ?? m.image;
  return src ? <span className="thumb" aria-hidden="true" style={{ backgroundImage: `url(${src})` }}>{m.video && <i />}</span> : null;
}

// ---------- Actualités ----------
function NewsCard({ l, n, href, featured = false }: L & { n: NewsItem; href: string; featured?: boolean }) {
  const t = getDict(l).news;
  const c = n[l];
  return (
    <article className={`news-card${featured ? " featured" : ""}`}>
      <CardMedia m={n} href={href} label={t.mediaVideo} icon={NEWS_ICON} />
      <div className="cbody">
        <p className="news-meta">
          {featured && <span className="badge hot">{t.featured}</span>}
          <span className="badge">{t.categories[n.category]}</span>
          <time dateTime={n.date}>{dateFmt(l, n.date)}</time>
        </p>
        {featured ? <h2><Link href={href}>{c.title}</Link></h2> : <h3><Link href={href}>{c.title}</Link></h3>}
        <p className="sum">{c.summary}</p>
        <Link className="more" href={href}>{t.readMore} <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}

export function NewsIndex({ l, seed, today }: D) {
  const t = getDict(l).news;
  const { c, ready } = useContentData(seed, today);
  const known = seedSlugs(seed).news;
  const { current, archive } = newsSplit(published(c.news));
  const [first, ...rest] = current;
  const years = groupByYear(archive, (n) => n.date);
  return (
    <div className="live" data-ready={ready}>
      <section className="sec">
        <div className="w">
          {!first ? (
            <div className="empty">
              <h2>{t.emptyTitle}</h2>
              <p>{t.emptyText}</p>
              <Link className="btn" href={localePath(l, "contact")}>{t.cta}</Link>
            </div>
          ) : (
            <>
              <Reveal><NewsCard l={l} n={first} href={newsHref(l, first.slug, known)} featured /></Reveal>
              {rest.length > 0 && (
                <>
                  <h2 className="sec-title" style={{ marginTop: 44 }}>{t.recent}</h2>
                  <div className="news-grid">{rest.map((n, i) => <Reveal key={n.slug} delay={(i % 3) * 70}><NewsCard l={l} n={n} href={newsHref(l, n.slug, known)} /></Reveal>)}</div>
                </>
              )}
            </>
          )}
        </div>
      </section>
      {years.length > 0 && (
        <section className="sec tight archive" id="archives">
          <div className="w">
            <h2 className="sec-title">{t.archives}</h2>
            <p className="lead">{t.archivesText}</p>
            {years.map(([y, items], i) => (
              <details key={y} open={i === 0}>
                <summary>{y} <span>({items.length})</span></summary>
                <ul className="arch">
                  {items.map((n) => (
                    <li key={n.slug}>
                      <time dateTime={n.date}>{dateFmt(l, n.date)}</time>
                      <Link href={newsHref(l, n.slug, known)}>{n[l].title}</Link>
                      <span className="badge">{t.categories[n.category]}</span>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function NotFound({ l, back, text }: L & { back: "news" | "events"; text: string }) {
  const t = getDict(l);
  return (
    <section className="sec"><div className="w narrow"><div className="empty">
      <h1 style={{ fontSize: 26 }}>{text}</h1>
      <Link className="btn" href={localePath(l, back)}>{back === "news" ? t.news.back : t.events.back}</Link>
    </div></div></section>
  );
}

export function NewsArticle({ l, slug, seed, today }: D & { slug: string }) {
  const t = getDict(l).news;
  const { c, ready } = useContentData(seed, today);
  const known = seedSlugs(seed).news;
  const n = published(c.news).find((x) => x.slug === slug);
  if (!n) return ready ? <NotFound l={l} back="news" text={t.notFound} /> : <section className="sec"><div className="w narrow" style={{ minHeight: 300 }} /></section>;
  const cc = n[l];
  const { current } = newsSplit(published(c.news));
  const archived = !current.includes(n);
  const more = current.filter((x) => x.slug !== slug).slice(0, 3);
  return (
    <div className="live" data-ready={ready}>
      <Ld data={{ "@context": "https://schema.org", "@type": "NewsArticle", headline: cc.title, description: cc.summary, datePublished: n.date, inLanguage: l, image: absolute(n.video?.poster ?? n.image), publisher: { "@type": "Organization", name: SITE.name } }} />
      <article className="sec article">
        <div className="w narrow">
          <nav className="crumbs" aria-label="breadcrumb"><Link href={localePath(l, "news")}>← {t.back}</Link></nav>
          <p className="news-meta"><span className="badge">{t.categories[n.category]}</span><time dateTime={n.date}>{t.publishedOn} {dateFmt(l, n.date)}</time></p>
          <h1>{cc.title}</h1>
          <p className="lead">{cc.summary}</p>
          {archived && <p className="note" role="note">{t.archived}</p>}
          <MediaPlayer m={n} l={l} title={cc.title} />
          <div className="prose">
            {cc.body?.map((p, i) => <p key={i}>{p}</p>)}
            {cc.points && cc.points.length > 0 && <ul className="ticks">{cc.points.map((p) => <li key={p}>{p}</li>)}</ul>}
          </div>
          <div className="ask">
            <div><h2>{t.askTitle}</h2><p>{t.askText}</p></div>
            <Link className="btn" href={localePath(l, "contact")}>{t.cta}</Link>
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section className="sec tight">
          <div className="w">
            <h2 className="sec-title">{t.others}</h2>
            <div className="news-grid">{more.map((x) => <NewsCard key={x.slug} l={l} n={x} href={newsHref(l, x.slug, known)} />)}</div>
          </div>
        </section>
      )}
      <CtaBand l={l} />
    </div>
  );
}

// ---------- Événements ----------
/** Vrai détail à lire : une vidéo, ou une description nettement plus longue que le résumé. */
function hasDetail(e: EventItem, l: Locale) {
  const c = e[l];
  const body = (c.body ?? []).join(" ").trim();
  return !!e.video || (body.length > 0 && body.length > c.summary.trim().length * 2.5);
}

function EventCard({ l, e, href, today }: L & { e: EventItem; href: string; today: string }) {
  const t = getDict(l).events;
  const c = e[l];
  return (
    <article className={`event${isPastEvent(e, today) ? " past" : ""}`}>
      <CardMedia m={e} href={href} label={getDict(l).news.mediaVideo} icon={EVENT_ICON} />
      <div className="cbody">
        <p className="news-meta"><span className={`badge${e.date ? "" : " alt"}`}>{eventWhen(l, e)}</span></p>
        <h3><Link href={href}>{c.title}</Link></h3>
        <p className="sum">{c.summary}</p>
        <p className="event-place"><Icon d={lu("map-pin")} size={16} /><span><b>{t.place} :</b> {c.place}</span></p>
        <p className="actions">
          {hasDetail(e, l) && <Link className="more" href={href}>{t.details} <span aria-hidden="true">→</span></Link>}
          {!isEventArchived(e, today) && <Link className="more alt" href={localePath(l, "appointment", `?motif=${e.reason}`)}>{t.book}</Link>}
        </p>
      </div>
    </article>
  );
}


// ----- Liste « frise » des événements (regroupés par mois) -----
const fold = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const monthKey = (iso: string) => iso.slice(0, 7);
const monthTitle = (l: Locale, key: string) => {
  const m = new Date(key + "-15T12:00:00").toLocaleDateString(l === "fr" ? "fr-FR" : "en-GB", { month: "long", year: "numeric" });
  return m.charAt(0).toUpperCase() + m.slice(1);
};
function dateBlock(l: Locale, e: EventItem) {
  const loc = l === "fr" ? "fr-FR" : "en-GB";
  const a = new Date(e.date! + "T12:00:00");
  const b = e.endDate && e.endDate !== e.date ? new Date(e.endDate + "T12:00:00") : null;
  const mon = (d: Date) => d.toLocaleDateString(loc, { month: "short" }).replace(".", "");
  if (!b) return { days: String(a.getDate()), mon: mon(a) };
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return { days: `${a.getDate()}–${b.getDate()}`, mon: mon(a) };
  return { days: `${a.getDate()} ${mon(a)}`, mon: `→ ${b.getDate()} ${mon(b)}` };
}
const PIN = "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z";
function EventRow({ l, e, href, today }: L & { e: EventItem; href: string; today: string }) {
  const t = getDict(l).events;
  const c = e[l];
  const d = e.date ? dateBlock(l, e) : null;
  const src = e.video?.poster ?? e.image;
  return (
    <li className="tl-item">
      <div className={`tl-date${d ? "" : " rdv"}`}>
        {d ? <><b className={d.days.length > 5 ? "long" : undefined}>{d.days}</b><span>{d.mon}</span></> : <Icon d={EVENT_ICON} size={22} />}
      </div>
      <article className="tl-card">
        {src && <Link className="tl-img" href={href} tabIndex={-1} aria-hidden="true"><img src={src} alt="" loading="lazy" decoding="async" width={320} height={200} /></Link>}
        <div className="tl-body">
          <p className="tl-when">{e.date ? <><span className="sr-only">{eventWhen(l, e)}</span>{e.time && <span className="badge" aria-hidden="true">{e.time}</span>}</> : <span className="sr-only">{eventWhen(l, e)}</span>}</p>
          <h3><Link href={href}>{c.title}</Link></h3>
          <p className="sum">{c.summary}</p>
          <p className="tl-place"><Icon d={PIN} size={16} /><span className="sr-only">{t.place} : </span>{c.place}</p>
          <p className="actions">
            {hasDetail(e, l) && <Link className="more" href={href}>{t.details} <span aria-hidden="true">→</span></Link>}
            {!isEventArchived(e, today) && <Link className="more alt" href={localePath(l, "appointment", `?motif=${e.reason}`)}>{t.book}</Link>}
          </p>
        </div>
      </article>
    </li>
  );
}
function Timeline({ l, items, today, known, byMonth }: L & { items: EventItem[]; today: string; known: string[]; byMonth: boolean }) {
  if (!byMonth) return <ol className="tl plain">{items.map((e) => <EventRow key={e.slug} l={l} e={e} today={today} href={eventHref(l, e.slug, known)} />)}</ol>;
  const groups = new Map<string, EventItem[]>();
  for (const e of items) groups.set(monthKey(e.date!), [...(groups.get(monthKey(e.date!)) ?? []), e]);
  return (
    <>
      {[...groups.entries()].map(([k, list]) => (
        <div className="tl-month" key={k}>
          <h3 className="tl-mh">{monthTitle(l, k)}</h3>
          <ol className="tl">{list.map((e) => <EventRow key={e.slug} l={l} e={e} today={today} href={eventHref(l, e.slug, known)} />)}</ol>
        </div>
      ))}
    </>
  );
}

export function EventsIndex({ l, seed, today: t0 }: D) {
  const t = getDict(l).events;
  const { c, ready, today } = useContentData(seed, t0);
  const known = seedSlugs(seed).events;
  const [q, setQ] = useState("");
  const split = eventsSplit(published(c.events), today);
  const { archive } = split;
  const total = split.upcoming.length + split.onRequest.length;
  const needle = fold(q.trim());
  const match = (e: EventItem) => !needle || fold([e[l].title, e[l].summary, e[l].place].join(" ")).includes(needle);
  const upcoming = split.upcoming.filter(match);
  const onRequest = split.onRequest.filter(match);
  const years = groupByYear(archive, (e) => e.date ?? "0000");
  const showEmpty = total === 0;
  const noMatch = total > 0 && upcoming.length + onRequest.length === 0;
  return (
    <div className="live" data-ready={ready}>
      <section className="sec">
        <div className="w">
          {total >= 5 && (
            <div className="tl-search">
              <label className="sr-only" htmlFor="ev-q">{t.search}</label>
              <Icon d={lu("search")} size={18} />
              <input id="ev-q" type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={t.search} />
            </div>
          )}
          {noMatch && <p className="tl-nomatch" role="status">{t.noMatch}</p>}
          {upcoming.length > 0 && (
            <>
              <h2 className="sec-title">{t.upcoming}</h2>
              <Timeline l={l} items={upcoming} today={today} known={known} byMonth />
            </>
          )}
          {onRequest.length > 0 && (
            <>
              <h2 className="sec-title" style={{ marginTop: upcoming.length ? 48 : 0 }}>{t.onRequestTitle}</h2>
              <p className="lead" style={{ marginBottom: 22 }}>{t.onRequestText}</p>
              <Timeline l={l} items={onRequest} today={today} known={known} byMonth={false} />
            </>
          )}
          {showEmpty && (
            <div className="empty">
              <h2>{t.emptyTitle}</h2>
              <p>{t.emptyText}</p>
              <Link className="btn" href={localePath(l, "appointment")}>{t.book}</Link>
            </div>
          )}
        </div>
      </section>
      {years.length > 0 && (
        <section className="sec tight archive" id="archives">
          <div className="w">
            <h2 className="sec-title">{t.archives}</h2>
            <p className="lead">{t.archivesText}</p>
            {years.map(([y, items], i) => (
              <details key={y} open={i === 0}>
                <summary>{y === "0000" ? t.past : y} <span>({items.length})</span></summary>
                <ul className="arch">
                  {items.map((e) => (
                    <li key={e.slug}>
                      <Link className="arch-row" href={eventHref(l, e.slug, known)}>
                        <time>{eventWhen(l, e)}</time>
                        <span className="arch-t">{e[l].title}</span>
                        <span className="arch-pl"><Icon d={PIN} size={15} />{e[l].place}</span>
                        <span className="arch-go" aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Bouton « Ajouter à mon agenda » : fichier .ics généré dans le navigateur (événement sur la journée ou la période). */
function AddToCalendar({ l, e }: L & { e: EventItem }) {
  const t = getDict(l).events;
  const make = () => {
    const ymd = (iso: string) => iso.replace(/-/g, "");
    const next = (iso: string) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
    const esc = (x: string) => x.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
    const c = e[l];
    const lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${SITE.name}//${l}//`, "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      `UID:${e.slug}-${e.date}@${SITE.url.replace(/^https?:\/\//, "")}`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${ymd(e.date!)}`, `DTEND;VALUE=DATE:${ymd(next(e.endDate || e.date!))}`,
      `SUMMARY:${esc(c.title)}`, `LOCATION:${esc(c.place)}`, `DESCRIPTION:${esc(c.summary)}`, "END:VEVENT", "END:VCALENDAR",
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${e.slug}.ics`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <p className="add-cal"><button type="button" className="btn sm ghost" onClick={make}><Icon d={EVENT_ICON} size={16} /> {t.addCal}</button></p>;
}

export function EventArticle({ l, slug, seed, today: t0 }: D & { slug: string }) {
  const t = getDict(l).events;
  const { c, ready, today } = useContentData(seed, t0);
  const known = seedSlugs(seed).events;
  const e = published(c.events).find((x) => x.slug === slug);
  if (!e) return ready ? <NotFound l={l} back="events" text={t.notFound} /> : <section className="sec"><div className="w narrow" style={{ minHeight: 300 }} /></section>;
  const cc = e[l];
  const past = isPastEvent(e, today);
  const archived = isEventArchived(e, today);
  const dd = e.date ? dateBlock(l, e) : null;
  const { upcoming, onRequest } = eventsSplit(published(c.events), today);
  const more = [...upcoming, ...onRequest].filter((x) => x.slug !== slug).slice(0, 3);
  return (
    <div className="live" data-ready={ready}>
      {e.date && (
        <Ld data={{ "@context": "https://schema.org", "@type": "Event", name: cc.title, description: cc.summary, startDate: e.date, endDate: e.endDate, inLanguage: l, image: absolute(e.video?.poster ?? e.image), eventStatus: "https://schema.org/EventScheduled", location: { "@type": "Place", name: cc.place }, organizer: { "@type": "Organization", name: SITE.name, url: SITE.url } }} />
      )}
      <article className="sec article evd">
        <div className="w">
          <nav className="crumbs" aria-label="breadcrumb"><Link href={localePath(l, "events")}>← {t.back}</Link></nav>
          <header className="evd-head">
            <p className="news-meta">{past && <span className="badge alt">{t.ended}</span>}{!e.date && <span className="badge alt">{t.onRequest}</span>}</p>
            <h1>{cc.title}</h1>
            <p className="lead">{cc.summary}</p>
          </header>
          <div className="evd-grid">
            <div className="evd-main">
              <MediaPlayer m={e} l={l} title={cc.title} />
              {hasDetail(e, l) && cc.body && cc.body.length > 0 && <div className="prose">{cc.body.map((p, i) => <p key={i}>{p}</p>)}</div>}
            </div>
            <aside className="evd-side" aria-label={t.when}>
              <ul className="evd-facts">
                <li><span className="ic"><Icon d={EVENT_ICON} size={18} /></span><span><small>{t.when}</small><b>{e.date ? eventWhen(l, { ...e, time: undefined }) : t.onRequest}</b></span></li>
                {e.date && e.time && <li><span className="ic"><Icon d={lu("clock")} size={18} /></span><span><small>{l === "fr" ? "Horaire" : "Time"}</small><b>{e.time}</b></span></li>}
                <li><span className="ic"><Icon d={PIN} size={18} /></span><span><small>{t.where}</small><b>{cc.place}</b></span></li>
              </ul>
              {archived && (
                <div className="evd-act">
                  <p className="evd-ended" role="note">{past ? t.over : t.archivedNote}</p>
                  <Link className="btn" href={localePath(l, "appointment", `?motif=${e.reason}`)}>{t.book}</Link>
                </div>
              )}
              {!archived && (
                <div className="evd-act">
                  <Link className="btn" href={localePath(l, "appointment", `?motif=${e.reason}`)}>{t.book}</Link>
                  {e.date && <AddToCalendar l={l} e={e} />}
                  <p className="evd-note">{t.bookNote}</p>
                </div>
              )}
            </aside>
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <section className="sec tight">
          <div className="w">
            <h2 className="sec-title">{t.others}</h2>
            <div className="events-grid">{more.map((x) => <EventCard key={x.slug} l={l} e={x} today={today} href={eventHref(l, x.slug, known)} />)}</div>
          </div>
        </section>
      )}
      <CtaBand l={l} />
    </div>
  );
}

// Pages « ouvertes par adresse » (…/article/?s=mon-article) pour les éléments créés après le build.
function Query({ param, children }: { param: string; children: (slug: string) => React.ReactNode }) {
  const slug = useSearchParams().get(param) ?? "";
  return <>{children(slug)}</>;
}
export const NewsArticleByQuery = (p: D) => <Suspense fallback={null}><Query param="s">{(slug) => <NewsArticle {...p} slug={slug} />}</Query></Suspense>;
export const EventArticleByQuery = (p: D) => <Suspense fallback={null}><Query param="s">{(slug) => <EventArticle {...p} slug={slug} />}</Query></Suspense>;

// ---------- Accueil ----------
export function HomeUpdates({ l, seed, today: t0 }: D) {
  const d = getDict(l);
  const { c, ready, today } = useContentData(seed, t0);
  const known = seedSlugs(seed);
  const news = newsSplit(published(c.news)).current.slice(0, 3);
  const { upcoming, onRequest } = eventsSplit(published(c.events), today);
  const events = [...upcoming, ...onRequest].slice(0, 3);
  if (!news.length && !events.length) return null;
  return (
    <section className="sec tight live" data-ready={ready} id="actualites">
      <div className="w updates">
        {news.length > 0 && (
          <Reveal>
            <h2 className="sec-title">{d.news.homeTitle}</h2>
            <ul className="mini">
              {news.map((n) => (
                <li key={n.slug}>
                  <Link href={newsHref(l, n.slug, known.news)}>
                    <Thumb m={n} />
                    <span><time dateTime={n.date}>{dateFmt(l, n.date)}</time><b>{n[l].title}</b><small>{d.news.categories[n.category]}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="cta"><Link className="btn sm ghost" href={localePath(l, "news")}>{d.news.all}</Link></div>
          </Reveal>
        )}
        {events.length > 0 && (
          <Reveal delay={90}>
            <h2 className="sec-title">{d.events.homeTitle}</h2>
            <ul className="mini">
              {events.map((e) => (
                <li key={e.slug}>
                  <Link href={eventHref(l, e.slug, known.events)}>
                    <Thumb m={e} />
                    <span><time>{eventWhen(l, e)}</time><b>{e[l].title}</b><small>{e[l].place}</small></span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="cta">
              <Link className="btn sm" href={localePath(l, "appointment")}>{d.header.appointment}</Link>
              <Link className="btn sm ghost" href={localePath(l, "events")}>{d.events.all}</Link>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
