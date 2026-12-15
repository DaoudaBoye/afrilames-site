import { EventArticlePage } from "@/components/Pages";
import { allEvents } from "@/lib/content";
import { eventMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return allEvents().map((x) => ({ slug: x.slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }) {
  return eventMetadata("en", params.slug);
}

export default function Page({ params }: { params: { slug: string } }) {
  return <EventArticlePage l="en" slug={params.slug} />;
}
