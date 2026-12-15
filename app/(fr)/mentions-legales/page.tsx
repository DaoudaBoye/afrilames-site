import { LegalPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "legal");

export default function Page() {
  return <LegalPage l="fr" kind="legal" />;
}
