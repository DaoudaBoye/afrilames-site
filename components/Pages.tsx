// Contenu des pages, partagé entre la version française (/) et anglaise (/en/).
import {
  AboutSection, AppointmentSection, EquipmentHero, SectorsHero, ContactSection, CtaBand, FamilyCards, FamilyDetail, Hero, LegalDoc, PageBanner,
  SectorsCards, SectorsDetail, ServicesSection, StatsBand,
} from "./Sections";
import { AnnouncementBanners } from "./Announcements";
import { EventArticle, EventArticleByQuery, EventsIndex, HomeUpdates, NewsArticle, NewsArticleByQuery, NewsIndex } from "./Content";
import { CatalogViewer, PartnersSection, PartnersStrip } from "./Partners";
import { seedContent } from "@/lib/content";
import { todayUTC } from "@/lib/content-model";
import { SITE } from "@/lib/site";
import { ROUTES, fill, type Locale } from "@/lib/i18n";
import AboutPageContent from "./About";
import { getDict } from "@/lib/dict";

const Ld = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;

type PageKey = "about" | "equipment" | "consumables" | "sectors" | "news" | "events" | "appointment" | "contact" | "legal" | "privacy" | "catalog";

const live = () => ({ seed: seedContent(), today: todayUTC() });

const banner = (l: Locale, k: PageKey) => {
  const b = getDict(l).pages[k];
  const d = getDict(l);
  const items = k === "contact" ? d.form.chips.map((text, i) => ({ text, icon: ["clock", "message-circle", "user-round"][i] }))
    : k === "appointment" ? d.appointment.steps.map((text) => ({ text })) : undefined;
  return <PageBanner kicker={b.kicker} title={fill(b.title, { name: SITE.name })} text={fill(b.text, { name: SITE.name })} items={items} numbered={k === "appointment"} />;
};

export function HomePage({ l }: { l: Locale }) {
  return (
    <>
      <Hero l={l} />
      <AnnouncementBanners items={seedContent().announcements} l={l} today={todayUTC()} t={getDict(l).announcements} />
      <FamilyCards l={l} />
      <SectorsCards l={l} />
      <HomeUpdates l={l} {...live()} />
      <PartnersStrip l={l} />
      <CtaBand l={l} />
    </>
  );
}

export function AboutPage({ l }: { l: Locale }) {
  return (
    <>
      <Ld data={{ "@context": "https://schema.org", "@type": "AboutPage", name: getDict(l).meta.about.title, url: SITE.url + ROUTES[l].about, inLanguage: l, about: { "@type": "Organization", name: SITE.name, alternateName: SITE.fullName, url: SITE.url } }} />
      <AboutPageContent l={l} />
    </>
  );
}

export function FamilyPage({ l, fkey }: { l: Locale; fkey: "equipment" | "consumables" }) {
  return (
    <>
      <EquipmentHero l={l} fkey={fkey} {...(({ kicker, title, text }) => ({ kicker, title, text }))(getDict(l).pages[fkey])} />
      <FamilyDetail l={l} fkey={fkey} />
      <CtaBand l={l} quoteOnly title={fkey === "equipment" ? getDict(l).family.finalTitle : getDict(l).family.finalTitleC} text={fkey === "equipment" ? getDict(l).family.finalText : getDict(l).family.finalTextC} />
    </>
  );
}

export function SectorsPage({ l }: { l: Locale }) {
  return (
    <>
      <SectorsHero l={l} {...(({ kicker, title, text }) => ({ kicker, title, text }))(getDict(l).pages.sectors)} />
      <SectorsDetail l={l} />
      <CtaBand l={l} quoteOnly title={getDict(l).sectorsPage.finalTitle} text={getDict(l).sectorsPage.finalText} />
    </>
  );
}

export function NewsPage({ l }: { l: Locale }) {
  return (
    <>
      {banner(l, "news")}
      <NewsIndex l={l} {...live()} />
    </>
  );
}

export function ContactPage({ l }: { l: Locale }) {
  return (
    <>
      {banner(l, "contact")}
      <ContactSection l={l} heading={false} />
    </>
  );
}

export function LegalPage({ l, kind }: { l: Locale; kind: "legal" | "privacy" }) {
  return (
    <>
      {banner(l, kind)}
      <LegalDoc l={l} kind={kind} />
    </>
  );
}

export function EventsPage({ l }: { l: Locale }) {
  return (
    <>
      {banner(l, "events")}
      <EventsIndex l={l} {...live()} />
    </>
  );
}

export function CatalogPage({ l }: { l: Locale }) {
  return (
    <>
      {banner(l, "catalog")}
      <CatalogViewer l={l} />
    </>
  );
}

export function AppointmentPage({ l }: { l: Locale }) {
  return (
    <>
      {banner(l, "appointment")}
      <AppointmentSection l={l} />
    </>
  );
}

export const NewsArticlePage = ({ l, slug }: { l: Locale; slug: string }) => <NewsArticle l={l} slug={slug} {...live()} />;
export const EventArticlePage = ({ l, slug }: { l: Locale; slug: string }) => <EventArticle l={l} slug={slug} {...live()} />;
export const NewsViewPage = ({ l }: { l: Locale }) => <NewsArticleByQuery l={l} {...live()} />;
export const EventViewPage = ({ l }: { l: Locale }) => <EventArticleByQuery l={l} {...live()} />;
