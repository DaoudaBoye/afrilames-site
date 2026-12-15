import { NewsPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "news");

export default function Page() {
  return <NewsPage l="en" />;
}
