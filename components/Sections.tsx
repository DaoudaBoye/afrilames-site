import { lu } from "@/lib/lucide";
import Link from "next/link";
import Icon from "./Icon";
import HeroImg from "./HeroImg";
import Reveal from "./Reveal";
import ContactForm from "./ContactForm";
import AppointmentForm from "./AppointmentForm";
import { LEGAL, MODE_KEYS, REASON_KEYS, RDV, SITE, allSubs, families, sectors, services, subFrTitle, tel, values, waLink } from "@/lib/site";
import { ROUTES, fill, localePath, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import { CtaBand } from "./CtaBand";
import { CatalogButton } from "./Partners";
export { CtaBand };

type L = { l: Locale };

export function SectionHead({ kicker, title, text, center = false }: { kicker: string; title: string; text?: string; center?: boolean }) {
  return (
    <Reveal className={`shead ${center ? "center" : ""}`}>
      <p className="kick">{kicker}</p>
      <h2>{title}</h2>
      {text && <p className="lead">{text}</p>}
    </Reveal>
  );
}

export function PageBanner({ kicker, title, text, items, numbered }: { kicker: string; title: string; text: string; items?: { icon?: string; text: string }[]; numbered?: boolean }) {
  return (
    <section className="banner">
      <div className="w">
        <p className="kick">{kicker}</p>
        <h1>{title}</h1>
        <p className="lead">{text}</p>
        {items && (
          <ul className={numbered ? "bn-items steps" : "bn-items"}>
            {items.map((it, i) => (
              <li key={it.text}>{numbered ? <b>{i + 1}</b> : it.icon ? <Icon d={lu(it.icon)} size={16} /> : null}<span>{it.text}</span></li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export function Hero({ l }: L) {
  const t = getDict(l).hero;
  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroImg hkey="home" l={l} className="hero-img" src="/images/hero-laboratoire.webp" width={1100} height={880} alt={t.imageLabel} />
      <div className="w hero-in">
        <div className="hero-text">
          <p className="hero-kick">{t.kicker}</p>
          <h1 id="hero-title">{t.title.endsWith(t.titleAccent) ? <>{t.title.slice(0, -t.titleAccent.length)}<span className="hero-accent">{t.titleAccent}</span></> : t.title}</h1>
          <p className="lead">{fill(t.lead, { name: SITE.name })}</p>
          <div className="cta">
            <Link className="btn" href={localePath(l, "contact", "?type=devis")}>{t.quote}</Link>
            <Link className="btn ghost" href={localePath(l, "equipment")}>{t.catalog}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// Les deux grandes familles de produits (cartes de l'accueil).
export function FamilyCards({ l }: L) {
  const t = getDict(l).familiesSection;
  return (
    <section className="sec tight" id="gammes">
      <div className="w">
        <Reveal><h2 className="sec-title">{t.title}</h2></Reveal>
        <div className="fams">
          {families(l).map((f, i) => (
            <Reveal key={f.key} delay={i * 80}>
              <article className="fam">
                <div className="fam-body">
                  <h3><span className="ic-sq"><Icon d={f.icon} size={22} /></span><span>{f.title}</span></h3>
                  <ul>{f.subs.map((s) => <li key={s.slug}><Link href={s.href}>{s.title}</Link></li>)}</ul>
                  <Link className="btn teal sm" href={f.href}>{t.go}<span aria-hidden="true" className="arr">→</span><span className="sr-only"> : {f.title}</span></Link>
                </div>
                <div className="fam-img"><img src={f.image} width={900} height={600} alt="" aria-hidden="true" loading="lazy" decoding="async" /></div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SectorsCards({ l }: L) {
  const t = getDict(l).sectorsSection;
  return (
    <section className="sec tight" id="secteurs">
      <div className="w">
        <Reveal><h2 className="sec-title">{t.title}</h2></Reveal>
        <div className="sectors3">
          {sectors(l).map((s, i) => (
            <Reveal key={s.slug} delay={i * 70}>
              <Link className="sector" href={s.href}>
                <span className="ic-sq"><Icon d={s.icon} size={22} /></span>
                <span className="s-txt"><b>{s.title}</b><small>{s.text}</small></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const PILLAR_ICONS = [lu("file-text"), lu("shield-check"), lu("truck"), lu("headset")];

export function Pillars({ l }: L) {
  const d = getDict(l);
  return (
    <section className="pillars" aria-label={d.pillarsLabel}>
      <div className="w pillars-grid">
        {d.pillars.map(([t, p], i) => (
          <Reveal key={t} delay={i * 70}><div className="pillar"><span className="ic-sq"><Icon d={PILLAR_ICONS[i % PILLAR_ICONS.length]} size={22} /></span><b>{t}</b><p>{p}</p></div></Reveal>
        ))}
      </div>
    </section>
  );
}

export function AboutSection({ l, full = false }: L & { full?: boolean }) {
  const t = getDict(l).about;
  return (
    <section className={`sec${full ? " about-full" : ""}`} id="a-propos">
      <div className="w">
        <div className="about-grid">
          <Reveal>
            {!full && <p className="kick">{t.kicker}</p>}
            <h2>{t.title}</h2>
            <p>{fill(t.p1, { name: SITE.name })}</p>
            <p>{t.p2}</p>
            {!full && <Link className="btn ghost" href={localePath(l, "about")}>{t.more}</Link>}
          </Reveal>
          <Reveal delay={100} className="mv">
            <div className="mv-card"><h3>{t.missionTitle}</h3><p>{t.mission}</p></div>
            <div className="mv-card"><h3>{t.visionTitle}</h3><p>{t.vision}</p></div>
          </Reveal>
        </div>
        {full && (
          <>
            <Reveal><img className="about-photo" src="/images/photos/equipe-incubateur.webp" width={1344} height={756} alt={l === "fr" ? "Techniciens au travail dans un laboratoire équipé" : "Technicians working in an equipped laboratory"} loading="lazy" decoding="async" /></Reveal>
            <div className="spacer" />
            <SectionHead kicker={t.valuesKicker} title={t.valuesTitle} />
            <div className="grid4">
              {values(l).map((v, i) => (
                <Reveal key={v.title} delay={i * 70} className="card"><span className="ic-sq"><Icon d={v.icon} size={22} /></span><h3>{v.title}</h3><p>{v.text}</p></Reveal>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export function StatsBand({ l }: L) {
  const t = getDict(l).stats;
  return (
    <section className="stats" aria-labelledby="stats-title">
      <img className="stats-bg" src="/images/equipe-laboratoire.webp" width={1800} height={1013} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      <div className="w stats-in">
        <Reveal className="shead stats-head">
          <p className="kick">{t.kicker}</p>
          <h2 id="stats-title">{t.title}</h2>
        </Reveal>
        <dl className="stats-grid">
          {t.items.map((s, i) => (
            <Reveal key={s.label} delay={i * 70} className="stat">
              <dt><span className="stat-v">{s.value}</span><span className="stat-l">{s.label}</span></dt>
              <dd>{s.text}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

// Page « Équipements » ou « Consommables » : une carte par gamme.
const CONTAIN = new Set<string>(["protection-hygiene"]);
const REASS_ICONS = [
  "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5",
  "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5",
  "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h6",
  "M4 13v-1a8 8 0 0 1 16 0v1M4 13h3v5H5a1 1 0 0 1-1-1zM20 13h-3v5h2a1 1 0 0 0 1-1z",
];

export function EquipmentHero({ l, title, kicker, text, fkey = "equipment" }: L & { title: string; kicker: string; text: string; fkey?: "equipment" | "consumables" }) {
  const t = getDict(l).family;
  const c = fkey === "consumables";
  return (
    <section className="banner eq-hero">
      <div className="w eq-hero-in">
        <div>
          <p className="kick">{kicker}</p>
          <h1>{title}</h1>
          <p className="lead">{text}</p>
          <div className="cta">
            <a className="btn" href="#gammes">{c ? t.heroPrimaryC : t.heroPrimary}</a>
            <Link className="btn ghost" href={localePath(l, "contact", "?type=devis")}>{t.heroSecondary}</Link>
          </div>
        </div>
        <HeroImg hkey={c ? "consumables" : "equipment"} l={l} className="eq-hero-img" src={c ? "/images/equipements/hero-consommables.webp" : "/images/equipements/hero-equipements.webp"} width={1200} height={800} alt={c ? t.heroAltC : t.heroAlt} />
      </div>
    </section>
  );
}

export function FamilyDetail({ l, fkey }: L & { fkey: string }) {
  const t = getDict(l).family;
  const all = families(l);
  const f = all.find((x) => x.key === fkey)!;
  const others = all.filter((x) => x.key !== fkey);
  return (
    <section className="sec">
      <div className="w">
        <nav className="anchors" id="gammes" aria-label={t.anchorsLabel}>
          {f.subs.map((s) => <a key={s.slug} href={`#${s.slug}`}>{s.title}</a>)}
        </nav>
        <div className="subs">
          {f.subs.map((s, i) => (
            <Reveal key={s.slug} delay={(i % 2) * 70}>
              <article className="sub" id={s.slug}>
                {s.image && <img className={`sub-img${CONTAIN.has(s.slug) ? " contain" : ""}`} src={s.image} alt={s.imageAlt || ""} loading="lazy" decoding="async" width={1100} height={620} />}
                <div className="sub-body">
                <h2><span className="ic-sq"><Icon d={s.icon} size={22} /></span>{s.title}</h2>
                <p>{s.text}</p>
                <p className="sub-label">{t.itemsLabel}</p>
                <ul className="chips">{s.items.map((it) => <li key={it}>{it}</li>)}</ul>
                <Link className="more" href={localePath(l, "contact", `?type=devis&produit=${s.slug}`)}>{t.quote} <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
        <p className="note">{t.note}</p>
        <CatalogButton l={l} />
        {(
          <>
            <div className="spacer" />
            <h2 className="sec-title">{t.reassTitle}</h2>
            <ul className="reass">
              {(fkey === "equipment" ? t.reass : t.reassC).map((r, i) => (
                <li key={r.title}><span className="ic-sq"><Icon d={REASS_ICONS[i]} size={22} /></span><b>{r.title}</b><span>{r.text}</span></li>
              ))}
            </ul>
          </>
        )}
        <div className="spacer" />
        <h2 className="sec-title">{t.otherTitle}</h2>
        {others.map((o) => (
          <Link key={o.key} className="other-fam" href={o.href}>
            <span className="ic-sq"><Icon d={o.icon} size={22} /></span>
            <span><b>{o.title}</b><small>{o.text}</small></span>
            <span aria-hidden="true">→</span>
            <span className="sr-only">{t.otherGo}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// Page « Secteurs » : un bloc par secteur, avec renvoi vers les gammes concernées.
const SECTOR_PHOTOS: Record<string, { src: string; alt: { fr: string; en: string } }> = {
  recherche: { src: "/images/photos/microscope.webp", alt: { fr: "Chercheur observant un échantillon au microscope dans un laboratoire", en: "Researcher observing a sample under a microscope in a laboratory" } },
  industrie: { src: "/images/photos/technicien-analyse.webp", alt: { fr: "Technicien réalisant un contrôle qualité avec un instrument d'analyse", en: "Technician performing a quality control check with an analysis instrument" } },
  enseignement: { src: "/images/photos/microscope-verrerie.webp", alt: { fr: "Paillasse de travaux pratiques avec microscope et verrerie", en: "Practical-work bench with microscope and glassware" } },
};

export function SectorsHero({ l, title, kicker, text }: L & { title: string; kicker: string; text: string }) {
  const t = getDict(l);
  return (
    <section className="banner eq-hero">
      <div className="w eq-hero-in">
        <div>
          <p className="kick">{kicker}</p>
          <h1>{title}</h1>
          <p className="lead">{text}</p>
          <div className="cta">
            <a className="btn" href="#secteurs">{t.sectorsPage.heroPrimary}</a>
            <Link className="btn ghost" href={localePath(l, "contact", "?type=devis")}>{t.family.heroSecondary}</Link>
          </div>
        </div>
        <HeroImg hkey="sectors" l={l} className="eq-hero-img" src="/images/photos/secteurs-hero.webp" width={1200} height={729} alt={t.sectorsPage.heroAlt} />
      </div>
    </section>
  );
}

export function SectorsDetail({ l }: L) {
  const t = getDict(l).sectorsPage;
  return (
    <section className="sec">
      <div className="w sectors-detail" id="secteurs">
        {sectors(l).map((s, i) => (
          <Reveal key={s.slug} delay={i * 70}>
            <article className={`sector-big${SECTOR_PHOTOS[s.slug] ? " has-img" : ""}${i % 2 ? " flip" : ""}`} id={s.slug}>
              {SECTOR_PHOTOS[s.slug] && <img className="sector-img" src={SECTOR_PHOTOS[s.slug].src} alt={SECTOR_PHOTOS[s.slug].alt[l]} loading="lazy" decoding="async" width={1100} height={620} />}
              <div className="sector-body">
              <h2><span className="ic-sq"><Icon d={s.icon} size={24} /></span>{s.title}</h2>
              <p>{s.text}</p>
              <p className="sub-label">{t.ranges}</p>
              <ul className="chips links">{s.links.map((r) => <li key={r.slug}><Link href={r.href}>{r.title}</Link></li>)}</ul>
              <Link className="more" href={localePath(l, "contact")}>{t.discuss} <span aria-hidden="true">→</span></Link>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// Page « Rendez-vous » : formulaire + coordonnées et horaires.
export function AppointmentSection({ l }: L) {
  const d = getDict(l);
  const fr = getDict("fr");
  const a = d.appointment;
  const reasons = REASON_KEYS.map((key, i) => ({ key, value: fr.appointment.reasons[i], label: a.reasons[i] }));
  const modes = MODE_KEYS.map((key, i) => ({ key, value: fr.appointment.modes[i], label: a.modes[i] }));
  return (
    <section className="sec">
      <div className="w contact-grid">
        <Reveal className="formcard">
          <AppointmentForm l={l} t={d.form} a={a} reasons={reasons} modes={modes}
            slots={{ weekday: RDV.weekdaySlots, saturday: RDV.saturdaySlots, maxDays: RDV.maxDays }}
            contact={{ email: SITE.email, tel: `tel:${tel(SITE.phone)}`, wa: waLink(l) }} />
        </Reveal>
        <Reveal delay={100} className="infos">
          <div className="info-card dk">
            <h3>{a.hoursTitle}</h3>
            <ul>
              <li><Icon d={lu("clock")} size={20} /><span>{d.hours.split(" · ").map((h, i) => <span key={i} className="hl">{h}</span>)}</span></li>
              <li><Icon d={lu("map-pin")} size={20} /><span>{d.address}</span></li>
            </ul>
          </div>
          <div className="info-card fast">
            <h3>{a.helpTitle}</h3>
            <p>{a.helpText}</p>
            <a className="btn wa-btn" href={waLink(l)} target="_blank" rel="noopener noreferrer">{d.whatsapp.chat}</a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function ServicesSection({ l }: L) {
  const t = getDict(l).servicesSection;
  return (
    <section className="sec dark" id="services">
      <div className="w">
        <SectionHead kicker={t.kicker} title={t.title} text={t.text} />
        <div className="grid3c">
          {services(l).map((s, i) => (
            <Reveal key={s.title} delay={(i % 3) * 70} className="service">
              <span className="ic-sq light"><Icon d={s.icon} size={22} /></span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}


export function ContactSection({ l, heading = true }: L & { heading?: boolean }) {
  const d = getDict(l);
  const t = d.contactSection;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${SITE.lon - 0.02}%2C${SITE.lat - 0.012}%2C${SITE.lon + 0.02}%2C${SITE.lat + 0.012}&layer=mapnik&marker=${SITE.lat}%2C${SITE.lon}`;
  // value = titre français (reçu par l'équipe dans l'e-mail), label = titre affiché dans la langue du visiteur
  const ranges = allSubs(l).map((s) => ({ slug: s.slug, value: subFrTitle(s.slug), label: s.title }));
  return (
    <section className="sec" id="contact">
      <div className="w">
        {heading && <SectionHead kicker={t.kicker} title={t.title} text={t.text} />}
        <div className="contact-grid">
          <Reveal className="formcard"><ContactForm l={l} t={d.form} ranges={ranges} contact={{ email: SITE.email, tel: `tel:${tel(SITE.phone)}`, wa: waLink(l) }} /></Reveal>
          <Reveal delay={100} className="infos">
            <div className="info-card dk">
              <h3>{t.infoTitle}</h3>
              <ul>
                <li><Icon d={lu("map-pin")} size={20} /><span>{d.address}</span></li>
                <li><Icon d={lu("phone")} size={20} /><a href={`tel:${tel(SITE.phone)}`}>{SITE.phone}</a></li>
                <li><Icon d={lu("mail")} size={20} /><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
                <li><Icon d={lu("clock")} size={20} /><span>{d.hours.split(" · ").map((h, i) => <span key={i} className="hl">{h}</span>)}</span></li>
              </ul>
              <a className="btn wa-btn" href={waLink(l)} target="_blank" rel="noopener noreferrer">{d.whatsapp.chat}</a>
            </div>
            <div className="map">
              <iframe title={fill(t.mapTitle, { address: d.address })} src={mapSrc} loading="lazy" referrerPolicy="no-referrer" />
              <a className="map-open" href={`https://www.openstreetmap.org/?mlat=${SITE.lat}&mlon=${SITE.lon}#map=15/${SITE.lat}/${SITE.lon}`} target="_blank" rel="noopener noreferrer">{t.mapOpen} →</a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function LegalDoc({ l, kind }: L & { kind: "legal" | "privacy" }) {
  const d = getDict(l);
  const vars = {
    name: SITE.name, email: SITE.email, phone: SITE.phone,
    company: LEGAL.company, ninea: LEGAL.ninea, rccm: LEGAL.rccm, address: LEGAL.address, publisher: LEGAL.publisher,
    host: LEGAL.host, hostAddress: LEGAL.hostAddress, privacyEmail: LEGAL.privacyEmail, retention: LEGAL.retention,
  };
  return (
    <section className="sec">
      <div className="w">
        <div className="prose">
          {d.legalPages[kind].sections.map((s) => (
            <div key={s.h}>
              <h2>{s.h}</h2>
              {s.p.map((p) => <p key={p}>{fill(p, vars)}</p>)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
