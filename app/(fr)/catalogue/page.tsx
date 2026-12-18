import { CatalogPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = { ...pageMetadata("fr", "catalog"), robots: { index: false, follow: true } };

export default function Page() {
  return <CatalogPage l="fr" />;
}
