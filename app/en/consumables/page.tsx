import { FamilyPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "consumables");

export default function Page() {
  return <FamilyPage l="en" fkey="consumables" />;
}
