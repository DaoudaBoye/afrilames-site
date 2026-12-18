"use client";
import { useCallback, useEffect, useState } from "react";
import { emptyContent, isEventArchived, isPublished, todayLocal, type AnnouncementItem, type EventItem, type LiveContent, type NewsItem } from "@/lib/content-model";
import { api, ApiMissing, setCsrf, type Status } from "./api";
import { AnnouncementEditor, EventEditor, NewsEditor, blankAnn, blankEvent, blankNews, DISPLAY_LABEL, THEME_LABEL } from "./Editors";
import { MediaLibrary } from "./MediaPicker";
import { AccountView, BackupsView, Dashboard, EventsCalendar, HeroesView, ItemList, PartnersView, annMeta, annState, eventState, newsState, eventMeta, isEventOver, newsMeta, sortNews } from "./Views";
import { Breadcrumb, NotifMenu, ProfileMenu, type Notice } from "./Shell";
import { Badge, Btn, Field, Ic, PasswordInput, STRENGTH, Seg, Skeleton, UiProvider, slugify, strength, useConfirm, useToast } from "./ui";

const NAV = [
  { r: "/", label: "Tableau de bord", icon: "home" },
  { r: "/announcements", label: "Annonces", icon: "megaphone" },
  { r: "/news", label: "Actualités", icon: "news" },
  { r: "/events", label: "Événements", icon: "event" },
  { r: "/partners", label: "Partenaires", icon: "handshake" },
  { r: "/heroes", label: "Images d'en-tête", icon: "image" },
  { r: "/media", label: "Médias", icon: "folder" },
  { r: "/backups", label: "Sauvegardes", icon: "restore" },
  { r: "/account", label: "Compte", icon: "user" },
];
const NAV_GROUPS = [
  { label: "", items: NAV.filter((n) => n.r === "/") },
  { label: "Contenu", items: NAV.filter((n) => ["/announcements", "/news", "/events"].includes(n.r)) },
  { label: "Site", items: NAV.filter((n) => ["/partners", "/heroes", "/media"].includes(n.r)) },
  { label: "Système", items: NAV.filter((n) => ["/backups", "/account"].includes(n.r)) },
];
const TITLES: Record<string, string> = { "/": "Tableau de bord", "/announcements": "Annonces", "/news": "Actualités", "/events": "Événements", "/partners": "Partenaires et catalogue", "/heroes": "Images d'en-tête", "/media": "Médias", "/backups": "Sauvegardes", "/account": "Compte" };
const SUBS: Record<string, string> = {
  "/announcements": "Publicités, vœux de fête, informations importantes : bandeaux, fenêtres et barres de texte.",
  "/news": "Articles publiés sur le site. Les plus anciens passent automatiquement aux archives.",
  "/events": "Salons, démonstrations, formations. Les événements passés sont archivés automatiquement.",
  "/heroes": "Changez les grandes photos du haut des pages. Vous pouvez à tout moment rétablir l'image d'origine.",
  "/media": "Vos images, vidéos et PDF.",
};

