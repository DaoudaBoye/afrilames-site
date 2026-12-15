// Garde-fou : le dossier public/ est copié tel quel dans le site publié (out/).
// Il ne doit JAMAIS contenir de données d'administration (mot de passe, contenu publié, fichiers téléversés).
import { existsSync, readdirSync } from "node:fs";
const bad = [];
if (existsSync("public/api/private/admin.json")) bad.push("public/api/private/admin.json (mot de passe administrateur)");
if (existsSync("public/data/content.json")) bad.push("public/data/content.json (contenu publié en ligne : il écraserait celui du serveur)");
if (existsSync("public/uploads")) for (const f of readdirSync("public/uploads")) if (!["index.html", ".htaccess"].includes(f)) bad.push("public/uploads/" + f);
if (bad.length) {
  console.error("\n✖  Fichiers d'administration trouvés dans public/ : ils seraient publiés avec le site.\n   Supprimez-les (ou déplacez-les) puis relancez :\n   - " + bad.join("\n   - ") + "\n");
  process.exit(1);
}
