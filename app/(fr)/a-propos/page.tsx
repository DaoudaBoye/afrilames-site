import { AboutPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "about");

export default function Page() {
  return <AboutPage l="fr" />;
}