const hashRoute = () => (typeof window === "undefined" ? "/" : window.location.hash.replace(/^#/, "") || "/");

export default function AdminApp() {
  return <UiProvider><Gate /></UiProvider>;
}

type Phase = "checking" | "missing" | "setup" | "login" | "app";

function Gate() {
  const [phase, setPhase] = useState<Phase>("checking");
  const [status, setStatus] = useState<Status | null>(null);
  const [problem, setProblem] = useState("");
  const check = useCallback(async () => {
    setPhase("checking");
    try {
      const s = await api<Status>("status");
      if (!s.ok) throw new ApiMissing("Réponse inattendue");
      setCsrf(s.csrf); setStatus(s);
      setPhase(s.authed ? "app" : s.configured ? "login" : "setup");
    } catch (e) { setProblem((e as Error).message); setPhase("missing"); }
  }, []);
  useEffect(() => { check(); }, [check]);
  const authed = (csrf: string) => { setCsrf(csrf); setPhase("app"); };
  if (phase === "checking") return <div className="ad-auth"><div className="ad-spin" role="status" aria-label="Chargement" /></div>;
  if (phase === "missing") return <Missing problem={problem} retry={check} />;
  if (phase === "setup") return <AuthCard mode="setup" enabled={status?.setupEnabled ?? false} onDone={authed} />;
  if (phase === "login") return <AuthCard mode="login" enabled onDone={authed} />;
  return <Panel limits={status?.limits} onLogout={async () => { await api("logout", {}); window.location.hash = "/"; check(); }} onExpired={check} />;
}

function Missing({ problem, retry }: { problem: string; retry: () => void }) {
  return (
    <div className="ad-auth"><div className="ad-authcard">
      <div className="ad-authlogo"><Ic n="warn" size={28} /></div>
      <h1>Service d'administration introuvable</h1>
      <p className="ad-muted">{problem}. L'administration nécessite un hébergement avec <b>PHP</b> (dossier <code>api/</code> du site).</p>
      <ul className="ad-tips"><li>En ligne : vérifiez que le dossier <code>api/</code> a bien été envoyé avec le site.</li><li>En test local : lancez <code>npm run dev:admin</code> au lieu de <code>npm run dev</code>.</li></ul>
      <Btn kind="primary" icon="restore" onClick={retry}>Réessayer</Btn>
    </div></div>
  );
}


function AuthCard({ mode, enabled, onDone }: { mode: "login" | "setup"; enabled: boolean; onDone: (csrf: string) => void }) {
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [code, setCode] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const setup = mode === "setup";
  const score = strength(pw);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (setup) { if (pw.length < 10) return setErr("Le mot de passe doit contenir au moins 10 caractères."); if (pw !== pw2) return setErr("Les deux mots de passe ne correspondent pas."); }
    setBusy(true);
    try {
      const r = await api<{ csrf: string }>(setup ? "setup" : "login", setup ? { code, password: pw } : { password: pw });
      if (r.ok) onDone(r.csrf); else setErr(r.error || "Échec.");
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  return (
    <div className="ad-auth2">
      <aside className="ad-auth-brand" aria-hidden="true">
        <span className="ad-orb o1" /><span className="ad-orb o2" /><span className="ad-orb o3" />
        <div className="ad-auth-brand-in">
          <img src="/images/logo-afrilames.png" alt="" className="ad-auth-logo-w" />
          <p className="ad-eyebrow">Espace d'administration</p>
          <h2>Votre site, <em>toujours à jour.</em></h2>
          <ul>
            <li><Ic n="megaphone" size={18} /><span>Annonces, publicités et vœux de fête</span></li>
            <li><Ic n="news" size={18} /><span>Actualités et événements en deux langues</span></li>
            <li><Ic n="bolt" size={18} /><span>Publication immédiate, sans reconstruction</span></li>
          </ul>
        </div>
      </aside>
      <main className="ad-auth-form">
        <form className="ad-auth-box" onSubmit={submit}>
          <img src="/images/logo-afrilames.png" alt="AFRILAMES" className="ad-auth-logo-m" />
          <span className="ad-auth-chip"><Ic n={setup ? "star" : "lock"} size={14} />{setup ? "Première installation" : "Accès réservé"}</span>
          <h1>{setup ? "Créez votre accès" : "Bon retour"}</h1>
          <p className="ad-muted">{setup ? "Choisissez le mot de passe qui protégera l'administration de votre site." : "Connectez-vous pour gérer annonces, actualités et événements."}</p>
          {setup && !enabled ? (
            <div className="ad-alert warn"><Ic n="info" /><div>L'installation est désactivée. Ouvrez <code>api/config.php</code>, renseignez <code>SETUP_CODE</code> avec un code secret de votre choix, puis rechargez cette page.</div></div>
          ) : (
            <div className="ad-fields">
              {setup && <Field label="Code d'installation"><span className="ad-pw"><input className="ad-input" type="password" autoComplete="off" placeholder="Le code écrit dans api/config.php" value={code} onChange={(e) => setCode(e.target.value)} required /></span></Field>}
              <div className={setup ? "ad-pair" : ""}>
                <Field label="Mot de passe"><PasswordInput value={pw} onChange={setPw} autoComplete={setup ? "new-password" : "current-password"} autoFocus={!setup} placeholder={setup ? "10 caractères minimum" : undefined} /></Field>
                {setup && <Field label="Confirmation"><PasswordInput value={pw2} onChange={setPw2} autoComplete="new-password" placeholder="Répétez-le" /></Field>}
              </div>
              {setup && pw && (
                <div className="ad-meter" aria-live="polite"><div className="bars">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= score ? `on s${score}` : ""} />)}</div><span>{STRENGTH[score]}{pw2 && pw !== pw2 ? " · les deux saisies diffèrent" : ""}</span></div>
              )}
              {err && <div className="ad-alert err" role="alert" style={{ margin: 0 }}><Ic n="warn" />{err}</div>}
              <Btn kind="primary" type="submit" disabled={busy} icon={setup ? "check" : "lock"} className="ad-wide">{busy ? "Patientez…" : setup ? "Créer mon accès" : "Se connecter"}</Btn>
            </div>
          )}
          <p className="ad-auth-note"><Ic n="shield" size={15} />Connexion sécurisée · session fermée après 2 h d'inactivité</p>
          <a className="ad-authback" href="/">← Retour au site</a>
        </form>
      </main>
    </div>
  );
}

