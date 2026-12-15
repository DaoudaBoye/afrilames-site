import { NewsArticlePage } from "@/components/Pages";
import { allNews } from "@/lib/content";
import { newsMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return allNews().map((x) => ({ slug: x.slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }) {
  return newsMetadata("fr", params.slug);
}

export default function Page({ params }: { params: { slug: string } }) {
  return <NewsArticlePage l="fr" slug={params.slug} />;
}
