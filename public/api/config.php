<?php
// Configuration de l'espace d'administration (/admin/).
//
// 1) PREMIÈRE INSTALLATION : inventez un code d'installation long (ex. une phrase de 4 ou 5 mots), écrivez-le ci-dessous,
//    envoyez ce fichier sur le serveur, puis ouvrez https://votre-site/admin/ : l'écran « Première configuration »
//    vous demande ce code et le mot de passe de l'administrateur. Une fois le mot de passe créé, le code ne sert plus.
// 2) Pour changer le mot de passe plus tard : menu « Compte » de l'administration.
// 3) Mot de passe oublié : supprimez le fichier api/private/admin.json sur le serveur, puis refaites l'étape 1.
//
$code = '';                      // <-- À REMPLIR (laissez vide pour désactiver l'installation)
define('SETUP_CODE', getenv('AFRILAMES_SETUP_CODE') ?: $code); // (la variable d'environnement sert au test en local)

const SESSION_MINUTES = 120;     // déconnexion automatique après inactivité
const MAX_IMAGE_MB    = 6;       // taille maximale d'une image
const MAX_VIDEO_MB    = 60;      // taille maximale d'une vidéo MP4 (vérifiez aussi upload_max_filesize dans php.ini)
const MAX_PDF_MB      = 20;      // taille maximale d'un PDF (catalogue)
const KEEP_BACKUPS    = 40;      // nombre de sauvegardes automatiques conservées
const TIMEZONE        = 'Africa/Dakar';

// Origines autorisées en plus du site lui-même, UNIQUEMENT pour un test en local (npm run dev:admin) ; sans effet en ligne.
const DEV_ORIGINS = ['http://localhost:3000', 'http://127.0.0.1:3000'];
