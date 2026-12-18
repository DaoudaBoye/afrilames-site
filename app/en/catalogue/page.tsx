import { CatalogPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = { ...pageMetadata("en", "catalog"), robots: { index: false, follow: true } };

export default function Page() {
  return <CatalogPage l="en" />;
}
