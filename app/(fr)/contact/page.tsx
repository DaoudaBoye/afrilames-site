import { ContactPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "contact");

export default function Page() {
  return <ContactPage l="fr" />;
}
