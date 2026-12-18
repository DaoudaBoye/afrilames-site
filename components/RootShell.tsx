import "@fontsource-variable/inter";
import "@/app/globals.css";
import Header from "./Header";
import Footer from "./Footer";
import WhatsAppButton from "./WhatsAppButton";
import { SITE, searchItems, tel } from "@/lib/site";
import { seedContent, seedSearchItems } from "@/lib/content";
import { todayUTC } from "@/lib/content-model";
import { LiveProvider } from "./LiveProvider";
import { AnnouncementBar, AnnouncementPopup } from "./Announcements";
import { siteDescription } from "@/lib/seo";
import { getDict } from "@/lib/dict";
import type { Locale } from "@/lib/i18n";

// Structure commune des deux langues : <html lang>, en-tête, contenu, pied de page.
export default function RootShell({ l, children }: { l: Locale; children: React.ReactNode }) {
  const d = getDict(l);
  const seed = seedContent();
  const today = todayUTC();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: SITE.name,
    alternateName: SITE.fullName,
    description: siteDescription(l),
    url: SITE.url,
    email: SITE.email,
    telephone: tel(SITE.phone),
    address: { "@type": "PostalAddress", addressLocality: "Nantes", addressCountry: "FR" },
    geo: { "@type": "GeoCoordinates", latitude: SITE.lat, longitude: SITE.lon },
  };
  return (
    <html lang={d.htmlLang}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <LiveProvider>
        <a className="skip" href="#main">{d.skip}</a>
        <AnnouncementBar items={seed.announcements} l={l} today={today} t={d.announcements} />
        <Header l={l} t={d.header} tagline={d.tagline} searchItems={[...searchItems(l), ...seedSearchItems(l)]} />
        <main id="main">{children}</main>
        <Footer l={l} />
        <AnnouncementPopup items={seed.announcements} l={l} today={today} t={d.announcements} />
        <WhatsAppButton l={l} />
        </LiveProvider>
      </body>
    </html>
  );
}
