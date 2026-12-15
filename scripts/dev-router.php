<?php
// Serveur PHP de test local : sert public/ + les dossiers de stockage de l'administration (hors du site).
// Utilisé par `npm run dev:admin` (voir scripts/dev.mjs). Ne sert PAS en ligne.
$uri = rawurldecode((string)parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
$store = getenv('AFRILAMES_STORAGE') ?: '';
foreach (['/data/', '/uploads/'] as $p) {
    if ($store !== '' && str_starts_with($uri, $p)) {
        $root = realpath($store);
        $f = $root ? realpath($store . $uri) : false;
        if ($f && str_starts_with($f, $root . DIRECTORY_SEPARATOR) && is_file($f)) {
            $types = ['json' => 'application/json', 'jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'mp4' => 'video/mp4', 'pdf' => 'application/pdf'];
            header('Content-Type: ' . ($types[strtolower(pathinfo($f, PATHINFO_EXTENSION))] ?? 'application/octet-stream'));
            header('Cache-Control: no-cache');
            readfile($f);
        } else { http_response_code(404); }
        return true;
    }
}
return false;
