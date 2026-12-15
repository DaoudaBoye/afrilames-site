import { FamilyPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "consumables");

export default function Page() {
  return <FamilyPage l="fr" fkey="consumables" />;
}
