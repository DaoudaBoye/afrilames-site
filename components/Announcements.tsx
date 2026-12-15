"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLive } from "./LiveProvider";
import { announcementViews, type AnnouncementItem, type AnnouncementView } from "@/lib/content-model";
import type { Locale } from "@/lib/i18n";

type Labels = {
  title: string; close: string; more: string; prev: string; next: string; pause: string; play: string; goTo: string; slide: string; closePopup: string;
};
const CLOSED = "afrilames-ann-closed"; // bandeau texte fermé
const SEEN = "afrilames-ann-seen"; // fenêtres déjà vues

// Date du jour chez le visiteur (AAAA-MM-JJ, fuseau local).
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const isActive = (a: AnnouncementView, today: string) => (!a.start || a.start <= today) && (!a.end || a.end >= today);
type Src = { items: AnnouncementItem[]; l: Locale; today: string };
const isExternal = (h?: string) => !!h && /^https?:\/\//.test(h);
const read = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
const remember = (k: string, id: string) => { try { localStorage.setItem(k, JSON.stringify([...new Set([...read(k), id])])); } catch { /* stockage indisponible */ } };

function A({ href, className, children, label }: { href?: string; className?: string; children: React.ReactNode; label?: string }) {
  if (!href) return null;
  return isExternal(href)
    ? <a className={className} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>{children}</a>
    : <Link className={className} href={href} aria-label={label}>{children}</Link>;
}

/** Filtre côté navigateur : une annonce dont la période est terminée disparaît sans reconstruire le site. */
function useActive({ items, l, today: buildToday }: Src, display: AnnouncementView["display"]) {
  const { content, ready } = useLive();
  const raw = content ? content.announcements : items; // en direct si publié par l'administration, sinon contenu de départ
  const base = useMemo(() => announcementViews(raw, l, buildToday).filter((a) => a.display === display), [raw, l, buildToday, display]);
  const [list, setList] = useState(base);
  useEffect(() => { const t = todayLocal(); setList(base.filter((a) => isActive(a, t))); }, [base]);
  return { list, ready };
}

function Picture({ a, eager }: { a: AnnouncementView; eager?: boolean }) {
  if (!a.image) return null;
  return (
    <>
      {!a.overlay && !a.imageMobile && <img className="ban-blur" src={a.image} alt="" aria-hidden="true" loading="lazy" decoding="async" />}
      <picture>
        {a.imageMobile && <source media="(max-width: 700px)" srcSet={a.imageMobile} />}
        <img className="ban-fg" src={a.image} alt={a.overlay ? "" : a.alt} width={1600} height={520} loading={eager ? "eager" : "lazy"} decoding="async" />
      </picture>
    </>
  );
}

// ---------- Bandeau texte fermable, tout en haut ----------
export function AnnouncementBar({ t, ...src }: Src & { t: Labels }) {
  const { list, ready } = useActive(src, "bar");
  const [closed, setClosed] = useState<string[]>([]);
  useEffect(() => { setClosed(read(CLOSED)); }, []);
  const a = list.find((x) => !closed.includes(x.id));
  if (!a) return null;
  return (
    <div className={`annbar live ${a.type}`} data-ready={ready} role="region" aria-label={t.title}>
      <div className="w annbar-in">
        <p><b>{a.title}</b>{a.text && <span> {a.text}</span>}</p>
        <A href={a.href} className="annbar-link">{a.cta || t.more} <span aria-hidden="true">→</span></A>
        <button type="button" className="annbar-x" aria-label={t.close} onClick={() => { remember(CLOSED, a.id); setClosed([...closed, a.id]); }}>×</button>
      </div>
    </div>
  );
}

// ---------- Bandeaux visuels (publicités, vœux) : un seul, ou carrousel s'il y en a plusieurs ----------
function Slide({ a, t, eager }: { a: AnnouncementView; t: Labels; eager: boolean }) {
  const hasText = a.overlay && (a.title || a.text);
  const body = (
    <>
      {a.image ? <Picture a={a} eager={eager} /> : <span className="ban-deco" aria-hidden="true" />}
      {hasText && (
        <span className="ban-txt">
          <b className="ban-t">{a.title}</b>
          {a.text && <span className="ban-p">{a.text}</span>}
          {a.href && a.cta && <span className="btn ban-cta">{a.cta}</span>}
        </span>
      )}
    </>
  );
  // Visuel seul (affiche déjà composée) : toute la bannière est cliquable. Avec texte : seul le bouton mène au lien.
  return a.href ? (
    <A href={a.href} className={`ban th-${a.theme} ${a.type}${hasText ? " has-txt" : ""}${a.overlay ? "" : " poster"}`} label={a.title || t.more}>{body}</A>
  ) : (
    <div className={`ban th-${a.theme} ${a.type}${hasText ? " has-txt" : ""}${a.overlay ? "" : " poster"}`}>{body}</div>
  );
}

