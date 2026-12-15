import type { Metadata } from "next";
import "../globals.css";
import "./admin.css";

export const metadata: Metadata = { title: "Administration — AFRILAMES", robots: { index: false, follow: false } };

// Layout autonome : l'administration n'utilise ni l'en-tête ni le pied de page du site public.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="ad-body">{children}</body>
    </html>
  );
}
