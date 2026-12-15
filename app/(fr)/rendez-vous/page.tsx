import { AppointmentPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("fr", "appointment");

export default function Page() {
  return <AppointmentPage l="fr" />;
}
