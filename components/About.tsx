import { lu } from "@/lib/lucide";
// Page « À propos » : 8 sections institutionnelles (hero, qui sommes-nous, mission/vision, expertise, secteurs, atouts, qualité, appel à l'action).
// Aucun chiffre, client, marque, certification ou implantation n'est affiché : seuls les éléments communiqués par l'entreprise.
import Link from "next/link";
import HeroImg from "./HeroImg";
import Icon from "./Icon";
import Reveal from "./Reveal";
import { SectionHead } from "./Sections";
import { CtaBand } from "./CtaBand";
import { PartnersSection } from "./Partners";
import { SITE } from "@/lib/site";
import { localePath, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";

type L = { l: Locale };

// Icônes fines (tracé 24×24, même style que le reste du site)
const IC = {
  target: lu("target"),
  eye: lu("eye"),
  equip: lu("microscope"),
  flask: lu("flask-conical"),
  box: lu("package"),
  cross: lu("cross"),
  chat: lu("message-circle"),
  wrench: lu("wrench"),
  atom: lu("atom"),
  factory: lu("factory"),
  school: lu("school"),
  check: lu("clipboard-check"),
  star: lu("star"),
  layers: lu("layers"),
  quote: lu("file-text"),
  truck: lu("truck"),
  shield: lu("shield-check"),
  users: lu("users"),
};
const EXP_ICONS = [IC.equip, IC.flask, IC.cross, IC.chat];
const WHY_ICONS = [IC.shield, IC.chat, IC.layers, IC.truck];
const Arrow = () => <span aria-hidden="true">→</span>;

export default function AboutPageContent({ l }: L) {
  const t = getDict(l).aboutPage;
  const equip = localePath(l, "equipment");
  const cons = localePath(l, "consumables");
  const sectors = localePath(l, "sectors");
  const contact = localePath(l, "contact");
  const expLinks = [equip, cons, sectors, contact];
  return (
    <>
      {/* 1. Hero */}
      <section className="banner eq-hero ab-hero">
        <div className="w eq-hero-in">
          <div>
            <p className="kick">{t.heroKicker}</p>
            <h1>{t.heroTitle}</h1>
            <p className="lead">{t.heroText}</p>
            <div className="cta">
              <Link className="btn" href={equip}>{t.heroPrimary}</Link>
              <Link className="btn ghost" href={localePath(l, "contact", "?type=devis")}>{t.heroSecondary}</Link>
            </div>
          </div>
          <HeroImg hkey="about" l={l} className="eq-hero-img" src="/images/photos/analyseur-hematologie.webp" width={1344} height={756} alt={t.heroAlt} />
        </div>
      </section>

      {/* 2. Qui sommes-nous */}
      <section className="sec ab-who-sec" id="qui-sommes-nous">
        <div className="w ab-who">
          <Reveal>
            <p className="kick">{t.whoKicker}</p>
            <h2>{t.whoTitle}</h2>
            <p>{t.whoP1}</p>
            <p>{t.whoP2}</p>
            <div className="ab-mvs">
              <div><b>{getDict(l).about.missionTitle}</b><p>{getDict(l).about.mission}</p></div>
              <div><b>{getDict(l).about.visionTitle}</b><p>{getDict(l).about.vision}</p></div>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <img className="ab-img" src="/images/photos/equipe-incubateur.webp" width={1344} height={756} alt={t.whoAlt} loading="lazy" decoding="async" />
          </Reveal>
        </div>
      </section>

      {/* 3. Domaines d'expertise */}
      <section className="sec" id="expertise">
        <div className="w">
          <SectionHead kicker={t.expKicker} title={t.expTitle} text={t.expText} />
          <div className="ab-grid3">
            {t.exp.map((e, i) => (
              <Reveal key={e.title} delay={(i % 3) * 70} className="ab-card">
                <span className="ic-sq"><Icon d={EXP_ICONS[i]} size={22} /></span>
                <h3>{e.title}</h3>
                <p>{e.text}</p>
                <Link className="more" href={expLinks[i]}>{t.expMore} <Arrow /></Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Pourquoi choisir AFRILAMES (inclut l'engagement qualité) */}
      <section className="sec dark" id="atouts">
        <div className="w">
          <SectionHead kicker={t.whyKicker} title={t.whyTitle} text={t.whyText} />
          <div className="grid4">
            {t.why.map((w, i) => (
              <Reveal key={w.title} delay={(i % 3) * 70} className="service">
                <span className="ic-sq light"><Icon d={WHY_ICONS[i]} size={22} /></span>
                <h3>{w.title}</h3>
                <p>{w.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <PartnersSection l={l} title={t.partnersTitle} text={t.partnersText} />

      {/* 5. Appel à l'action */}
      <CtaBand l={l} title={t.ctaTitle} text={t.ctaText} contactOnly />
    </>
  );
}
