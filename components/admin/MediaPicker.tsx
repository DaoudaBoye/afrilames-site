"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, type MediaFile } from "./api";
import { Btn, Ic, Modal, Skeleton, bytes, useConfirm, useToast } from "./ui";

export type Kind = "image" | "video" | "pdf";
const ACCEPT: Record<Kind, string> = { image: "image/jpeg,image/png,image/webp,image/gif", video: "video/mp4", pdf: "application/pdf" };
const match = (m: string, k: Kind) => (k === "image" ? m.startsWith("image/") : k === "video" ? m === "video/mp4" : m === "application/pdf");
// Images fournies avec le site (dossier public/images)
const BUILTIN = [
  { url: "/images/hero-laboratoire.webp", name: "Laboratoire (accueil)" },
  { url: "/images/equipe-laboratoire.webp", name: "Équipe laboratoire" },
  { url: "/images/consommables-laboratoire.webp", name: "Consommables" },
  { url: "/images/annonces/voeux-affiche.webp", name: "Vœux — affiche 2027" },
  { url: "/images/photos/centrifugeuse-incubateur.webp", name: "Centrifugeuse et incubateur" },
  { url: "/images/photos/technicien-analyse.webp", name: "Technicien en analyse" },
  { url: "/images/photos/equipe-incubateur.webp", name: "Équipe et incubateur" },
  { url: "/images/photos/analyseur-hematologie.webp", name: "Analyseur d'hématologie" },
  { url: "/images/photos/microscope.webp", name: "Microscope" },
  { url: "/images/photos/incubateur-verrerie.webp", name: "Incubateur et verrerie" },
  { url: "/images/photos/pipettes-consommables.webp", name: "Pipettes et consommables" },
  { url: "/images/photos/analyseurs-laboratoire.webp", name: "Analyseurs de laboratoire" },
  { url: "/images/photos/microscope-verrerie.webp", name: "Microscope et verrerie" },
  { url: "/images/annonces/voeux-bandeau.webp", name: "Vœux — bandeau" },
  { url: "/images/annonces/voeux-mobile.webp", name: "Vœux — mobile" },
];

export async function uploadFile(file: File): Promise<MediaFile> {
  const fd = new FormData(); fd.append("file", file);
  const r = await api<{ url: string; name: string; size: number; mime: string }>("upload", undefined, fd);
  if (!r.ok) throw new Error(r.error || "Téléversement impossible.");
  return { name: r.name, url: r.url, size: r.size, mime: r.mime, time: new Date().toISOString() };
}

export function Thumb({ file }: { file: { url: string; mime?: string } }) {
  const m = file.mime ?? (file.url.endsWith(".mp4") ? "video/mp4" : file.url.endsWith(".pdf") ? "application/pdf" : "image/");
  if (m.startsWith("image/")) return <img src={file.url} alt="" loading="lazy" />;
  return <span className="ad-thumb-ic"><Ic n={m === "video/mp4" ? "video" : "file"} size={30} /></span>;
}

