import { HomePage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "home");

export default function Page() {
  return <HomePage l="fr" />;
}
