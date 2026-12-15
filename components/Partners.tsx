"use client";
// Marques partenaires et catalogue PDF : valeurs de lib/site.ts, remplacées par celles de l'administration si elle en a publié.
import Link from "next/link";
import Reveal from "./Reveal";
import { useLive } from "./LiveProvider";
import { CATALOG_PDF, PARTNER_BRANDS } from "@/lib/site";
import { ROUTES, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";
import type { PartnerInfo } from "@/lib/content-model";

function Brand({ name, logo, info, l, withText }: { name: string; logo?: string; info?: PartnerInfo; l: Locale; withText?: boolean }) {
  const face = logo ? <img src={logo} alt={name} loading="lazy" decoding="async" /> : <span className="pname">{name}</span>;
  const text = withText ? info?.[l] : "";
  const body = <>{face}{text && <small className="pdesc">{text}</small>}</>;
  return info?.url ? <a className="pface" href={info.url} target="_blank" rel="noopener noreferrer" aria-label={`${name} (${l === "fr" ? "site externe" : "external site"})`}>{body}</a> : <span className="pface">{body}</span>;
}

function usePartners() {
  const { content } = useLive();
  const info = (content?.partnerInfo ?? {}) as Record<string, PartnerInfo>;
  const all = content ? content.partners : PARTNER_BRANDS;
  // Les partenaires masqués dans l'administration ne s'affichent nulle part.
  return { brands: all.filter((b) => !info[b]?.hidden), logos: (content?.partnerLogos ?? {}) as Record<string, string>, info, catalog: content ? content.catalogPdf : CATALOG_PDF };
}

export function PartnersSection({ l, title, text }: { l: Locale; title?: string; text?: string }) {
  const t = getDict(l).partnersSection;
  const { brands, logos, info } = usePartners();
  if (!brands.length) return null;
  return (
    <section className="sec" id="partenaires">
      <div className="w">
        <Reveal className="shead center">
          {!title && <p className="kick">{t.kicker}</p>}
          <h2>{title ?? t.title}</h2>
          <p className="lead">{text ?? t.text}</p>
        </Reveal>
        <div className="partners">
          {brands.map((p, i) => <Reveal key={p} delay={(i % 6) * 50} className={`partner pbrand${logos[p] ? " has-logo" : ""}${info[p]?.[l] ? " has-desc" : ""}`}><Brand name={p} logo={logos[p]} info={info[p]} l={l} withText /></Reveal>)}
        </div>
      </div>
    </section>
  );
}

/** Bande de partenaires pour l'accueil (visible seulement si l'administration en a publié). */
export function PartnersStrip({ l }: { l: Locale }) {
  const t = getDict(l).partnersSection;
  const { brands, logos, info } = usePartners();
  if (!brands.length) return null;
  return (
    <section className="sec tight pstrip" aria-label={t.kicker}>
      <div className="w">
        <p className="kick center">{t.kicker}</p>
        <div className="partners">
          {brands.map((p) => <span key={p} className={`partner pbrand${logos[p] ? " has-logo" : ""}`}><Brand name={p} logo={logos[p]} info={info[p]} l={l} /></span>)}
        </div>
        {brands.some((p) => info[p]?.url || info[p]?.fr || info[p]?.en) && <p className="pstrip-more"><Link href={`${ROUTES[l].about}#partenaires`}>{getDict(l).footer.partners} →</Link></p>}
      </div>
    </section>
  );
}

export function CatalogButton({ l }: { l: Locale }) {
  const { catalog } = usePartners();
  if (!catalog) return null;
  return <p><a className="btn ghost" href={catalog} download>{getDict(l).family.catalog}</a></p>;
}

export function FooterPartnersLink({ l }: { l: Locale }) {
  const { brands } = usePartners();
  if (!brands.length) return null;
  return <Link href={`${ROUTES[l].about}#partenaires`}>{getDict(l).footer.partners}</Link>;
}
