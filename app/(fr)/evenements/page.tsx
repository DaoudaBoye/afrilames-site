import { EventsPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "events");

export default function Page() {
  return <EventsPage l="fr" />;
}
