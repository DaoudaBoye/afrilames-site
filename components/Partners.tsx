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
  const shown = all.filter((b) => !info[b]?.hidden);
  return { brands: shown.filter((b) => info[b]?.group !== "logistics"), logistics: shown.filter((b) => info[b]?.group === "logistics"), logos: (content?.partnerLogos ?? {}) as Record<string, string>, info, catalog: content ? content.catalogPdf : CATALOG_PDF };
}

export function PartnersSection({ l, title, text }: { l: Locale; title?: string; text?: string }) {
  const t = getDict(l).partnersSection;
  const { brands: all, logistics, logos, info } = usePartners();
  if (!all.length && !logistics.length) return null;
  // Les marques avec logo d'abord, celles en texte seul à la fin de la grille.
  const brands = [...all.filter((p) => logos[p]), ...all.filter((p) => !logos[p])];
  return (
    <section className="sec" id="partenaires">
      <div className="w">
        {brands.length > 0 && (<>
          <Reveal className="shead center">
            {!title && <p className="kick">{t.kicker}</p>}
            <h2>{title ?? t.title}</h2>
            <p className="lead">{text ?? t.text}</p>
          </Reveal>
          <div className="partners">
            {brands.map((p, i) => <Reveal key={p} delay={(i % 6) * 50} className={`partner pbrand${logos[p] ? " has-logo" : ""}${info[p]?.[l] ? " has-desc" : ""}`}><Brand name={p} logo={logos[p]} info={info[p]} l={l} withText /></Reveal>)}
          </div>
        </>)}
        {logistics.length > 0 && (
          <div className="plog" id="logistique">
            <Reveal className="shead center">
              <h3>{t.logisticsTitle}</h3>
              <p className="lead">{t.logisticsText}</p>
            </Reveal>
            <div className="partners">
              {logistics.map((p) => <span key={p} className={`partner pbrand${logos[p] ? " has-logo" : ""}`}><Brand name={p} logo={logos[p]} info={info[p]} l={l} /></span>)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Bande de partenaires pour l'accueil (visible seulement si l'administration en a publié). */
const STRIP_MAX = 12;
export function PartnersStrip({ l }: { l: Locale }) {
  const t = getDict(l).partnersSection;
  const { brands, logistics, logos, info } = usePartners();
  if (!brands.length) return null;
  const total = brands.length + logistics.length;
  // Sur l'accueil, les marques avec logo passent d'abord : un nom en texte seul gâcherait la bande.
  const list = [...brands.filter((p) => logos[p]), ...brands.filter((p) => !logos[p])].slice(0, STRIP_MAX);
  const more = total > list.length || brands.some((p) => info[p]?.url || info[p]?.fr || info[p]?.en);
  return (
    <section className="sec tight pstrip" aria-label={t.kicker}>
      <div className="w">
        <p className="kick center">{t.kicker}</p>
        <div className="partners">
          {list.map((p) => <span key={p} className={`partner pbrand${logos[p] ? " has-logo" : ""}`}><Brand name={p} logo={logos[p]} info={info[p]} l={l} /></span>)}
        </div>
        {more && <p className="pstrip-more"><Link href={`${ROUTES[l].about}#partenaires`}>{total > list.length ? `${t.seeAll} (${total})` : getDict(l).footer.partners} →</Link></p>}
      </div>
    </section>
  );
}

export function CatalogButton({ l }: { l: Locale }) {
  const { catalog } = usePartners();
  if (!catalog) return null;
  const f = getDict(l).family;
  return (
    <p className="cat-btns">
      <Link className="btn ghost" href={ROUTES[l].catalog}>{f.catalogView}</Link>
    </p>
  );
}

/** Page « Catalogue » : PDF affiché sur ordinateur, boutons d'ouverture sur téléphone (les PDF s'affichent mal dans une page mobile). */
export function CatalogViewer({ l }: { l: Locale }) {
  const { content, ready } = useLive();
  const t = getDict(l).catalogPage;
  const pdf = content ? content.catalogPdf : CATALOG_PDF;
  if (!ready && !pdf) return <section className="sec"><div className="w"><p className="muted" aria-live="polite">…</p></div></section>;
  if (!pdf) {
    return (
      <section className="sec">
        <div className="w">
          <div className="cat-empty"><h2>{t.emptyTitle}</h2><p>{t.emptyText}</p><Link className="btn" href={ROUTES[l].contact}>{t.contact}</Link></div>
        </div>
      </section>
    );
  }
  return (
    <section className="sec catpage">
      <div className="w">
        <div className="cat-bar">
          <a className="btn ghost" href={pdf} target="_blank" rel="noopener noreferrer">{t.open}</a>
          <a className="btn ghost" href={pdf} download>{t.download}</a>
          <Link className="btn cat-quote" href={`${ROUTES[l].contact}?type=devis`}>{t.quote}</Link>
        </div>
        <object className="cat-obj" data={`${pdf}#view=FitH`} type="application/pdf" aria-label={getDict(l).pages.catalog.title}>
          <p>{t.fallback} <a href={pdf} target="_blank" rel="noopener noreferrer">{t.open}</a></p>
        </object>
        <div className="cat-mobile">
          <h2>{t.mobileTitle}</h2>
          <p>{t.mobileText}</p>
        </div>
        <p className="note">{t.note}</p>
      </div>
    </section>
  );
}

export function FooterPartnersLink({ l }: { l: Locale }) {
  const { brands } = usePartners();
  if (!brands.length) return null;
  return <Link href={`${ROUTES[l].about}#partenaires`}>{getDict(l).footer.partners}</Link>;
}
