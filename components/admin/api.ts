// Client de l'API PHP (/api/admin.php). Le jeton CSRF est conservé en mémoire et renvoyé à chaque écriture.
export type Status = { ok: boolean; configured: boolean; setupEnabled: boolean; authed: boolean; csrf: string; limits: { imageMb: number; videoMb: number; pdfMb: number } };
export type MediaFile = { name: string; url: string; size: number; mime: string; time: string };
export type Backup = { id: string; time: string; rev: number; size: number; manual?: boolean; valid?: boolean; counts?: { news: number; events: number; announcements: number; partners: number } | null };
export class ApiMissing extends Error {}

let csrf = "";
export const setCsrf = (t: string) => { csrf = t; };

export async function api<T = Record<string, unknown>>(action: string, body?: unknown, form?: FormData): Promise<T & { ok: boolean; error?: string }> {
  let res: Response;
  try {
    res = await fetch(`/api/admin.php?action=${action}`, {
      method: body !== undefined || form ? "POST" : "GET",
      credentials: "same-origin",
      headers: { "X-CSRF-Token": csrf, ...(form ? {} : { "Content-Type": "application/json" }) },
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch { throw new Error("Connexion au serveur impossible."); }
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new ApiMissing(res.status === 404 ? "API introuvable" : "Réponse inattendue du serveur (PHP actif ?)"); }
}
