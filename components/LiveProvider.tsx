"use client";
// Contenu « en direct » : publié par l'espace d'administration dans /data/content.json (fichier statique).
// Tant qu'il n'existe pas (ou en cas d'erreur), le site affiche le contenu de départ généré au build.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { emptyContent, todayLocal, type LiveContent } from "@/lib/content-model";

type Ctx = { content: LiveContent | null; ready: boolean };
const LiveCtx = createContext<Ctx>({ content: null, ready: false });

const valid = (j: unknown): j is LiveContent => !!j && typeof j === "object" && Array.isArray((j as LiveContent).news) && Array.isArray((j as LiveContent).events);

/** Anglais facultatif : tout champ anglais vide reprend le texte français. */
function withFallback(j: any) {
  const fill = (it: any) => {
    if (!it || !it.fr) return it;
    const en = { ...(it.en ?? {}) };
    for (const k of Object.keys(it.fr)) {
      const v = en[k];
      if (v === undefined || v === "" || (Array.isArray(v) && v.length === 0)) en[k] = it.fr[k];
    }
    return { ...it, en };
  };
  return { ...j, news: Array.isArray(j.news) ? j.news.map(fill) : j.news, events: Array.isArray(j.events) ? j.events.map(fill) : j.events };
}

export function LiveProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Ctx>({ content: null, ready: false });
  useEffect(() => {
    let done = false;
    const finish = (content: LiveContent | null) => {
      if (done) return;
      done = true;
      setState({ content, ready: true });
      document.documentElement.dataset.live = "ready";
    };
    // Sécurité : si le fichier tarde, on affiche le contenu de départ au bout de 1,2 s.
    const timer = setTimeout(() => finish(null), 1200);
    fetch("/data/content.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j ? withFallback(j) : j))
      .then((j) => finish(valid(j) ? { ...emptyContent(), ...j, announcements: j.announcements ?? [], partners: j.partners ?? [], partnerLogos: j.partnerLogos ?? {}, partnerInfo: j.partnerInfo ?? {}, heroes: j.heroes ?? {} } : null))
      .catch(() => finish(null))
      .finally(() => clearTimeout(timer));
    return () => { done = true; clearTimeout(timer); };
  }, []);
  const value = useMemo(() => state, [state]);
  return <LiveCtx.Provider value={value}>{children}</LiveCtx.Provider>;
}

export const useLive = () => useContext(LiveCtx);

/** Contenu à afficher : en direct si disponible, sinon contenu de départ. `today` = date du jour du visiteur (après hydratation). */
export function useContentData(seed: LiveContent, buildToday: string) {
  const { content, ready } = useLive();
  const [today, setToday] = useState(buildToday);
  useEffect(() => { setToday(todayLocal()); }, []);
  return { c: content ?? seed, ready, today };
}
