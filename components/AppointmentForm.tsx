"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { ROUTES, type Locale } from "@/lib/i18n";

type Opt = { key: string; value: string; label: string };
type Contact = { email: string; tel: string; wa: string };
type Slots = { weekday: string[]; saturday: string[]; maxDays: number };
type Token = { t: string; s: string };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayOf = (v: string) => { const [y, m, d] = v.split("-").map(Number); return new Date(y, m - 1, d).getDay(); }; // 0 = dimanche

// Demande de rendez-vous : envoyée par e-mail à l'équipe, qui confirme le créneau (pas de réservation automatique).
export default function AppointmentForm({ l, t, a, reasons, modes, slots, contact }: {
  l: Locale; t: Dict["form"]; a: Dict["appointment"]; reasons: Opt[]; modes: Opt[]; slots: Slots; contact: Contact;
}) {
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reason, setReason] = useState(reasons[0].value);
  const [date, setDate] = useState("");
  const [bounds, setBounds] = useState({ min: "", max: "" });
  const token = useRef<Token | null>(null);

  const loadToken = () => {
    token.current = null;
    fetch("/contact.php?token=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => { if (j && j.t && j.s) token.current = { t: String(j.t), s: String(j.s) }; })
      .catch(() => {});
  };

  useEffect(() => {
    loadToken();
    const min = new Date(); min.setDate(min.getDate() + 1);
    const max = new Date(); max.setDate(max.getDate() + slots.maxDays);
    setBounds({ min: iso(min), max: iso(max) });
    const q = new URLSearchParams(window.location.search).get("motif");
    const found = reasons.find((r) => r.key === q);
    if (found) setReason(found.value);
  }, [reasons, slots.maxDays]);

  const dow = date ? dayOf(date) : -1;
  const sunday = dow === 0;
  const list = !date || sunday ? [] : dow === 6 ? slots.saturday : slots.weekday;
  const fmt = (s: string) => (l === "fr" ? s.replace(":", "h") : s);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (sunday) { setOk(false); setMsg(a.closed); return; }
    if (!token.current) { loadToken(); setOk(false); setFailed(true); setMsg(t.network); return; }
    const d = new FormData(form);
    d.append("rdv", "1"); d.append("type", "Demande de rendez-vous");
    d.append("t", token.current.t); d.append("s", token.current.s); d.append("lang", l);
    setBusy(true); setOk(false); setFailed(false); setMsg(t.sendingStatus);
    try {
      const r = await fetch("/contact.php", { method: "POST", body: d });
      const j = await r.json();
      if (j.ok) { setOk(true); setMsg(a.success); form.reset(); setDate(""); setReason(reasons[0].value); loadToken(); }
      else { setFailed(true); setMsg(j.error || t.error); loadToken(); }
    } catch { setFailed(true); setMsg(t.network); loadToken(); }
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit}>
      <h3 className="f-title">{a.title}</h3>
      <p className="form-intro">{a.intro}</p>
      <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <h4 className="fs-t"><span>1</span>{t.secAppt}</h4>
      <div className="two">
        <label>{a.reason}
          <select name="service" value={reason} onChange={(e) => setReason(e.target.value)}>
            {reasons.map((r) => <option key={r.key} value={r.value}>{r.label}</option>)}
          </select>
        </label>
        <label>{a.mode}
          <select name="rdvMode" defaultValue={modes[0].value}>
            {modes.map((m) => <option key={m.key} value={m.value}>{m.label}</option>)}
          </select>
        </label>
      </div>
      <div className="two">
        <label>{a.date}
          <input type="date" name="rdvDate" required value={date} min={bounds.min} max={bounds.max} onChange={(e) => setDate(e.target.value)} aria-describedby="rdv-help" />
          <span id="rdv-help" className="help">{a.dateHelp}</span>
        </label>
        <label>{a.slot}
          <select name="rdvTime" required disabled={!date || sunday} defaultValue="" key={date + String(sunday)}>
            <option value="" disabled>{date && !sunday ? a.pickSlot : a.pickDate}</option>
            {list.map((s) => <option key={s} value={s}>{fmt(s)}</option>)}
          </select>
          {sunday && <span className="help err" role="alert">{a.closed}</span>}
        </label>
      </div>
      <label>{a.altDate}<input type="date" name="rdvAlt" min={bounds.min} max={bounds.max} /></label>
      <h4 className="fs-t"><span>2</span>{t.secDetails}</h4>
      <div className="two">
        <label>{t.lastName}<input name="name" autoComplete="family-name" required /></label>
        <label>{t.firstName}<input name="firstName" autoComplete="given-name" required /></label>
      </div>
      <div className="two">
        <label>{t.email}<input type="email" name="email" autoComplete="email" required /></label>
        <label>{t.phone}<input name="phone" type="tel" autoComplete="tel" /></label>
      </div>
      <label>{t.org}<input name="address" autoComplete="organization" /></label>
      <h4 className="fs-t"><span>3</span>{t.secSubject}</h4>
      <label>{a.subject}<textarea name="message" rows={4} minLength={10} required placeholder={a.subjectPlaceholder} /></label>
      <label className="chk"><input type="checkbox" name="consent" value="oui" required /> <span>{t.consent} <Link href={ROUTES[l].privacy}>{t.privacyLink}</Link>.</span></label>
      <div className="f-send"><button className="btn" type="submit" disabled={busy || sunday}>{busy ? t.sending : a.send}</button><span className="f-note">{t.reassure}</span></div>
      <p id="m" role="status" aria-live="polite" className={ok ? "ok" : ""}>{msg}</p>
      {failed && (
        <p className="alt">{t.alt}{" "}
          <a href={`mailto:${contact.email}`}>{t.altEmail}</a> · <a href={contact.tel}>{t.altPhone}</a> · <a href={contact.wa} target="_blank" rel="noopener noreferrer">{t.altWa}</a>
        </p>
      )}
    </form>
  );
}
