import RootShell from "@/components/RootShell";
import { rootMetadata, viewport as vp } from "@/lib/seo";

export const metadata = rootMetadata("fr");
export const viewport = vp;

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootShell l="fr">{children}</RootShell>;
}
