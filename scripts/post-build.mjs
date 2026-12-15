// Après `next build` : la page /page-introuvable/ devient 404.html (page d'erreur de l'hébergeur).
import { copyFileSync, existsSync } from "node:fs";
const src = "out/page-introuvable/index.html";
if (existsSync(src)) { copyFileSync(src, "out/404.html"); console.log("✓ out/404.html généré (page 404 personnalisée)"); }
else console.log("⚠ page-introuvable introuvable : 404.html par défaut conservé");
