"use client";
import { useEffect, useState } from "react";

// L'année est calculée au build ; elle se met à jour dans le navigateur pour ne jamais rester figée.
export default function Year({ initial }: { initial: number }) {
  const [y, setY] = useState(initial);
  useEffect(() => { setY(new Date().getFullYear()); }, []);
  return <>{y}</>;
}
