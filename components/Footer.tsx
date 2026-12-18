import Link from "next/link";
import { SITE, families, tel } from "@/lib/site";
import { FooterPartnersLink } from "./Partners";
import { ROUTES, localePath, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import Logo from "./Logo";
import Year from "./Year";

type NavKey = "home" | "about" | "equipment" | "consumables" | "sectors" | "news" | "events" | "contact";
const NAV_KEYS: NavKey[] = ["home", "about", "equipment", "consumables", "sectors", "news", "events", "contact"];

const P = {
  pin: "M12 21s-7-6.200-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  phone: "M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
};
const Ic = ({ d }: { d: string }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export default function Footer({ l }: { l: Locale }) {
  const d = getDict(l);
  const t = d.footer;
  const n = d.header.nav;
  const R = ROUTES[l];
  const fam = families(l);
  return (
    <footer className="site-footer">
      <div className="w ft">
        <div className="ft-about">
          <div className="ft-brand"><Logo height={52} white /><span className="sr-only">{SITE.name} – {d.tagline}</span></div>
          <p>{t.blurb}</p>
        </div>
        <nav className="ft-col" aria-label={t.productsLabel}>
          <h3>{t.prodTitle}</h3>
          <div className="ft-links">
            {fam.map((f, i) => <Link key={f.key} href={f.href}>{i === 0 ? n.equipment : i === 1 ? n.consumables : f.title}</Link>)}
            <Link href={R.sectors}>{n.sectors}</Link>
          </div>
        </nav>
        <nav className="ft-col" aria-label={t.navLabel}>
          <h3>{t.aboutTitle}</h3>
          <div className="ft-links">
            <Link href={R.about}>{n.about}</Link>
            <Link href={R.news}>{n.news}</Link>
            <Link href={R.events}>{n.events}</Link>
            <FooterPartnersLink l={l} />
          </div>
        </nav>
        <nav className="ft-col" aria-label={t.contactTitle}>
          <h3>{t.helpTitle}</h3>
          <div className="ft-links">
            <Link href={R.contact}>{n.contact}</Link>
            <Link href={R.appointment}>{d.header.appointment}</Link>
            <Link href={R.legal}>{t.legal}</Link>
            <Link href={R.privacy}>{t.privacy}</Link>
          </div>
        </nav>
      </div>
      <div className="w">
        <ul className="ft-contact" aria-label={t.contactTitle}>
          <li><span className="ft-ic"><Ic d={P.phone} /></span><span className="ft-ct"><small>{l === "fr" ? "Téléphone" : "Phone"}</small><a href={`tel:${tel(SITE.phone)}`}>{SITE.phone}</a></span></li>
          <li><span className="ft-ic"><Ic d={P.mail} /></span><span className="ft-ct"><small>{l === "fr" ? "E-mail" : "Email"}</small><a href={`mailto:${SITE.email}`}>{SITE.email}</a></span></li>
          <li><span className="ft-ic"><Ic d={P.pin} /></span><span className="ft-ct"><small>{l === "fr" ? "Adresse" : "Address"}</small><span>{d.address}</span></span></li>
        </ul>
      </div>
      <div className="ft-bar">
        <div className="w ft-bar-in">
          <p>© <Year initial={new Date().getFullYear()} /> {SITE.name}. {t.rights}<span className="ft-sep" aria-hidden="true"> | </span><span className="ft-slogan">{t.slogan}</span></p>
        </div>
      </div>
    </footer>
  );
}
