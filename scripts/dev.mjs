// Test local complet : site (Next.js, http://localhost:3000) + API PHP de l'administration (port 8081, relayée par Next).
//   npm run dev:admin
// Les données de test sont dans .local-admin/ (ignoré par git, jamais publié). Code d'installation de test : voir ci-dessous.
import { spawn, spawnSync } from "node:child_process";
import http from "node:http";
import net from "node:net";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const SETUP = "installation-locale";
const storage = resolve(".local-admin");
for (const d of ["data", "uploads", "private/backups"]) mkdirSync(`${storage}/${d.startsWith("private") ? "private/backups" : d}`, { recursive: true });
mkdirSync(`${storage}/private`, { recursive: true });

const PORT = Number(process.env.PORT || 3000); // adresse à ouvrir
const NEXT_PORT = PORT + 100; // Next.js tourne derrière, sur un port interne
const PHP_PORT = 8081;

const hasPhp = spawnSync("php", ["-v"], { stdio: "ignore" }).status === 0;
const procs = [];
if (hasPhp) {
  procs.push(spawn("php", ["-S", `127.0.0.1:${PHP_PORT}`, "-t", "public", "scripts/dev-router.php"], { stdio: "inherit", env: { ...process.env, AFRILAMES_STORAGE: storage, AFRILAMES_SETUP_CODE: SETUP } }));
} else {
  console.log("\n⚠  PHP est introuvable : le site fonctionne, mais l'administration nécessite PHP (installez-le : https://www.php.net/downloads).\n");
}
procs.push(spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "dev", "-p", String(NEXT_PORT)], { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env } }));

// Petit relais : /api/admin.php, /data/ et /uploads/ vont vers PHP, tout le reste vers Next.js (y compris le rechargement à chaud).
const toPhp = (url = "") => /^\/(api\/|data\/|uploads\/)/.test(url);
const server = http.createServer((req, res) => {
  const port = toPhp(req.url) ? PHP_PORT : NEXT_PORT;
  const up = http.request({ host: "127.0.0.1", port, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.pipe(res); });
  up.on("error", () => { res.writeHead(502, { "content-type": "text/plain; charset=utf-8" }); res.end(toPhp(req.url) ? "PHP indisponible" : "Next.js démarre… rechargez dans quelques secondes."); });
  req.pipe(up);
});
server.on("upgrade", (req, socket, head) => {
  const up = net.connect(NEXT_PORT, "127.0.0.1", () => { up.write(`${req.method} ${req.url} HTTP/1.1\r\n` + Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join("\r\n") + "\r\n\r\n"); up.write(head); socket.pipe(up).pipe(socket); });
  up.on("error", () => socket.destroy()); socket.on("error", () => up.destroy());
});
server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `\n✗ Le port ${PORT} est déjà utilisé : fermez l'autre « npm run dev » ou lancez avec un autre port (PowerShell : $env:PORT=3005; npm run dev:admin).\n` : e); procs.forEach((p) => p.kill()); process.exit(1); });
server.listen(PORT, () => console.log(`\n✓ Site + administration : http://localhost:${PORT}   (admin : http://localhost:${PORT}/admin/)\n  Première connexion : code d'installation « ${SETUP} », puis choisissez un mot de passe (10 caractères minimum).\n`));

const stop = () => procs.forEach((p) => p.kill());
process.on("SIGINT", () => { stop(); process.exit(0); }); process.on("SIGTERM", () => { stop(); process.exit(0); });
procs[procs.length - 1].on("exit", (c) => { stop(); process.exit(c ?? 0); });