export function AnnouncementBanners({ t, ...src }: Src & { t: Labels }) {
  const { list, ready } = useActive(src, "banner");
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const hover = useRef(false);
  const n = list.length;
  useEffect(() => { setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => { if (i >= n) setI(0); }, [n, i]);
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);
  useEffect(() => {
    if (n < 2 || paused || reduced) return;
    const id = setInterval(() => { if (!hover.current && !document.hidden) setI((x) => (x + 1) % n); }, 8000);
    return () => clearInterval(id);
  }, [n, paused, reduced]);
  if (!n) return null;
  return (
    <section
      className="sec tight bans live" data-ready={ready} aria-roledescription={n > 1 ? "carousel" : undefined} aria-label={t.title}
      onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}
    >
      <div className="w">
        <div className="bans-stage" aria-live={paused || reduced || n < 2 ? "polite" : "off"}>
          {list.map((a, k) => (
            <div key={a.id} className={`bans-slide${k === i ? " on" : ""}`} role={n > 1 ? "group" : undefined} aria-roledescription={n > 1 ? "slide" : undefined} aria-label={n > 1 ? `${k + 1} / ${n}` : undefined} aria-hidden={k !== i}>
              <Slide a={a} t={t} eager={k === 0} />
            </div>
          ))}
          {n > 1 && (
            <div className="bans-ctl">
              <ol>{list.map((a, k) => <li key={a.id}><button type="button" className={k === i ? "on" : ""} aria-label={t.goTo.replace("{n}", String(k + 1))} aria-current={k === i} onClick={() => go(k)} /></li>)}</ol>
              {!reduced && <button type="button" className="pp" onClick={() => setPaused(!paused)} aria-label={paused ? t.play : t.pause}>{paused ? "▶" : "❚❚"}</button>}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------- Fenêtre « popup » : affichée une seule fois par visiteur et par annonce (vœux, grande promotion) ----------
export function AnnouncementPopup({ t, ...src }: Src & { t: Labels }) {
  const { list, ready } = useActive(src, "popup");
  const [a, setA] = useState<AnnouncementView | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ready || !list.length) return;
    const seen = read(SEEN);
    const next = list.find((x) => !seen.includes(x.id));
    if (!next) return;
    const id = setTimeout(() => setA(next), 1200);
    return () => clearTimeout(id);
  }, [list, ready]);
  useEffect(() => { if (a && dlg.current && typeof dlg.current.showModal === "function" && !dlg.current.open) dlg.current.showModal(); }, [a]);
  if (!a) return null;
  const close = () => { remember(SEEN, a.id); dlg.current?.close(); setA(null); };
  const hasText = a.overlay && (a.title || a.text);
  return (
    <dialog ref={dlg} className={`annpop th-${a.theme} ${a.type}`} aria-label={a.title || t.title} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === dlg.current) close(); }}>
      <button type="button" className="annpop-x" onClick={close} aria-label={t.closePopup}>×</button>
      <div className="annpop-box">
        {a.image ? <picture>{a.imageMobile && <source media="(max-width: 700px)" srcSet={a.imageMobile} />}<img src={a.imageMobile || a.image} alt={a.overlay ? "" : a.alt} /></picture> : <span className="ban-deco" aria-hidden="true" />}
        {hasText && (
          <div className="annpop-txt">
            <b className="ban-t">{a.title}</b>
            {a.text && <p className="ban-p">{a.text}</p>}
            {a.href && <A href={a.href} className="btn">{a.cta || t.more}</A>}
          </div>
        )}
        {!hasText && a.href && <A href={a.href} className="annpop-link" label={a.title || t.more}><span className="sr-only">{a.title || t.more}</span></A>}
      </div>
    </dialog>
  );
}

// ---------- Aperçu pour l'administration (même rendu que sur le site, sans lien ni stockage) ----------
const PREVIEW_LABELS: Labels = { title: "Annonces", close: "Fermer", more: "En savoir plus", prev: "", next: "", pause: "", play: "", goTo: "", slide: "", closePopup: "Fermer" };
export function AnnPreview({ item, l, mode }: { item: AnnouncementItem; l: Locale; mode: "desktop" | "mobile" }) {
  const v = announcementViews([{ ...item, status: "published", draft: false, startDate: undefined, endDate: undefined }], l, "2000-01-01")[0];
  if (!v) return null;
  const view = { ...v, href: v.href || "#" , image: mode === "mobile" ? v.imageMobile || v.image : v.image, imageMobile: undefined };
  const t = PREVIEW_LABELS;
  const noop = (e: React.MouseEvent) => e.preventDefault();
  if (view.display === "bar") {
    return (
      <div className={`annbar ${view.type}`}><div className="w annbar-in"><p><b>{view.title}</b>{view.text && <span> {view.text}</span>}</p><span className="annbar-link">{view.cta || t.more} →</span><span className="annbar-x">×</span></div></div>
    );
  }
  if (view.display === "popup") {
    const hasText = view.overlay && (view.title || view.text);
    return (
      <div className={`annpop-prev th-${view.theme} ${view.type}`}><div className="annpop-box">
        {view.image ? <img src={view.image} alt="" /> : <span className="ban-deco" aria-hidden="true" />}
        {hasText && <div className="annpop-txt"><b className="ban-t">{view.title}</b>{view.text && <p className="ban-p">{view.text}</p>}<span className="btn">{view.cta || t.more}</span></div>}
      </div></div>
    );
  }
  return <div className={`ban-prev ${mode}`} onClickCapture={noop}><Slide a={view} t={t} eager /></div>;
}
