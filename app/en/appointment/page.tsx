import { AppointmentPage } from "@/components/Pages";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("en", "appointment");

export default function Page() {
  return <AppointmentPage l="en" />;
}
