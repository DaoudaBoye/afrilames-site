import { NewsPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "news");

export default function Page() {
  return <NewsPage l="fr" />;
}
