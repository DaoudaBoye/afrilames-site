"use client";
// Briques d'interface de l'administration : icônes, boutons, champs, messages, confirmations.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const ICONS: Record<string, string> = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  news: "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5",
  event: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 3v4M8 3v4M3 11h18",
  megaphone: "M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14",
  handshake: "M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.500-7 10-7 10z",
  image: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8.500 10a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM21 16l-5-5-8 8",
  clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  plus: "M12 5v14M5 12h14",
  edit: "M4 20h4l10-10-4-4L4 16zM13 7l4 4",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  copy: "M9 9h10v11H9zM5 15V4h10",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  back: "M15 5l-7 7 7 7",
  check: "M5 13l4 4L19 7",
  x: "M6 6l12 12M18 6L6 18",
  up: "M12 19V5M6 11l6-6 6 6",
  down: "M12 5v14M6 13l6 6 6-6",
  out: "M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M16 8l4 4-4 4M20 12H9",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  file: "M7 3h7l5 5v13H7zM14 3v5h5",
  video: "M4 6h11a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM16 10l5-3v10l-5-3",
  save: "M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6",
  lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3",
  star: "M12 3l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.600 6.600 19.500l1.200-6L3.300 9.300l6.100-.7z",
  warn: "M12 4l9 16H3zM12 10v4M12 17v.5",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.5",
  restore: "M4 12a8 8 0 1 0 3-6.200M4 4v5h5",
  link: "M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1",
  menu: "M4 6h16M4 12h16M4 18h16",
  eyeoff: "M3 3l18 18M10.600 6.100A9.800 9.800 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.200 3.800M6.400 6.500A17 17 0 0 0 2 12s4 7 10 7a9.700 9.700 0 0 0 4-.9M9.900 9.900a3 3 0 0 0 4.200 4.200",
  shield: "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.300 21a1.900 1.900 0 0 0 3.400 0",
  chevd: "M6 9l6 6 6-6",
  chevr: "M9 6l6 6-6 6",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  chevl: "M15 6l-6 6 6 6",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  download: "M12 4v12M7 11l5 5 5-5M4 20h16",
  panel: "M3 5h18v14H3zM9 5v14",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  plus2: "M12 8v8M8 12h8M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
};
export function Ic({ n, size = 18 }: { n: keyof typeof ICONS | string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n] ?? ""} /></svg>;
}

// ---------- Messages (toasts) ----------
type Toast = { id: number; kind: "ok" | "err" | "info"; text: string };
const ToastCtx = createContext<(kind: Toast["kind"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

// ---------- Confirmations ----------
type Ask = { title: string; text?: string; ok?: string; danger?: boolean };
const ConfirmCtx = createContext<(a: Ask) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ask, setAsk] = useState<(Ask & { resolve: (v: boolean) => void }) | null>(null);
  const push = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "err" ? 7000 : 3800);
  }, []);
  const confirm = useCallback((a: Ask) => new Promise<boolean>((resolve) => setAsk({ ...a, resolve })), []);
  const done = (v: boolean) => { ask?.resolve(v); setAsk(null); };
  return (
    <ToastCtx.Provider value={push}>
      <ConfirmCtx.Provider value={confirm}>
        {children}
        <div className="ad-toasts" role="status" aria-live="polite">
          {toasts.map((t) => <div key={t.id} className={`ad-toast ${t.kind}`}><Ic n={t.kind === "ok" ? "check" : t.kind === "err" ? "warn" : "info"} />{t.text}</div>)}
        </div>
        {ask && (
          <Modal title={ask.title} onClose={() => done(false)} small>
            {ask.text && <p className="ad-muted" style={{ margin: "0 0 18px" }}>{ask.text}</p>}
            <div className="ad-row end">
              <Btn kind="ghost" onClick={() => done(false)}>Annuler</Btn>
              <Btn kind={ask.danger ? "danger" : "primary"} onClick={() => done(true)}>{ask.ok ?? "Confirmer"}</Btn>
            </div>
          </Modal>
        )}
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}

