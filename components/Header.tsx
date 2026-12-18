"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useLive } from "./LiveProvider";
import { contentSearchItems } from "@/lib/content-model";
import { getDict } from "@/lib/dict";
import { SITE, type SearchItem } from "@/lib/site";
import { ROUTES, fill, localePath, routeFromPath, switchLocalePath, type Locale } from "@/lib/i18n";
import type { Dict } from "@/lib/dict";
import Logo from "./Logo";
import SearchBox from "./SearchBox";

type NavKey = "home" | "about" | "equipment" | "consumables" | "sectors" | "news" | "events" | "contact";
type NavItem = { key: NavKey | "appointment"; sub?: (NavKey | "appointment")[] };
// 7 entrées principales ; Événements et Rendez-vous sont dans des sous-menus.
const NAV: NavItem[] = [
  { key: "home" }, { key: "about" }, { key: "equipment" }, { key: "consumables" }, { key: "sectors" },
  { key: "news", sub: ["news", "events"] },
  { key: "contact", sub: ["contact", "appointment"] },
];

export default function Header({ l, t, tagline, searchItems }: { l: Locale; t: Dict["header"]; tagline: string; searchItems: SearchItem[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const strip = (s: string) => s.replace(/\/+$/, "");
  const onContact = strip(path || "") === strip(ROUTES[l].contact);
  const { content } = useLive();
  // Recherche : les actualités et événements publiés dans l'administration remplacent ceux du contenu de départ.
  const items = useMemo(() => (content ? [...searchItems.filter((i) => i.type !== "news" && i.type !== "event"), ...contentSearchItems(content, l, (k) => getDict(l).news.categories[k])] : searchItems), [content, searchItems, l]);
  const [stuck, setStuck] = useState(false);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const current = routeFromPath(path).route;
  const other: Locale = l === "fr" ? "en" : "fr";
  // Pages modèles (article / événement créé après le build) : on garde ?s=identifiant en changeant de langue.
  const [qs, setQs] = useState("");
  useEffect(() => { setQs(window.location.search); }, [path]);
  const baseHref = switchLocalePath(path, other);
  const otherHref = /\/(article|evenement|event)\/$/.test(baseHref) ? baseHref + qs : baseHref;

  return (
    <header className={`site-header${stuck ? " is-stuck" : ""}`}>
      <div className="topbar">
        <div className="w tb">
          <SearchBox items={items} t={{ placeholder: t.search, label: t.searchLabel, empty: t.searchEmpty, types: t.searchTypes }} />
          <div className="lang" role="group" aria-label={t.langLabel}>
            {l === "fr"
              ? <span aria-current="true" lang="fr" title={t.langFr}>FR</span>
              : <Link href={otherHref} hrefLang="fr" lang="fr" title={t.langFr} aria-label={t.langFr}>FR</Link>}
            <i aria-hidden="true">|</i>
            {l === "en"
              ? <span aria-current="true" lang="en" title={t.langEn}>EN</span>
              : <Link href={otherHref} hrefLang="en" lang="en" title={t.langEn} aria-label={t.langEn}>EN</Link>}
          </div>
        </div>
      </div>
      <div className="navbar">
        <div className="w nb">
          <Link className="brand" href={localePath(l, "home")} aria-label={fill(t.homeAria, { name: SITE.name })}>
            <Logo height={68} />
            <span className="sr-only">{SITE.name} – {tagline}</span>
          </Link>
          <button className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? t.close : t.open} onClick={() => setOpen(!open)}>
            <span /><span /><span />
          </button>
          <nav id="menu" className={open ? "open" : ""} aria-label={t.navLabel}>
            {NAV.map((it) => {
              const label = (k: NavItem["key"]) => (k === "appointment" ? t.appointment : t.nav[k]);
              const on = (k: NavItem["key"]) => current === k;
              if (!it.sub) {
                return <Link key={it.key} href={ROUTES[l][it.key as NavKey]} className={on(it.key) ? "on" : ""} aria-current={on(it.key) ? "page" : undefined} onClick={() => setOpen(false)}>{label(it.key)}</Link>;
              }
              const active = it.sub.some(on);
              return (
                <div key={it.key} className="has-sub">
                  <Link href={ROUTES[l][it.key as NavKey]} className={active ? "on" : ""} aria-haspopup="true" onClick={() => setOpen(false)}>{label(it.key)}<svg className="caret" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></Link>
                  <div className="dd">
                    {it.sub.map((k) => (
                      <Link key={k} href={ROUTES[l][k]} aria-current={on(k) ? "page" : undefined} onClick={() => setOpen(false)}>{k === "news" ? t.allNews : k === "contact" ? t.contactUs : label(k)}</Link>
                    ))}
                  </div>
                </div>
              );
            })}
            {!onContact && <Link className="btn sm menu-cta" href={localePath(l, "contact", "?type=devis")} onClick={() => setOpen(false)}>{t.quote}</Link>}
          </nav>
        </div>
      </div>
    </header>
  );
}
