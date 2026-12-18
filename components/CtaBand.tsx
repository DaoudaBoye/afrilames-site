import Link from "next/link";
import { localePath, type Locale } from "@/lib/i18n";
import { getDict } from "@/lib/dict";

export function CtaBand({ l, title, text, quoteOnly, contactOnly }: { l: Locale; title?: string; text?: string; quoteOnly?: boolean; contactOnly?: boolean }) {
  const d = getDict(l);
  return (
    <section className="ctaband">
      <div className="w ctaband-in">
        <div>
          <h2>{title ?? d.cta.title}</h2>
          <p>{text ?? d.cta.text}</p>
        </div>
        <div className="cta">
          <Link className="btn" href={localePath(l, "contact", "?type=devis")}>{d.header.quote}</Link>
          {contactOnly && <Link className="btn ghost" href={localePath(l, "contact")}>{d.aboutPage.ctaContact}</Link>}
          {!quoteOnly && !contactOnly && <Link className="btn ghost" href={localePath(l, "appointment")}>{d.header.appointment}</Link>}
        </div>
      </div>
    </section>
  );
}
