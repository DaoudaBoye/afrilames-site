import { LegalPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "legal");

export default function Page() {
  return <LegalPage l="en" kind="legal" />;
}
