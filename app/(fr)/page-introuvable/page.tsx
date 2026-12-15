import Link from "next/link";
import type { Metadata } from "next";
import { getDict } from "@/lib/dict";
import { ROUTES } from "@/lib/i18n";

// Page affichée pour toute adresse inconnue : après le build, scripts/post-build.mjs la copie en 404.html.
export const metadata: Metadata = { title: "Page introuvable", robots: { index: false, follow: false } };

export default function NotFoundPage() {
  const t = getDict("fr").notFound;
  return (
    <section className="banner">
      <div className="w">
        <p className="kick">404</p>
        <h1>{t.title}</h1>
        <p className="lead">{t.text}</p>
        <div className="cta">
          <Link className="btn" href={ROUTES.fr.home}>{t.home}</Link>
          <Link className="btn ghost" href={ROUTES.fr.equipment}>{t.products}</Link>
          <Link className="btn ghost" href={ROUTES.fr.contact}>{t.contact}</Link>
        </div>
      </div>
    </section>
  );
}
