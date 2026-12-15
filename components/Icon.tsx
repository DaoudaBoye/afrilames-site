export default function Icon({ d, size = 28 }: { d: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  // Balisage Lucide (commence par "<") ou tracé simple (attribut d d'un path)
  if (d.startsWith("<")) return <svg {...common} dangerouslySetInnerHTML={{ __html: d }} />;
  return (
    <svg {...common}><path d={d} /></svg>
  );
}
