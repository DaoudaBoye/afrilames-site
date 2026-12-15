import { EventViewPage } from "@/components/Pages";

// Page unique qui affiche un événement créé après le build : …/evenement/?s=mon-evenement
export const metadata = { robots: { index: false } };
export default function Page() {
  return <EventViewPage l="fr" />;
}