// ====================== Panneau principal ======================
function Panel({ onLogout, onExpired }: { limits?: Status["limits"]; onLogout: () => void; onExpired: () => void }) {
  const [route, setRoute] = useState(hashRoute());
  const [content, setContent] = useState<LiveContent | null>(null);
  const [rev, setRev] = useState(0);
  const [updatedAt, setUpdatedAt] = useState<string>();
  const [loadErr, setLoadErr] = useState("");
  const [menu, setMenu] = useState(false);
  const [evView, setEvView] = useState<"list" | "cal">("list");
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { try { setCollapsed(localStorage.getItem("afrilames-admin-collapsed") === "1"); } catch { /* stockage indisponible */ } }, []);
  const toggleSide = () => {
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 860px)").matches) { setMenu(!menu); return; }
    setCollapsed((v) => { try { localStorage.setItem("afrilames-admin-collapsed", v ? "0" : "1"); } catch { /* ignoré */ } return !v; });
  };
  const toast = useToast(); const confirm = useConfirm();

  useEffect(() => { const h = () => { setRoute(hashRoute()); setMenu(false); window.scrollTo(0, 0); }; window.addEventListener("hashchange", h); return () => window.removeEventListener("hashchange", h); }, []);
  const go = useCallback((r: string) => { window.location.hash = r; }, []);

  const load = useCallback(async () => {
    try {
      const r = await api<{ content: LiveContent | null; rev: number }>("load");
      if (!r.ok) { if ((r as { error?: string }).error?.match(/connecté|expir/i)) return onExpired(); throw new Error(r.error); }
      if (r.content) { setContent({ ...emptyContent(), ...r.content }); setRev(r.rev); setUpdatedAt(r.content.updatedAt); }
      else { // Première utilisation : on part du contenu fourni avec le site
        const seed: LiveContent = await (await fetch("/seed-content.json", { cache: "no-cache" })).json();
        setContent({ ...emptyContent(), ...seed }); setRev(0);
      }
    } catch (e) { setLoadErr((e as Error).message || "Chargement impossible."); }
  }, [onExpired]);
  useEffect(() => { load(); }, [load]);

  /** Envoie le contenu complet au serveur (validation stricte côté PHP). */
  const commit = useCallback(async (next: LiveContent, okMsg = "Publié sur le site."): Promise<boolean> => {
    try {
      const r = await api<{ rev: number; updatedAt: string }>("save", { content: next, baseRev: rev });
      if (r.ok) { setContent(next); setRev(r.rev); setUpdatedAt(r.updatedAt); toast("ok", okMsg); return true; }
      if (/connecté|expir/i.test(r.error ?? "")) { toast("err", "Session expirée : reconnectez-vous."); onExpired(); return false; }
      toast("err", r.error || "Enregistrement impossible.");
    } catch (e) { toast("err", (e as Error).message); }
    return false;
  }, [rev, toast, onExpired]);

  if (loadErr) return <div className="ad-auth"><div className="ad-authcard"><h1>Chargement impossible</h1><p className="ad-muted">{loadErr}</p><Btn kind="primary" onClick={() => { setLoadErr(""); load(); }}>Réessayer</Btn></div></div>;
  if (!content) return <div className="ad-auth"><div style={{ width: "min(560px,90vw)" }}><Skeleton rows={4} h={72} /></div></div>;
  const c = content;

  const parts = route.split("/").filter(Boolean); // ["news","edit","slug"]
  const section = "/" + (parts[0] ?? "");
  const mode = parts[1] as "new" | "edit" | undefined;
  const editing = mode === "new" || mode === "edit";

  const uniqueSlug = (base: string, taken: string[]) => { let s = base || "element"; let i = 2; while (taken.includes(s)) s = `${base}-${i++}`; return s; };

  // Opérations génériques sur une liste
  function ops<T extends { slug: string; status?: "published" | "draft"; fr: { title: string } }>(key: "news" | "events" | "announcements", label: string) {
    const list = c[key] as unknown as T[];
    const put = (items: T[], msg?: string) => commit({ ...c, [key]: items } as LiveContent, msg);
    return {
      save: async (item: T, isNew: boolean) => {
        const slug = isNew ? uniqueSlug(item.slug || slugify(item.fr.title), list.map((x) => x.slug)) : item.slug;
        const it = { ...item, slug };
        return put(isNew ? [it, ...list] : list.map((x) => (x.slug === slug ? it : x)), it.status === "draft" ? "Brouillon enregistré." : "Publié sur le site.");
      },
      toggle: (x: T) => put(list.map((y) => (y.slug === x.slug ? { ...y, status: x.status === "draft" ? "published" : "draft", sample: undefined } : y)), x.status === "draft" ? "Publié." : "Passé en brouillon."),
      dup: async (x: T) => { const slug = uniqueSlug(x.slug + "-copie", list.map((y) => y.slug)); if (await put([{ ...x, slug, status: "draft", sample: undefined, fr: { ...x.fr, title: x.fr.title + " (copie)" } }, ...list], "Copie créée en brouillon.")) go(`/${key}/edit/${slug}`); },
      del: async (x: T) => { if (await confirm({ title: `Supprimer ${label} ?`, text: `« ${x.fr.title} » sera retiré du site. Une sauvegarde reste restaurable.`, ok: "Supprimer", danger: true })) put(list.filter((y) => y.slug !== x.slug), "Supprimé."); },
    };
  }
  const nOps = ops<NewsItem>("news", "cette actualité");
  const eOps = ops<EventItem>("events", "cet événement");
  const aOps = ops<AnnouncementItem>("announcements", "cette annonce");

  const find = <T extends { slug: string }>(list: T[]) => list.find((x) => x.slug === parts[2]);
  const evSeg = <Seg label="Affichage" value={evView} onChange={setEvView} options={[{ v: "list", label: "Liste", icon: "list" }, { v: "cal", label: "Calendrier", icon: "event" }]} />;
  let body: React.ReactNode;
  if (editing && section === "/news") {
    const it = mode === "edit" ? find(c.news) : blankNews();
    body = it ? <NewsEditor key={parts[2] ?? "new"} item={it} isNew={mode === "new"} onSave={(x) => nOps.save(x, mode === "new")} onBack={() => go("/news")} /> : <NotFound back={() => go("/news")} />;
  } else if (editing && section === "/events") {
    const it = mode === "edit" ? find(c.events) : blankEvent();
    body = it ? <EventEditor key={parts[2] ?? "new"} item={it} isNew={mode === "new"} onSave={(x) => eOps.save(x, mode === "new")} onBack={() => go("/events")} /> : <NotFound back={() => go("/events")} />;
  } else if (editing && section === "/announcements") {
    const it = mode === "edit" ? find(c.announcements) : blankAnn();
    body = it ? <AnnouncementEditor key={parts[2] ?? "new"} item={it} isNew={mode === "new"} onSave={(x) => aOps.save(x, mode === "new")} onBack={() => go("/announcements")} /> : <NotFound back={() => go("/announcements")} />;
  } else if (section === "/") body = <Dashboard c={c} go={go} rev={rev} updatedAt={updatedAt} onToggleAnn={(slug) => { const x = c.announcements.find((y) => y.slug === slug); if (x) aOps.toggle(x); }} />;
  else if (section === "/news") body = <ItemList section="news" items={sortNews(c.news)} title={(x) => x.fr.title} meta={newsMeta} thumb={(x) => x.image} badges={() => null} go={go} onToggle={nOps.toggle} onDuplicate={nOps.dup} onDelete={nOps.del}  state={newsState} />;
  else if (section === "/events") body = evView === "cal" ? (
    <div><div className="ad-toolbar">{evSeg}<Btn kind="primary" icon="plus" onClick={() => go("/events/new")}>Ajouter</Btn></div><EventsCalendar items={c.events} go={go} /></div>
  ) : <ItemList section="events" items={sortAdminEvents(c.events)} title={(x) => x.fr.title} meta={eventMeta} thumb={(x) => x.image} badges={(x) => (isEventOver(x) && !x.archived ? <Badge kind="gray">Passé</Badge> : null)} go={go} onToggle={eOps.toggle} onDuplicate={eOps.dup} onDelete={eOps.del}  state={eventState} extra={evSeg} />;
  else if (section === "/announcements") body = <ItemList section="announcements" items={c.announcements} title={(x) => x.fr.title} meta={annMeta} thumb={(x) => x.image} badges={(x) => <><Badge kind="teal">{DISPLAY_LABEL[x.display ?? "banner"].split(" (")[0]}</Badge><Badge kind="violet">{THEME_LABEL[x.theme ?? "teal"]}</Badge></>} go={go} onToggle={aOps.toggle} onDuplicate={aOps.dup} onDelete={aOps.del}  state={annState} />;
  else if (section === "/partners") body = <PartnersView key={rev} c={c} onSave={(partners, catalogPdf, partnerLogos, partnerInfo) => commit({ ...c, partners, partnerLogos, partnerInfo, catalogPdf })} />;
  else if (section === "/heroes") body = <HeroesView key={rev} c={c} onSave={(heroes) => commit({ ...c, heroes })} />;
  else if (section === "/media") body = <MediaLibrary />;
  else if (section === "/backups") body = <BackupsView onRestored={load} />;
  else if (section === "/account") body = <AccountView onLogout={onLogout} />;
  else body = <NotFound back={() => go("/")} />;

  const title = TITLES[section] ?? "";

  // Notifications : uniquement des constats tirés des données réelles.
  const today = todayLocal();
  const samples = [...c.news, ...c.events, ...c.announcements].filter((x) => x.sample).length;
  const drafts = [...c.news, ...c.events, ...c.announcements].filter((x) => !isPublished(x)).length;
  const lapsed = c.announcements.filter((x) => isPublished(x) && x.endDate && x.endDate < today);
  const finished = c.events.filter((x) => isPublished(x) && isEventArchived(x, today) && !x.archived);
  const notices: Notice[] = [];
  if (samples > 0) notices.push({ id: "samples", text: `${samples} élément(s) d'exemple en ligne`, sub: "À remplacer par vos vrais contenus", to: "/news", kind: "warn" });
  if (lapsed.length > 0) notices.push({ id: "lapsed", text: `${lapsed.length} annonce(s) dont la période est terminée`, sub: "Elles ne s'affichent plus : désactivez-les ou prolongez-les", to: "/announcements", kind: "warn" });
  if (finished.length > 0) notices.push({ id: "finished", text: `${finished.length} événement(s) passé(s)`, sub: "Ils sont passés aux archives du site", to: "/events", kind: "info" });
  if (drafts > 0) notices.push({ id: "drafts", text: `${drafts} brouillon(s) non publié(s)`, sub: "Visibles uniquement dans l'administration", to: "/news", kind: "info" });

  const crumbs: { label: string; to?: string }[] = [{ label: "Administration", to: "/" }];
  if (section !== "/") crumbs.push({ label: title, to: section });
  if (mode === "new") crumbs.push({ label: "Nouveau" });
  if (mode === "edit") crumbs.push({ label: "Modifier" });
  if (section === "/") crumbs[0] = { label: "Tableau de bord" };

  const nd = (l: { status?: string }[]) => l.filter((x) => x.status === "draft").length;
  const counts: Record<string, { n: number; draft: number } | undefined> = c ? {
    "/announcements": { n: c.announcements.length, draft: nd(c.announcements) },
    "/news": { n: c.news.length, draft: nd(c.news) },
    "/events": { n: c.events.length, draft: nd(c.events) },
  } : {};
  return (
    <div className={`ad-app${menu ? " menu-open" : ""}${collapsed ? " collapsed" : ""}`}>
      <aside className="ad-side" aria-label="Menu d'administration">
        <a className="ad-brand" href="#/" title="Tableau de bord"><img src={collapsed ? "/images/logo-afrilames-icon.png" : "/images/logo-afrilames.png"} alt="AFRILAMES" /><span>Administration</span></a>
        <nav aria-label="Rubriques">
          {NAV_GROUPS.map((g, gi) => (
            <div key={gi} className="ad-navg" role="group" aria-label={g.label || "Général"}>
              {g.label && <p className="ad-navh">{g.label}</p>}
              {g.items.map((n) => { const k = counts[n.r]; return <a key={n.r} href={`#${n.r}`} title={collapsed ? n.label : undefined} className={section === n.r ? "on" : ""} aria-current={section === n.r ? "page" : undefined}><Ic n={n.icon} size={18} /><span>{n.label}</span>{k && <em className="ad-cnt" title={k.draft ? `${k.draft} brouillon(s)` : undefined}>{k.draft > 0 && <i aria-hidden="true" />}{k.n}</em>}</a>; })}
            </div>
          ))}
        </nav>
        <div className="ad-side-foot">
          <div className="ad-me"><span className="av" aria-hidden="true"><Ic n="user" size={16} /></span><span className="nm"><b>Admin AFRILAMES</b><small>Administrateur</small></span>
            <button type="button" onClick={onLogout} title="Déconnexion" aria-label="Déconnexion"><Ic n="out" size={17} /></button></div>
        </div>
      </aside>
      {menu && <button type="button" className="ad-scrim" aria-label="Fermer le menu" onClick={() => setMenu(false)} />}
      <div className="ad-main">
        <header className="ad-top">
          <div className="ad-top-l">
            <button type="button" className="ad-burger" aria-label="Afficher ou masquer le menu" aria-expanded={menu || !collapsed} onClick={toggleSide}><Ic n="panel" /></button>
            <Breadcrumb items={crumbs} />
          </div>
          <a className="ad-viewsite" href="/" target="_blank" rel="noopener"><Ic n="globe" size={16} /><span>Voir le site</span></a>
          <NotifMenu items={notices} go={go} />
          <ProfileMenu go={go} onLogout={onLogout} />
        </header>
        <main className="ad-content">
          {!editing && section !== "/" && <div className="ad-top-t"><h1>{title}</h1>{SUBS[section] && <p>{SUBS[section]}</p>}</div>}
          {body}
        </main>
      </div>
    </div>
  );
}

const NotFound = ({ back }: { back: () => void }) => <div className="ad-empty"><Ic n="warn" size={34} /><p>Élément introuvable.</p><Btn kind="primary" onClick={back}>Retour</Btn></div>;

/** Liste admin des événements : à venir (le plus proche d'abord), sans date, puis passés/archivés (le plus récent d'abord). */
function sortAdminEvents(items: EventItem[]): EventItem[] {
  const today = todayLocal();
  const over = (e: EventItem) => isEventArchived(e, today);
  const rank = (e: EventItem) => (over(e) ? 2 : e.date ? 0 : 1);
  return [...items].sort((a, b) => rank(a) - rank(b) || (rank(a) === 2 ? (b.date ?? "").localeCompare(a.date ?? "") : (a.date ?? "").localeCompare(b.date ?? "")));
}
