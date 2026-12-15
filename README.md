# AFRILAMES — Africa Laboratory and Medical Services

Site vitrine bilingue (FR/EN) en Next.js 14, React 18 et TypeScript, exporté en HTML statique (`out/`) pour un hébergement web classique. Le design suit la maquette fournie : barre supérieure teal avec recherche et langue, menu à sept entrées, bouton orange « Demander un devis », hero clair avec photo, deux grandes familles de produits, secteurs.

## Démarrage

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # génère out/ (et out/404.html)
npm run check        # liste les valeurs de démonstration restantes
npm run check:prod   # idem, mais échoue s'il en reste (à lancer avant la mise en ligne)
```

## Structure du site

| Page | FR | EN |
|---|---|---|
| Accueil | `/` | `/en/` |
| À propos (mission, vision, valeurs, « En bref », services) | `/a-propos/` | `/en/about/` |
| Équipements & instrumentation (5 gammes) | `/equipements/` | `/en/equipment/` |
| Consommables, verrerie & EPI (5 gammes) | `/consommables/` | `/en/consumables/` |
| Secteurs (Recherche, Industrie, Enseignement) | `/secteurs/` | `/en/sectors/` |
| Actualités | `/actualites/` | `/en/news/` |
| Événements | `/evenements/` | `/en/events/` |
| Prendre rendez-vous | `/rendez-vous/` | `/en/appointment/` |
| Contact et devis | `/contact/` | `/en/contact/` |
| Mentions légales, confidentialité | `/mentions-legales/`, `/politique-de-confidentialite/` | `/en/legal-notice/`, `/en/privacy-policy/` |

La recherche de la barre supérieure fonctionne sans serveur : elle filtre l'index des familles, gammes, produits et secteurs (accents ignorés).

## À modifier

| Quoi | Où |
|---|---|
| Domaine, e-mail, téléphone, WhatsApp, GPS | `lib/site.ts` → `SITE` |
| Raison sociale, NINEA, RCCM, adresse, hébergeur | `lib/site.ts` → `LEGAL` |
| Familles, gammes, listes de produits, secteurs | `lib/dict/fr.ts` et `en.ts` → `families`, `sectors` |
| Actualités | Un fichier JSON par article dans `content/news/` (4 articles-conseils **d'exemple**, `sample: true`, à remplacer) : voir « Publier une actualité ou un événement » plus bas |
| Événements | Un fichier JSON par événement dans `content/events/` (3 prestations **sur rendez-vous** d'exemple, sans date inventée) : voir plus bas |
| Créneaux de rendez-vous | `lib/site.ts` → `RDV` **et** `public/contact.php` (`$SLOTS_WEEK`, `$SLOTS_SAT`) : à garder identiques et à aligner sur vos horaires réels |
| Marques distribuées | `lib/site.ts` → `PARTNER_BRANDS` (section masquée tant qu'elle est vide) |
| Catalogue PDF | déposer le fichier dans `public/`, puis `CATALOG_PDF` dans `lib/site.ts` |
| Adresses d'envoi et clé du formulaire | `public/contact.php` (`$TO`, `$FROM`, `$SECRET`) |
| Logo | `public/images/logo-afrilames.png` (fond transparent, 900 px de large) : remplacer le fichier en gardant le nom. Icône du site : `app/icon.png` et `app/apple-icon.png`. Image de partage : `public/og.png` |
| Photos | `public/images/` (`hero-laboratoire`, `equipe-laboratoire`, `consommables-laboratoire`) |

Les listes de produits par gamme sont des **types de produits courants proposés comme point de départ** : à vérifier et à adapter à votre catalogue réel. Les images actuelles sont des visuels de démonstration (vérifier les droits d'usage ou les remplacer par vos photos de produits).

### Pages légales
Les pages légales sont des **modèles** : les champs `[À COMPLÉTER …]` s'affichent tels quels tant qu'ils ne sont pas remplis. À faire valider par un juriste (loi sénégalaise n° 2008-12 sur les données personnelles, CDP).

### « En bref »
Le bandeau de la page À propos décrit l'offre (2 familles, 10 gammes, 3 secteurs, délai de devis). Quand vous avez des chiffres vérifiables (années d'activité, clients, références), remplacez-les dans `stats` et rétablissez le titre « Chiffres clés ».

## Rendez-vous en ligne

La page `/rendez-vous/` permet de demander un rendez-vous : motif (démonstration, conseil, formation, SAV, autre), format (locaux, sur site, visio, téléphone), date (du lundi au samedi, de demain à +90 jours), créneau, date de repli facultative. La demande arrive par e-mail à l'équipe, qui **confirme** le créneau : il n'y a pas de réservation automatique ni d'agenda partagé, donc pas de double réservation possible à gérer côté site. Le serveur revérifie la date et le créneau (dimanche refusé, créneau hors liste refusé). Les formats « Dans nos locaux » et les créneaux sont des valeurs par défaut à adapter (`lib/dict/*.ts` → `appointment.modes`).

## Formulaire de contact

`public/contact.php` nécessite un hébergement PHP : jeton horodaté signé par le serveur, champ piège, limite de 5 envois par heure et par adresse IP, protection contre l'injection d'en-têtes. Si l'envoi échoue, le visiteur voit des liens de repli (e-mail, téléphone, WhatsApp).
`$FROM` doit être une adresse de **votre** domaine, avec SPF et DKIM configurés chez l'hébergeur, sinon les messages finissent souvent en spam.

## Déploiement

1. `npm run check:prod` puis `npm run build`.
2. Publier **le contenu** du dossier `out/` à la racine du site (y compris `.htaccess`, `contact.php`, `404.html`).
3. `public/.htaccess` (Apache/LiteSpeed) déclare la page 404, la compression, le cache et des en-têtes de sécurité. Sur Nginx : `error_page 404 /404.html;` et reprendre ces réglages.
4. `robots.txt` et `sitemap.xml` sont générés à partir de `SITE.url`.

## Détails techniques

- Police Inter auto-hébergée (`@fontsource-variable/inter`), aucun appel à Google Fonts.
- Image de partage `public/og.png` (1200×630), balises Open Graph et Twitter, hreflang, JSON-LD.
- Accessibilité : lien d'évitement, `aria-current`, focus visible, recherche avec rôles ARIA et navigation au clavier, `prefers-reduced-motion`.
- `output: "export"` : aucun serveur Node nécessaire en production.

## Espace d'administration (/admin/)

Interface complète pour publier **annonces, actualités, événements**, gérer les **marques partenaires**, le **catalogue PDF**, les **médias** et les **sauvegardes**, sans toucher au code.

**Prérequis** : hébergement avec **PHP 8+** (Apache). Le site reste statique ; seul le dossier `api/` utilise PHP.

**Première installation**
1. Dans `public/api/config.php`, remplissez `$code` avec un code d'installation secret (une phrase longue).
2. Construisez (`npm run build`) et envoyez le contenu de `out/` sur le serveur.
3. Ouvrez `https://votre-site/admin/` : saisissez le code, puis choisissez le mot de passe (10 caractères minimum).
4. Conseil : retirez le code de `config.php` ensuite (il ne sert plus une fois le mot de passe créé).

**Mot de passe oublié** : supprimez `api/private/admin.json` sur le serveur et refaites l'installation.

**⚠ Déploiements suivants** : ne JAMAIS écraser ni supprimer les dossiers `data/`, `uploads/` et `api/private/` du serveur (contenu publié, fichiers téléversés, mot de passe, sauvegardes). Envoyez le reste de `out/` par-dessus. Le build refuse d'ailleurs de démarrer si ces fichiers se trouvent dans `public/`.

**Fonctionnement** : l'administration écrit `data/content.json` ; le site le lit au chargement et se met à jour sans reconstruction. Tant que rien n'est publié, le site utilise les fichiers de `content/`. Chaque publication crée une sauvegarde restaurable (40 conservées).

**Sécurité** : mot de passe haché, session limitée dans le temps (2 h), jeton anti-CSRF, contrôle d'origine, 5 essais de connexion / 15 min, validation stricte côté serveur, téléversements vérifiés (JPG, PNG, WebP, GIF, MP4, PDF), exécution de PHP interdite dans `uploads/`. Utilisez HTTPS.

**Limites volontaires**
- Les éléments créés dans l'administration s'ouvrent via `/actualites/article/?s=…` (page unique) ; seuls les éléments présents lors du build ont une page dédiée, une entrée dans le sitemap et des balises de partage propres.
- L'archivage automatique des événements est évalué dans le navigateur du visiteur.
- Vidéos : vérifiez `upload_max_filesize` et `post_max_size` dans `php.ini` (≥ 64M pour des MP4 de 60 Mo) ; préférez YouTube pour les longues vidéos.
- Le catalogue de produits, les coordonnées et les mentions légales ne sont pas encore éditables (prochaine étape possible).
- Nginx : interdisez `/api/private/` et l'exécution de scripts dans `/uploads/` (les fichiers `.htaccess` ne s'appliquent qu'à Apache).

**Test en local** : `npm run dev:admin` (PHP requis) lance le site sur http://localhost:3000 avec l’administration sur `/admin/` (autre port : `$env:PORT=3005` sous PowerShell) ; code d'installation de test : `installation-locale` ; données stockées dans `.local-admin/` (ignoré par Git).

## Publier une actualité ou un événement (sans espace d'administration)

Chaque élément est **un fichier JSON** : `content/news/<adresse>.json` ou `content/events/<adresse>.json`. Le nom du fichier devient l'adresse de la page (`/actualites/<adresse>/` et `/en/news/<adresse>/`).

1. Créer un brouillon : `npm run new:news -- "Titre en français" "English title"` ou `npm run new:event -- "Titre" "Title" --date 2027-02-18 --time "9h–12h"`.
2. Compléter le fichier : `fr` et `en` (title, summary, body = liste de paragraphes, points facultatifs ; place pour un événement), `category` (announcement, advice, product, company) ou `reason` (demo, conseil, formation, sav, autre), `image` et/ou `video`, `alt.fr`/`alt.en`.
3. Supprimer la ligne `"draft": true` pour publier, puis `npm run build` et déposer le dossier `out/`.

`npm run check` (lancé avant chaque build) **bloque la construction** si un fichier est invalide (date, catégorie, traduction manquante, image introuvable…) et indique lequel. Pour retirer un élément du site : supprimez le fichier, ou ajoutez `"draft": true`.

**Médias** : `image` = chemin d'un fichier de `public/` (ex. `/images/mon-image.webp`). `video` = `{ "src": "/videos/ma-video.mp4", "poster": "/videos/ma-video.webp" }` (MP4 H.264) ou `{ "youtube": "IDENTIFIANT_11_CARACTERES" }`. Les visuels fournis sont des illustrations : remplacez-les.

**Archivage automatique**
- Actualités : les 9 plus récentes (non archivées) sont affichées ; les autres passent dans « Archives », regroupées par année. `"archived": true` force l'archivage d'une actualité encore récente.
- Événements : un événement daté passe en archives dès que sa date (ou `endDate`) est dépassée. Les événements sans date (« sur rendez-vous ») restent affichés tant qu'ils ne sont pas archivés à la main.
- Les archives restent consultables (page de détail avec mention « archive ») et référencées dans `sitemap.xml`.
- Le site étant statique, l'archivage des événements se met à jour **à chaque build** : reconstruisez au moins une fois par jour (tâche planifiée) ou après chaque modification.

**Évolution vers un espace d'administration** : le format JSON est prévu pour être produit plus tard par un back-office ou un CMS (ex. un éditeur qui écrit ces mêmes fichiers) sans refaire les pages.

## Annonces : publicités et vœux (fêtes)

Un fichier JSON par annonce dans `content/announcements/`. **Des modèles prêts à copier** sont fournis (fichiers commençant par `_modele-`, ignorés par le site) : publicité, vœux en fenêtre (popup), message court en haut du site. Copiez-en un **sans le « _ »**, adaptez-le, déposez vos images dans `public/images/annonces/`, puis `npm run build`. Brouillon rapide : `npm run new:announcement -- "Titre" "Title" --type greeting --display popup --start 2027-12-20 --end 2028-01-05`.

Trois formats d'affichage (`display`) :
- `banner` (par défaut) : **bandeau visuel** sous la bannière de l'accueil (publicité, vœux). Un seul s'affiche fixe ; plusieurs forment un **carrousel** (défilement 6,5 s, pause au survol et bouton pause, flèches, points, arrêt si le visiteur réduit les animations).
- `popup` : **fenêtre** affichée **une seule fois** par visiteur et par annonce (≈1 s après son arrivée), fermable avec la croix, Échap ou un clic à côté. À réserver aux vœux ou à une promotion importante.
- `bar` : **message court** fermable tout en haut de toutes les pages (fermeture exceptionnelle, horaires…).

Champs utiles : `type` (`promo`, `greeting` = vœux, `info`, `important` ; les « important » passent en premier), `startDate`/`endDate` (période d'affichage), `route` (page du site : `contact`, `appointment`, `equipment`…) **ou** `url` (https://), `theme` (`teal`, `orange`, `gold`, `violet`, `green`, `night` : couleur du fond quand il n'y a pas d'image), et pour chaque langue `title`, `text`, `cta` (texte du bouton), `alt`.

**Images** : `image` = visuel ordinateur **1600 × 520 px**, `imageMobile` = visuel mobile **800 × 1000 px** (4:5), au format .webp ou .jpg, 150 Ko environ. Par défaut le titre et le texte sont **superposés** à l'image (traduisibles, accessibles) : prévoyez une zone calme à gauche. Si votre image est une **affiche déjà complète** (texte inclus), ajoutez `"overlay": false` : elle devient entièrement cliquable et `alt` devient obligatoire. Sans image, un fond coloré décoré est généré avec le `theme`.

**Dates** : la période est contrôlée **dans le navigateur du visiteur** : une annonce apparaît à sa date de début et disparaît à sa date de fin sans reconstruire le site (reconstruire de temps en temps allège les fichiers). Pour retirer une annonce : supprimez le fichier ou ajoutez `"draft": true`.

L'annonce fournie (voeux de fin d'année, visuel étoiles et confettis généré, jusqu'au 5 janvier 2027) est un **exemple** (`"sample": true`) : modifiez le message ou supprimez-la.

## Images et vidéos : détails
Les champs `image`, `video` (`src`, `poster` ou `youtube`) et `alt` s'appliquent aux actualités comme aux événements. Les listes affichent l'image (ou l'affiche de la vidéo avec un bouton de lecture) ; le lecteur vidéo complet est sur la page de détail.
