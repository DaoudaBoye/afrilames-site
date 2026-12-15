import { SectorsPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "sectors");

export default function Page() {
  return <SectorsPage l="en" />;
}
