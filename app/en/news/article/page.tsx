import { NewsViewPage } from "@/components/Pages";

// Page unique qui affiche une actualité créée après le build : …/article/?s=mon-article
export const metadata = { robots: { index: false } };
export default function Page() {
  return <NewsViewPage l="en" />;
}
