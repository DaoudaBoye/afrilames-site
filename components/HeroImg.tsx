"use client";
// Image d'en-tête : image d'origine du site, remplacée par celle choisie dans l'administration si elle existe.
import { useLive } from "./LiveProvider";
import type { HeroKey } from "@/lib/content-model";
import type { Locale } from "@/lib/i18n";

export default function HeroImg({ hkey, l, src, alt, className, width, height }: { hkey: HeroKey; l: Locale; src: string; alt: string; className: string; width: number; height: number }) {
  const { content } = useLive();
  const o = content?.heroes?.[hkey];
  const custom = !!o?.image;
  return (
    <img
      key={custom ? o!.image : src}
      className={className + (custom ? " hero-custom" : "")}
      src={custom ? o!.image : src}
      width={width} height={height}
      alt={custom ? (o!.alt?.[l] || alt) : alt}
      style={custom && o!.focus ? { objectPosition: o!.focus } : undefined}
      fetchPriority="high" decoding="async"
    />
  );
}