// ---------- Fenêtre modale ----------
export function Modal({ title, children, onClose, small = false, wide = false }: { title: string; children: React.ReactNode; onClose: () => void; small?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="ad-modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`ad-modal${small ? " small" : ""}${wide ? " wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="ad-modal-h"><h2>{title}</h2><button type="button" className="ad-x" onClick={onClose} aria-label="Fermer"><Ic n="x" /></button></div>
        <div className="ad-modal-b">{children}</div>
      </div>
    </div>
  );
}

// ---------- Boutons et champs ----------
export function Btn({ kind = "ghost", icon, children, ...p }: { kind?: "primary" | "teal" | "ghost" | "danger" | "soft"; icon?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={`ad-btn ${kind}${p.className ? " " + p.className : ""}`}>{icon && <Ic n={icon} size={16} />}{children}</button>;
}

export function Field({ label, hint, children, error, className = "" }: { label: string; hint?: React.ReactNode; children: React.ReactNode; error?: string; className?: string }) {
  return (
    <label className={`ad-field ${className}`}>
      <span className="ad-label">{label}</span>
      {children}
      {hint && <span className="ad-hint">{hint}</span>}
      {error && <span className="ad-err">{error}</span>}
    </label>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; label: string; icon?: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="ad-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} className={value === o.v ? "on" : ""} onClick={() => onChange(o.v)}>{o.icon && <Ic n={o.icon} size={15} />}{o.label}</button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="ad-switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" aria-hidden="true"><i /></span>
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
    </label>
  );
}

/** Zone de texte dont chaque ligne (ou paragraphe) devient un élément de liste. */
export function LinesField({ label, hint, value, onChange, rows = 5, paragraphs = false, placeholder }: { label: string; hint?: React.ReactNode; value: string[]; onChange: (v: string[]) => void; rows?: number; paragraphs?: boolean; placeholder?: string }) {
  const join = (v: string[]) => v.join(paragraphs ? "\n\n" : "\n");
  const [text, setText] = useState(join(value));
  const last = useRef(join(value));
  // Resynchronise seulement si la valeur change depuis l'extérieur (changement de langue, duplication…).
  useEffect(() => { const j = join(value); if (j !== last.current) { setText(j); last.current = j; } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Field label={label} hint={hint}>
      <textarea className="ad-input" rows={rows} value={text} placeholder={placeholder} onChange={(e) => {
        const t = e.target.value; setText(t);
        const arr = (paragraphs ? t.split(/\n\s*\n/) : t.split("\n")).map((x) => x.trim()).filter(Boolean);
        last.current = join(arr); onChange(arr);
      }} />
    </Field>
  );
}

/** Zone de chargement grisée (squelette) : évite les écrans vides pendant la récupération des données. */
export function Skeleton({ rows = 4, h = 64 }: { rows?: number; h?: number }) {
  return <div className="ad-skel-wrap" role="status" aria-label="Chargement">{Array.from({ length: rows }, (_, i) => <div key={i} className="ad-skel" style={{ height: h }} />)}</div>;
}

export function Badge({ kind = "gray", children }: { kind?: "gray" | "green" | "orange" | "teal" | "violet" | "red"; children: React.ReactNode }) {
  return <span className={`ad-badge ${kind}`}>{children}</span>;
}

export const bytes = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + " Mo" : Math.max(1, Math.round(n / 1024)) + " Ko");
export const fmtDate = (iso?: string) => (iso ? new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export function strength(pw: string) {
  let n = 0;
  if (pw.length >= 10) n++;
  if (pw.length >= 14) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) n++;
  return Math.min(n, 4);
}
export const STRENGTH = ["Trop court", "Faible", "Correct", "Bon", "Excellent"];

export function PasswordInput({ value, onChange, autoComplete, autoFocus, placeholder }: { value: string; onChange: (v: string) => void; autoComplete: string; autoFocus?: boolean; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="ad-pw">
      <input className="ad-input" type={show ? "text" : "password"} value={value} placeholder={placeholder} autoComplete={autoComplete} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} required />
      <button type="button" className="ad-pw-t" onClick={() => setShow(!show)} aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={show}><Ic n={show ? "eyeoff" : "eye"} size={18} /></button>
    </span>
  );
}
