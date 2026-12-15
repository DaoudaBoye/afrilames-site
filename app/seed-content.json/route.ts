import { seedContent } from "@/lib/content";

// Contenu de départ (fichiers content/) : point de départ de l'administration tant que rien n'a été publié.
export const dynamic = "force-static";
export function GET() {
  return Response.json(seedContent());
}
