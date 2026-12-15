import { FamilyPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "equipment");

export default function Page() {
  return <FamilyPage l="fr" fkey="equipment" />;
}