/** Fenêtre de choix : fichiers téléversés, images du site, ou nouveau téléversement (glisser-déposer). */
export function MediaPicker({ kind, onPick, onClose }: { kind: Kind; onPick: (url: string) => void; onClose: () => void }) {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [tab, setTab] = useState<"up" | "site">("up");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => { try { const r = await api<{ files: MediaFile[] }>("media"); setFiles(r.ok ? r.files : []); } catch { setFiles([]); } }, []);
  useEffect(() => { load(); }, [load]);
  const send = async (fl: FileList | File[]) => {
    const list = Array.from(fl); // copie : la FileList d'origine est vidée dès que le champ est réinitialisé
    setBusy(true);
    let last: MediaFile | null = null;
    for (const f of list) {
      try { last = await uploadFile(f); } catch (e) { toast("err", `${f.name} : ${(e as Error).message}`); }
    }
    setBusy(false);
    if (last) { toast("ok", "Fichier ajouté."); await load(); if (list.length === 1 && match(last.mime, kind)) onPick(last.url); }
  };
  const shown = (files ?? []).filter((f) => match(f.mime, kind));
  return (
    <Modal title={kind === "image" ? "Choisir une image" : kind === "video" ? "Choisir une vidéo" : "Choisir un PDF"} onClose={onClose} wide>
      <div className="ad-tabs">
        <button type="button" className={tab === "up" ? "on" : ""} onClick={() => setTab("up")}>Mes fichiers</button>
        {kind === "image" && <button type="button" className={tab === "site" ? "on" : ""} onClick={() => setTab("site")}>Images du site</button>}
      </div>
      {tab === "up" && (
        <>
          <div className={`ad-drop${drag ? " on" : ""}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) send(e.dataTransfer.files); }}>
            <Ic n="upload" size={26} />
            <p><b>Glissez un fichier ici</b> ou</p>
            <Btn kind="teal" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Envoi en cours…" : "Parcourir mon ordinateur"}</Btn>
            <input ref={input} type="file" hidden accept={ACCEPT[kind]} multiple={false} onChange={(e) => { if (e.target.files?.length) send(e.target.files); e.target.value = ""; }} />
          </div>
          {files === null ? <Skeleton rows={2} h={90} /> : shown.length === 0 ? <p className="ad-muted">Aucun fichier de ce type pour le moment.</p> : (
            <ul className="ad-grid">
              {shown.map((f) => (
                <li key={f.name}><button type="button" className="ad-tile" onClick={() => onPick(f.url)} title={f.name}><Thumb file={f} /><span>{f.name}<small>{bytes(f.size)}</small></span></button></li>
              ))}
            </ul>
          )}
        </>
      )}
      {tab === "site" && (
        <ul className="ad-grid">
          {BUILTIN.map((f) => <li key={f.url}><button type="button" className="ad-tile" onClick={() => onPick(f.url)}><img src={f.url} alt="" /><span>{f.name}</span></button></li>)}
        </ul>
      )}
    </Modal>
  );
}

/** Champ « fichier » : aperçu, bouton choisir / retirer. */
export function MediaField({ label, kind = "image", value, onChange, hint }: { label: string; kind?: Kind; value?: string; onChange: (v: string | undefined) => void; hint?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="ad-field">
      <span className="ad-label">{label}</span>
      <div className="ad-media">
        <div className="ad-media-prev">{value ? <Thumb file={{ url: value }} /> : <Ic n={kind === "image" ? "image" : kind === "video" ? "video" : "file"} size={28} />}</div>
        <div className="ad-media-info">
          <code>{value || "Aucun fichier"}</code>
          <div className="ad-row">
            <Btn kind="soft" icon="upload" onClick={() => setOpen(true)}>{value ? "Changer" : "Choisir"}</Btn>
            {value && <Btn kind="ghost" icon="x" onClick={() => onChange(undefined)}>Retirer</Btn>}
          </div>
        </div>
      </div>
      {hint && <span className="ad-hint">{hint}</span>}
      {open && <MediaPicker kind={kind} onClose={() => setOpen(false)} onPick={(u) => { onChange(u); setOpen(false); }} />}
    </div>
  );
}

/** Médiathèque complète (menu « Médias »). */
type MKind = "all" | "image" | "video" | "pdf";
const kindOf = (m: string): Exclude<MKind, "all"> => (m.startsWith("image/") ? "image" : m === "video/mp4" ? "video" : "pdf");
const KIND_LABEL = { image: "Image", video: "Vidéo", pdf: "PDF" } as const;
const extOf = (n: string) => (n.split(".").pop() || "").toUpperCase();
/** Nom lisible : retire le préfixe date et le suffixe aléatoire ajoutés au téléversement. */
const niceName = (n: string) => n.replace(/^\d{8}-/, "").replace(/-[0-9a-f]{6}(?=\.[a-z0-9]+$)/, "");

export function MediaLibrary() {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState(""); const [kind, setKind] = useState<MKind>("all"); const [view, setView] = useState<"grid" | "list">("grid");
  const [drag, setDrag] = useState(false);
  const toast = useToast(); const confirm = useConfirm();
  const input = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => { try { const r = await api<{ files: MediaFile[] }>("media"); setFiles(r.ok ? r.files : []); } catch { setFiles([]); } }, []);
  useEffect(() => { load(); }, [load]);
  const send = async (fl: FileList | File[]) => {
    const list = Array.from(fl);
    setBusy(true);
    for (const f of list) {
      // Évite les doublons : même type, même taille et même nom d'origine qu'un fichier déjà présent.
      const base = f.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
      const dup = files?.find((x) => x.size === f.size && niceName(x.name).startsWith(base));
      if (dup && !(await confirm({ title: "Ce fichier existe peut-être déjà", text: `« ${f.name} » ressemble à « ${niceName(dup.name)} » (même taille). L'ajouter quand même ?`, ok: "Ajouter quand même" }))) continue;
      try { await uploadFile(f); toast("ok", `${f.name} ajouté.`); } catch (e) { toast("err", `${f.name} : ${(e as Error).message}`); }
    }
    setBusy(false); load();
  };
  const remove = async (f: MediaFile) => {
    if (!(await confirm({ title: "Supprimer ce fichier ?", text: "S'il est encore utilisé dans une actualité, un événement ou une annonce, l'image n'apparaîtra plus.", ok: "Supprimer", danger: true }))) return;
    const r = await api("delete_media", { name: f.name }); if (r.ok) { toast("ok", "Fichier supprimé."); load(); } else toast("err", r.error || "Suppression impossible.");
  };
  const copy = (f: MediaFile) => { navigator.clipboard?.writeText(f.url); toast("ok", "Adresse copiée."); };
  const counts = { all: files?.length ?? 0, image: 0, video: 0, pdf: 0 };
  files?.forEach((f) => { counts[kindOf(f.mime)]++; });
  const list = (files ?? []).filter((f) => (kind === "all" || kindOf(f.mime) === kind) && (!q || niceName(f.name).toLowerCase().includes(q.toLowerCase())));
  const when = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  return (
    <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={(e) => { if (e.currentTarget === e.target) setDrag(false); }} onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) send(e.dataTransfer.files); }}>
      <div className="ad-toolbar">
        <div className="ad-search"><Ic n="search" size={16} /><input className="ad-input" type="search" placeholder="Rechercher un fichier…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un fichier" /></div>
        <div className="ad-seg" role="group" aria-label="Type de fichier">
          {([["all", "Tous"], ["image", "Images"], ["video", "Vidéos"], ["pdf", "PDF"]] as const).map(([v, l]) => <button key={v} type="button" className={kind === v ? "on" : ""} aria-pressed={kind === v} onClick={() => setKind(v)}>{l} <small>{counts[v]}</small></button>)}
        </div>
        <div className="ad-seg" role="group" aria-label="Affichage">
          <button type="button" className={view === "grid" ? "on" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")} title="Grille"><Ic n="grid" size={15} /></button>
          <button type="button" className={view === "list" ? "on" : ""} aria-pressed={view === "list"} onClick={() => setView("list")} title="Liste"><Ic n="list" size={15} /></button>
        </div>
        <Btn kind="primary" icon="upload" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Envoi…" : "Ajouter des fichiers"}</Btn>
        <input ref={input} type="file" hidden multiple accept={Object.values(ACCEPT).join(",")} onChange={(e) => { if (e.target.files?.length) send(e.target.files); e.target.value = ""; }} />
      </div>
      <p className="ad-muted ad-media-hint">Images (JPG, PNG, WebP, GIF), vidéos MP4 et PDF utilisables dans toutes les rubriques. Glissez-déposez des fichiers ici pour les ajouter.</p>
      {drag && <div className="ad-drop-on">Déposez pour ajouter</div>}
      {files === null ? <Skeleton rows={3} h={120} /> : list.length === 0 ? (
        <div className="ad-empty"><Ic n="image" size={34} /><p>{files.length === 0 ? "Aucun fichier téléversé pour le moment." : "Aucun fichier ne correspond à votre recherche."}</p>
          {files.length === 0 && <Btn kind="primary" icon="upload" onClick={() => input.current?.click()}>Ajouter un premier fichier</Btn>}</div>
      ) : view === "grid" ? (
        <ul className="ad-grid big">
          {list.map((f) => (
            <li key={f.name} className="ad-card ad-file">
              <div className="ad-file-t"><Thumb file={f} /></div>
              <div className="ad-file-b"><b title={niceName(f.name)}>{niceName(f.name)}</b><small>{extOf(f.name)} · {bytes(f.size)} · {when(f.time)}</small></div>
              <div className="ad-row">
                <Btn kind="ghost" icon="copy" title="Copier l'adresse" onClick={() => copy(f)}>Copier</Btn>
                <Btn kind="ghost" icon="trash" title="Supprimer" onClick={() => remove(f)}>Supprimer</Btn>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ad-card ad-tbl"><div className="ad-tbl-w"><table className="ad-mtbl">
          <thead><tr><th>Aperçu</th><th>Nom</th><th>Type</th><th>Taille</th><th>Ajouté le</th><th><span className="ad-sr">Actions</span></th></tr></thead>
          <tbody>{list.map((f) => (
            <tr key={f.name}>
              <td><span className="ad-mini"><Thumb file={f} /></span></td>
              <td data-l="Nom"><b title={f.name}>{niceName(f.name)}</b></td>
              <td data-l="Type">{KIND_LABEL[kindOf(f.mime)]} · {extOf(f.name)}</td>
              <td data-l="Taille">{bytes(f.size)}</td>
              <td data-l="Ajouté le">{when(f.time)}</td>
              <td className="ad-row"><Btn kind="ghost" icon="copy" title="Copier l'adresse" onClick={() => copy(f)} /><Btn kind="ghost" icon="trash" title="Supprimer" onClick={() => remove(f)} /></td>
            </tr>
          ))}</tbody>
        </table></div></div>
      )}
    </div>
  );
}
