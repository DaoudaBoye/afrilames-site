import { LegalPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "privacy");

export default function Page() {
  return <LegalPage l="fr" kind="privacy" />;
}
