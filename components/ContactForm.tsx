"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/lib/dict";
import { ROUTES, type Locale } from "@/lib/i18n";

type Range = { slug: string; value: string; label: string };
type Contact = { email: string; tel: string; wa: string };
type Token = { t: string; s: string };

// Les valeurs envoyées (type, gamme) restent en français : c'est la langue de lecture de l'équipe.
const QUOTE = "Demande de devis";
const INFO = "Demande d'information";

export default function ContactForm({ l, t, ranges, contact }: { l: Locale; t: Dict["form"]; ranges: Range[]; contact: Contact }) {
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [service, setService] = useState("");
  const [type, setType] = useState(QUOTE);
  const token = useRef<Token | null>(null);

  // Jeton horodaté et signé par le serveur : un robot ne peut pas falsifier le délai de remplissage.
  const loadToken = () => {
    token.current = null;
    fetch("/contact.php?token=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => { if (j && j.t && j.s) token.current = { t: String(j.t), s: String(j.s) }; })
      .catch(() => { /* hébergement sans PHP : le repli s'affichera à l'envoi */ });
  };

  useEffect(() => {
    loadToken();
    const q = new URLSearchParams(window.location.search);
    const found = ranges.find((c) => c.slug === q.get("produit"));
    if (found) setService(found.value);
    if (q.get("type") === "info") setType(INFO);
  }, [ranges]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!token.current) { loadToken(); setOk(false); setFailed(true); setMsg(t.network); return; }
    const d = new FormData(form);
    d.append("t", token.current.t);
    d.append("s", token.current.s);
    d.append("lang", l);
    setBusy(true); setOk(false); setFailed(false); setMsg(t.sendingStatus);
    try {
      const r = await fetch("/contact.php", { method: "POST", body: d });
      const j = await r.json();
      if (j.ok) { setOk(true); setMsg(t.success); form.reset(); setService(""); setType(QUOTE); loadToken(); }
      else { setFailed(true); setMsg(j.error || t.error); loadToken(); }
    } catch { setFailed(true); setMsg(t.network); loadToken(); }
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} noValidate={false}>
      <h3 className="f-title">{t.title}</h3>
      <input name="website" className="hp" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <h4 className="fs-t"><span>1</span>{t.secRequest}</h4>
      <label>{t.type}
        <select name="type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value={QUOTE}>{t.typeQuote}</option><option value={INFO}>{t.typeInfo}</option>
        </select>
      </label>
      <label>{t.range}
        <select name="service" value={service} onChange={(e) => setService(e.target.value)}>
          <option value="">{t.rangePlaceholder}</option>
          {ranges.map((c) => <option key={c.slug} value={c.value}>{c.label}</option>)}<option value="Autre">{t.other}</option>
        </select>
      </label>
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
      <h4 className="fs-t"><span>3</span>{t.secNeed}</h4>
      <label>{t.need}<textarea name="message" rows={4} minLength={10} required placeholder={t.needPlaceholder} /></label>
      <label className="chk"><input type="checkbox" name="consent" value="oui" required /> <span>{t.consent} <Link href={ROUTES[l].privacy}>{t.privacyLink}</Link>.</span></label>
      <div className="f-send"><button className="btn" type="submit" disabled={busy}>{busy ? t.sending : t.send}</button><span className="f-note">{t.reassure}</span></div>
      <p id="m" role="status" aria-live="polite" className={ok ? "ok" : ""}>{msg}</p>
      {failed && (
        <p className="alt">{t.alt}{" "}
          <a href={`mailto:${contact.email}`}>{t.altEmail}</a> · <a href={contact.tel}>{t.altPhone}</a> · <a href={contact.wa} target="_blank" rel="noopener noreferrer">{t.altWa}</a>
        </p>
      )}
    </form>
  );
}
