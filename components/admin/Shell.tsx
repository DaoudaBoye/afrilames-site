"use client";
// Éléments de l'en-tête de l'administration : fil d'Ariane, notifications, menu du profil.
import { useEffect, useRef, useState } from "react";
import { Ic } from "./ui";

function useOutside(close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [close]);
  return ref;
}

export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="ad-crumb" aria-label="Fil d'Ariane">
      {items.map((it, i) => (
        <span key={i} className="ad-crumb-i">
          {i > 0 && <Ic n="chevr" size={14} />}
          {it.to && i < items.length - 1 ? <a href={`#${it.to}`}>{it.label}</a> : <b aria-current={i === items.length - 1 ? "page" : undefined}>{it.label}</b>}
        </span>
      ))}
    </nav>
  );
}

export type Notice = { id: string; text: string; sub?: string; to: string; kind: "warn" | "info" };

export function NotifMenu({ items, go }: { items: Notice[]; go: (r: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false));
  return (
    <div className="ad-dd" ref={ref}>
      <button type="button" className="ad-iconbtn" aria-label={items.length ? `${items.length} notification(s)` : "Notifications"} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Ic n="bell" size={19} />{items.length > 0 && <span className="ad-badge-n">{items.length}</span>}
      </button>
      {open && (
        <div className="ad-dd-panel notif" role="menu">
          <div className="ad-dd-h"><b>Notifications</b><span>{items.length ? `${items.length} à voir` : "Tout est à jour"}</span></div>
          {items.length === 0 ? <p className="ad-dd-empty"><Ic n="check" size={18} />Rien à signaler pour le moment.</p> : (
            <ul>
              {items.map((n) => (
                <li key={n.id}><button type="button" role="menuitem" onClick={() => { setOpen(false); go(n.to); }}>
                  <span className={`ad-dot ${n.kind}`}><Ic n={n.kind === "warn" ? "warn" : "info"} size={15} /></span>
                  <span><b>{n.text}</b>{n.sub && <small>{n.sub}</small>}</span>
                </button></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function ProfileMenu({ go, onLogout }: { go: (r: string) => void; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false));
  return (
    <div className="ad-dd" ref={ref}>
      <button type="button" className="ad-user" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="ad-avatar"><Ic n="user" size={16} /></span><span className="ad-user-n">Admin AFRILAMES</span><Ic n="chevd" size={15} />
      </button>
      {open && (
        <div className="ad-dd-panel prof" role="menu">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); go("/account"); }}><Ic n="lock" size={16} />Compte et mot de passe</button>
          <a role="menuitem" href="/" target="_blank" rel="noopener"><Ic n="globe" size={16} />Voir le site public</a>
          <div className="ad-dd-sep" />
          <button type="button" role="menuitem" className="danger" onClick={() => { setOpen(false); onLogout(); }}><Ic n="out" size={16} />Se déconnecter</button>
        </div>
      )}
    </div>
  );
}
