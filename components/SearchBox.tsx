"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { SearchItem } from "@/lib/site";

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Labels = { placeholder: string; label: string; empty: string; types: Record<SearchItem["type"], string> };

// Recherche instantanée dans les familles, gammes, produits et secteurs (aucun serveur nécessaire).
export default function SearchBox({ items, t }: { items: SearchItem[]; t: Labels }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const router = useRouter();
  const box = useRef<HTMLFormElement>(null);
  const id = useId();
  const index = useMemo(() => items.map((i) => ({ ...i, n: norm(i.label) })), [items]);

  const results = useMemo(() => {
    const n = norm(q.trim());
    if (n.length < 2) return [];
    const first: typeof index = [];
    const rest: typeof index = [];
    for (const i of index) {
      const p = i.n.indexOf(n);
      if (p === 0 || i.n.includes(" " + n)) first.push(i);
      else if (p > 0) rest.push(i);
    }
    return [...first, ...rest].slice(0, 8);
  }, [q, index]);

  useEffect(() => { setActive(0); }, [q]);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, []);

  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  const showList = open && q.trim().length >= 2;

  return (
    <form ref={box} className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (results[active]) go(results[active].href); }}>
      <svg className="search-ic" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-5-5" /></svg>
      <input
        type="search" value={q} placeholder={t.placeholder} aria-label={t.label} autoComplete="off"
        role="combobox" aria-expanded={showList} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${id}-${active}` : undefined}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") { setOpen(false); }
          else if (e.key === "ArrowDown" && results.length) { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
          else if (e.key === "ArrowUp" && results.length) { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length); }
        }}
      />
      {showList && (
        <ul className="sr" id={`${id}-list`} role="listbox" aria-label={t.label}>
          {results.length === 0 && <li className="sr-empty">{t.empty}</li>}
          {results.map((r, i) => (
            <li key={r.href + r.label} id={`${id}-${i}`} role="option" aria-selected={i === active}>
              <Link href={r.href} onClick={() => { setOpen(false); setQ(""); }}>
                <span>{r.label}</span>
                <small>{r.group || t.types[r.type]}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
