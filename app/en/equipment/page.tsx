import { FamilyPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "equipment");

export default function Page() {
  return <FamilyPage l="en" fkey="equipment" />;
}
