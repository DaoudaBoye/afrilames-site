import { EventsPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "events");

export default function Page() {
  return <EventsPage l="en" />;
}
