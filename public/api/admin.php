<?php
// API de l'espace d'administration : connexion, lecture/écriture du contenu publié, téléversement d'images.
// Contenu publié : data/content.json (lu directement par le site). Données privées : api/private/ (inaccessible depuis le web).
declare(strict_types=1);
require __DIR__ . '/config.php';

date_default_timezone_set(TIMEZONE);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

const ROOT_DIR = __DIR__ . '/..';
// En ligne : data/, uploads/ et api/private/ à côté de ce dossier. En test local (AFRILAMES_STORAGE) : dossier hors du site.
$STORAGE = getenv('AFRILAMES_STORAGE') ?: '';
define('DEV_MODE', $STORAGE !== ''); // test local uniquement : jamais défini en ligne
$DATA = $STORAGE !== '' ? $STORAGE . '/data' : ROOT_DIR . '/data';
$UPLOADS = $STORAGE !== '' ? $STORAGE . '/uploads' : ROOT_DIR . '/uploads';
$PRIVATE = $STORAGE !== '' ? $STORAGE . '/private' : __DIR__ . '/private';
$ADMIN_FILE = $PRIVATE . '/admin.json';

// Listes à garder identiques à lib/content-model.ts et scripts/check.mjs
const NEWS_CATEGORIES = ['announcement', 'advice', 'product', 'company'];
const REASONS = ['demo', 'conseil', 'formation', 'sav', 'autre'];
const ANN_TYPES = ['promo', 'greeting', 'info', 'important'];
const ANN_DISPLAYS = ['banner', 'popup', 'bar'];
const ANN_THEMES = ['teal', 'orange', 'gold', 'violet', 'green', 'night'];
const LINK_ROUTES = ['home', 'about', 'equipment', 'consumables', 'sectors', 'news', 'events', 'appointment', 'contact'];

function out(array $d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(string $msg, int $code = 400): never { out(['ok' => false, 'error' => $msg], $code); }

// ---------- Session ----------
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_name('afrilames_admin');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
session_start();
if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));

$action = (string)($_GET['action'] ?? '');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Les écritures doivent venir de notre propre site (jeton CSRF + en-tête Origin) .
if ($method === 'POST') {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        $o = parse_url($origin);
        $oh = ($o['host'] ?? '') . (isset($o['port']) ? ':' . $o['port'] : '');
        $loopback = in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
        if (strcasecmp($oh, $_SERVER['HTTP_HOST'] ?? '') !== 0 && !($loopback && DEV_MODE && preg_match('#^http://(localhost|127\.0\.0\.1):\d{2,5}$#', $origin))) fail('Origine non autorisée.', 403);
    }
    $tok = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($tok) || !hash_equals($_SESSION['csrf'], $tok)) fail('Session expirée : rechargez la page.', 403);
}

// ---------- Outils ----------
function read_json_file(string $path): ?array {
    if (!is_file($path)) return null;
    $j = json_decode((string)file_get_contents($path), true);
    return is_array($j) ? $j : null;
}
function write_atomic(string $path, string $content): void {
    $dir = dirname($path);
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) fail("Impossible de créer le dossier « " . basename($dir) . " » (droits d'écriture ?).", 500);
    $tmp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (file_put_contents($tmp, $content, LOCK_EX) === false) fail("Écriture impossible dans « " . basename($dir) . " » (droits d'écriture ?).", 500);
    if (!rename($tmp, $path)) { @unlink($tmp); fail('Écriture impossible.', 500); }
    @chmod($path, 0644);
}
function body(): array {
    $len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    if ($len > 3 * 1024 * 1024) fail('Contenu trop volumineux.', 413);
    $j = json_decode((string)file_get_contents('php://input'), true, 64);
    return is_array($j) ? $j : [];
}
function client_key(): string { return hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '?') . '|afrilames'); }
/** Limite les essais de connexion : 5 échecs / 15 minutes par adresse. */
function attempts_check(string $private, bool $record = false): void {
    $f = $private . '/attempts.json';
    $all = read_json_file($f) ?? [];
    $now = time(); $k = client_key();
    foreach ($all as $key => $list) { $all[$key] = array_values(array_filter((array)$list, fn($t) => $now - (int)$t < 900)); if (!$all[$key]) unset($all[$key]); }
    if ($record) { $all[$k][] = $now; write_atomic($f, json_encode($all)); return; }
    if (count($all[$k] ?? []) >= 5) fail('Trop de tentatives. Réessayez dans 15 minutes.', 429);
}
function require_auth(): void {
    if (empty($_SESSION['auth'])) fail('Non connecté.', 401);
    if (time() - (int)($_SESSION['t'] ?? 0) > SESSION_MINUTES * 60) { $_SESSION = []; fail('Session expirée : reconnectez-vous.', 401); }
    $_SESSION['t'] = time();
}

// ---------- Validation du contenu publié ----------
function s(mixed $v, int $max, bool $multiline = false): string {
    if (!is_string($v)) return '';
    $v = str_replace("\r\n", "\n", $v);
    $v = preg_replace($multiline ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u' : '/[\x00-\x1F\x7F]/u', '', $v) ?? '';
    return mb_substr(trim($v), 0, $max);
}
function need(string $v, string $what): string { if ($v === '') throw new InvalidArgumentException("$what est obligatoire."); return $v; }
function enum(mixed $v, array $allowed, string $what, ?string $default = null): string {
    if (($v === null || $v === '') && $default !== null) return $default;
    if (!is_string($v) || !in_array($v, $allowed, true)) throw new InvalidArgumentException("$what : valeur invalide.");
    return $v;
}
function dt(mixed $v, string $what, bool $required = false): ?string {
    if ($v === null || $v === '') { if ($required) throw new InvalidArgumentException("$what est obligatoire."); return null; }
    if (!is_string($v) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) || !checkdate((int)$m[2], (int)$m[3], (int)$m[1])) throw new InvalidArgumentException("$what : date invalide (AAAA-MM-JJ).");
    return $v;
}
function local_path(mixed $v, string $what): ?string {
    if ($v === null || $v === '') return null;
    if (!is_string($v) || !preg_match('#^/[A-Za-z0-9_\-./]{1,200}$#', $v) || str_contains($v, '..') || str_contains($v, '//')) throw new InvalidArgumentException("$what : chemin de fichier invalide.");
    return $v;
}
function https_url(mixed $v, string $what): ?string {
    if ($v === null || $v === '') return null;
    if (!is_string($v) || strlen($v) > 300 || !filter_var($v, FILTER_VALIDATE_URL) || strtolower((string)parse_url($v, PHP_URL_SCHEME)) !== 'https') throw new InvalidArgumentException("$what : l'adresse doit commencer par https://");
    return $v;
}
function lines(mixed $v, int $maxItems, int $maxLen): array {
    $o = [];
    foreach ((array)$v as $x) { $t = s($x, $maxLen, true); if ($t !== '') $o[] = $t; if (count($o) >= $maxItems) break; }
    return $o;
}
function slug_of(mixed $v, array &$seen, string $what): string {
    if (!is_string($v) || !preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $v) || strlen($v) > 80) throw new InvalidArgumentException("$what : identifiant d'adresse invalide (minuscules, chiffres et tirets).");
    if (isset($seen[$v])) throw new InvalidArgumentException("$what : l'identifiant « $v » est utilisé deux fois.");
    $seen[$v] = true; return $v;
}
function common(array $in, array &$seen, string $what): array {
    $o = ['slug' => slug_of($in['slug'] ?? null, $seen, $what), 'status' => enum($in['status'] ?? 'published', ['published', 'draft'], "$what (statut)", 'published')];
    if (!empty($in['archived'])) $o['archived'] = true;
    if (!empty($in['sample'])) $o['sample'] = true;
    return $o;
}
function media(array $in, array &$o, string $what): void {
    if ($img = local_path($in['image'] ?? null, "$what (image)")) $o['image'] = $img;
    $v = is_array($in['video'] ?? null) ? $in['video'] : [];
    $vo = [];
    if ($x = local_path($v['src'] ?? null, "$what (vidéo)")) $vo['src'] = $x;
    if ($x = local_path($v['poster'] ?? null, "$what (affiche vidéo)")) $vo['poster'] = $x;
    if (isset($v['youtube']) && $v['youtube'] !== '') {
        if (!is_string($v['youtube']) || !preg_match('/^[A-Za-z0-9_-]{11}$/', $v['youtube'])) throw new InvalidArgumentException("$what : l'identifiant YouTube doit faire 11 caractères.");
        $vo['youtube'] = $v['youtube'];
    }
    if ($vo) $o['video'] = $vo;
    if ($o['image'] ?? $o['video'] ?? null) {
        $a = is_array($in['alt'] ?? null) ? $in['alt'] : [];
        $o['alt'] = ['fr' => s($a['fr'] ?? '', 200), 'en' => s($a['en'] ?? '', 200)];
    }
}
function clean_content(array $in): array {
    $o = ['news' => [], 'events' => [], 'announcements' => [], 'partners' => [], 'partnerLogos' => (object)[], 'partnerInfo' => (object)[], 'heroes' => (object)[], 'catalogPdf' => ''];
    $seen = [];
    foreach (array_slice((array)($in['news'] ?? []), 0, 1000) as $i => $n) {
        $w = 'Actualité n°' . ($i + 1); $n = (array)$n;
        $x = common($n, $seen, $w);
        $x['date'] = dt($n['date'] ?? null, "$w (date)", true);
        $x['category'] = enum($n['category'] ?? null, NEWS_CATEGORIES, "$w (catégorie)");
        media($n, $x, $w);
        foreach (['fr', 'en'] as $l) {
            $t = (array)($n[$l] ?? []);
            // Le français est obligatoire ; l'anglais est facultatif (le site affiche alors le français).
            $x[$l] = $l === 'fr' ? ['title' => need(s($t['title'] ?? '', 160), "$w : titre ($l)"), 'summary' => need(s($t['summary'] ?? '', 400), "$w : résumé ($l)")] : ['title' => s($t['title'] ?? '', 160), 'summary' => s($t['summary'] ?? '', 400)];
            if ($b = lines($t['body'] ?? [], 40, 4000)) $x[$l]['body'] = $b;
            if ($p = lines($t['points'] ?? [], 20, 300)) $x[$l]['points'] = $p;
        }
        $o['news'][] = $x;
    }
    $seen = [];
    foreach (array_slice((array)($in['events'] ?? []), 0, 1000) as $i => $e) {
        $w = 'Événement n°' . ($i + 1); $e = (array)$e;
        $x = common($e, $seen, $w);
        $x['reason'] = enum($e['reason'] ?? null, REASONS, "$w (motif)");
        if ($d = dt($e['date'] ?? null, "$w (date)")) $x['date'] = $d;
        if ($d2 = dt($e['endDate'] ?? null, "$w (date de fin)")) { if (!isset($x['date']) || $d2 < $x['date']) throw new InvalidArgumentException("$w : la date de fin doit suivre la date de début."); if ($d2 !== $x['date']) $x['endDate'] = $d2; }
        if ($t = s($e['time'] ?? '', 40)) { if (!isset($x['date'])) throw new InvalidArgumentException("$w : l'horaire nécessite une date."); $x['time'] = $t; }
        media($e, $x, $w);
        foreach (['fr', 'en'] as $l) {
            $t = (array)($e[$l] ?? []);
            $x[$l] = $l === 'fr' ? ['title' => need(s($t['title'] ?? '', 160), "$w : titre ($l)"), 'summary' => need(s($t['summary'] ?? '', 400), "$w : résumé ($l)"), 'place' => need(s($t['place'] ?? '', 160), "$w : lieu ($l)")] : ['title' => s($t['title'] ?? '', 160), 'summary' => s($t['summary'] ?? '', 400), 'place' => s($t['place'] ?? '', 160)];
            if ($b = lines($t['body'] ?? [], 40, 4000)) $x[$l]['body'] = $b;
        }
        $o['events'][] = $x;
    }
    $seen = [];
    foreach (array_slice((array)($in['announcements'] ?? []), 0, 300) as $i => $a) {
        $w = 'Annonce n°' . ($i + 1); $a = (array)$a;
        $x = common($a, $seen, $w); unset($x['archived']);
        $x['type'] = enum($a['type'] ?? null, ANN_TYPES, "$w (type)");
        $x['display'] = enum($a['display'] ?? 'banner', ANN_DISPLAYS, "$w (affichage)", 'banner');
        $x['theme'] = enum($a['theme'] ?? 'teal', ANN_THEMES, "$w (couleur)", 'teal');
        if (($a['overlay'] ?? true) === false) $x['overlay'] = false;
        if ($p = local_path($a['image'] ?? null, "$w (image)")) $x['image'] = $p;
        if ($p = local_path($a['imageMobile'] ?? null, "$w (image mobile)")) $x['imageMobile'] = $p;
        if ($d = dt($a['startDate'] ?? null, "$w (début)")) $x['startDate'] = $d;
        if ($d = dt($a['endDate'] ?? null, "$w (fin)")) { if (isset($x['startDate']) && $d < $x['startDate']) throw new InvalidArgumentException("$w : la date de fin doit suivre la date de début."); $x['endDate'] = $d; }
        if (!empty($a['route'])) $x['route'] = enum($a['route'], LINK_ROUTES, "$w (page liée)");
        elseif ($u = https_url($a['url'] ?? null, "$w (lien)")) $x['url'] = $u;
        foreach (['fr', 'en'] as $l) {
            $t = (array)($a[$l] ?? []);
            $x[$l] = ['title' => need(s($t['title'] ?? '', 160), "$w : titre ($l)")];
            foreach (['text' => 300, 'cta' => 60, 'alt' => 200] as $k => $max) if ($v = s($t[$k] ?? '', $max)) $x[$l][$k] = $v;
        }
        if (($x['overlay'] ?? true) === false) {
            if (empty($x['image']) && empty($x['imageMobile'])) throw new InvalidArgumentException("$w : « image seule » nécessite une image.");
            foreach (['fr', 'en'] as $l) if (empty($x[$l]['alt'])) throw new InvalidArgumentException("$w : décrivez l'image ($l) pour l'accessibilité.");
        }
        $o['announcements'][] = $x;
    }
    $brands = [];
    foreach (array_slice((array)($in['partners'] ?? []), 0, 80) as $b) { $t = s($b, 60); if ($t !== '' && !in_array($t, $brands, true)) $brands[] = $t; }
    $o['partners'] = $brands;
    $logos = [];
    $inLogos = is_array($in['partnerLogos'] ?? null) ? $in['partnerLogos'] : [];
    foreach ($brands as $b) {
        $lp = local_path($inLogos[$b] ?? '', 'Logo « ' . $b . ' »');
        if ($lp === null) continue;
        if (!preg_match('#\.(png|jpe?g|webp|gif)$#i', $lp)) throw new InvalidArgumentException('Logo « ' . $b . ' » : le fichier doit être une image (PNG, JPG, WebP).');
        $logos[$b] = $lp;
    }
    $o['partnerLogos'] = (object)$logos;
    $info = [];
    $inInfo = is_array($in['partnerInfo'] ?? null) ? $in['partnerInfo'] : [];
    foreach ($brands as $b) {
        $pi = is_array($inInfo[$b] ?? null) ? $inInfo[$b] : [];
        $e = [];
        if ($u = https_url($pi['url'] ?? null, 'Site de « ' . $b . ' »')) $e['url'] = $u;
        if (($t = s($pi['fr'] ?? '', 220)) !== '') $e['fr'] = $t;
        if (($t = s($pi['en'] ?? '', 220)) !== '') $e['en'] = $t;
        if (($pi['hidden'] ?? false) === true) $e['hidden'] = true;
        if (($pi['group'] ?? '') === 'logistics') $e['group'] = 'logistics';
        if ($e) $info[$b] = $e;
    }
    $o['partnerInfo'] = (object)$info;
    $heroes = [];
    $inHeroes = is_array($in['heroes'] ?? null) ? $in['heroes'] : [];
    foreach (['home', 'equipment', 'consumables', 'sectors', 'about'] as $hk) {
        $h = is_array($inHeroes[$hk] ?? null) ? $inHeroes[$hk] : [];
        $hp = local_path($h['image'] ?? '', "Image d'en-tête ($hk)");
        if ($hp === null) continue;
        if (!preg_match('#\.(png|jpe?g|webp|gif)$#i', $hp)) throw new InvalidArgumentException("Image d'en-tête ($hk) : le fichier doit être une image (PNG, JPG, WebP).");
        $e = ['image' => $hp];
        $fo = (string)($h['focus'] ?? '');
        if (in_array($fo, ['top left', 'top', 'top right', 'left', 'right', 'bottom left', 'bottom', 'bottom right'], true)) $e['focus'] = $fo;
        $ha = is_array($h['alt'] ?? null) ? $h['alt'] : [];
        $alt = [];
        foreach (['fr', 'en'] as $l) if (($t = s($ha[$l] ?? '', 200)) !== '') $alt[$l] = $t;
        if ($alt) $e['alt'] = $alt;
        $heroes[$hk] = $e;
    }
    $o['heroes'] = (object)$heroes;
    $pdf = local_path($in['catalogPdf'] ?? '', 'Catalogue PDF');
    if ($pdf !== null && !str_ends_with(strtolower($pdf), '.pdf')) throw new InvalidArgumentException('Catalogue PDF : le fichier doit être un PDF.');
    $o['catalogPdf'] = $pdf ?? '';
    return $o;
}

function backups_list(string $private): array {
    $o = [];
    foreach (glob($private . '/backups/content-*.json') ?: [] as $f) {
        if (preg_match('/content-(\d{8}-\d{6})-r(\d+)(-m)?\.json$/', $f, $m)) {
            $j = read_json_file($f);
            $o[] = ['id' => basename($f, '.json'), 'time' => date('c', (int)filemtime($f)), 'rev' => (int)$m[2], 'size' => filesize($f), 'manual' => !empty($m[3]),
                'valid' => is_array($j) && isset($j['news'], $j['events']),
                'counts' => is_array($j) ? ['news' => count((array)($j['news'] ?? [])), 'events' => count((array)($j['events'] ?? [])), 'announcements' => count((array)($j['announcements'] ?? [])), 'partners' => count((array)($j['partners'] ?? []))] : null];
        }
    }
    usort($o, fn($a, $b) => strcmp($b['id'], $a['id']));
    return $o;
}
function save_content(array $clean, string $dataDir, string $private, ?int $baseRev): array {
    $file = $dataDir . '/content.json';
    if (!is_dir($dataDir)) @mkdir($dataDir, 0755, true);
    $lock = fopen($private . '/save.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) fail('Enregistrement impossible (verrou).', 500);
    $cur = read_json_file($file);
    $curRev = (int)($cur['rev'] ?? 0);
    if ($cur !== null && $baseRev !== null && $baseRev !== $curRev) { flock($lock, LOCK_UN); fail("Le contenu a été modifié ailleurs (version $curRev). Rechargez la page avant d'enregistrer.", 409); }
    if ($cur !== null) {
        write_atomic($private . '/backups/content-' . date('Ymd-His') . '-r' . $curRev . '.json', json_encode($cur, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        // Seules les sauvegardes automatiques sont purgées : les sauvegardes manuelles sont conservées.
        $auto = array_values(array_filter(backups_list($private), fn($b) => empty($b['manual'])));
        foreach (array_slice($auto, KEEP_BACKUPS) as $b) @unlink($private . '/backups/' . $b['id'] . '.json');
    }
    $clean['rev'] = $curRev + 1;
    $clean['updatedAt'] = date('c');
    write_atomic($file, json_encode($clean, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
    flock($lock, LOCK_UN);
    return ['rev' => $clean['rev'], 'updatedAt' => $clean['updatedAt']];
}

// ---------- Actions publiques ----------
if ($action === 'status') {
    $configured = is_file($ADMIN_FILE);
    out(['ok' => true, 'configured' => $configured, 'setupEnabled' => !$configured && SETUP_CODE !== '', 'authed' => !empty($_SESSION['auth']) && time() - (int)($_SESSION['t'] ?? 0) <= SESSION_MINUTES * 60,
        'csrf' => $_SESSION['csrf'], 'limits' => ['imageMb' => MAX_IMAGE_MB, 'videoMb' => MAX_VIDEO_MB, 'pdfMb' => MAX_PDF_MB]]);
}
if ($method !== 'POST' && !in_array($action, ['load', 'media', 'backups', 'account'], true)) fail('Méthode non autorisée.', 405);

if ($action === 'setup') {
    if (is_file($ADMIN_FILE)) fail("L'administration est déjà configurée.", 409);
    if (SETUP_CODE === '') fail("Installation désactivée : renseignez SETUP_CODE dans api/config.php.", 403);
    attempts_check($PRIVATE);
    $b = body();
    if (!hash_equals(SETUP_CODE, (string)($b['code'] ?? ''))) { attempts_check($PRIVATE, true); usleep(400000); fail("Code d'installation incorrect.", 403); }
    $pw = (string)($b['password'] ?? '');
    if (mb_strlen($pw) < 10) fail('Le mot de passe doit contenir au moins 10 caractères.');
    write_atomic($ADMIN_FILE, json_encode(['hash' => password_hash($pw, PASSWORD_DEFAULT), 'created' => date('c')]));
    session_regenerate_id(true); $_SESSION['csrf'] = bin2hex(random_bytes(32)); $_SESSION['auth'] = true; $_SESSION['t'] = time(); $_SESSION['login'] = time();
    out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
}
if ($action === 'login') {
    $adm = read_json_file($ADMIN_FILE);
    if (!$adm) fail("L'administration n'est pas encore configurée.", 409);
    attempts_check($PRIVATE);
    $b = body();
    if (!password_verify((string)($b['password'] ?? ''), (string)($adm['hash'] ?? ''))) { attempts_check($PRIVATE, true); usleep(500000); fail('Mot de passe incorrect.', 401); }
    session_regenerate_id(true); $_SESSION['csrf'] = bin2hex(random_bytes(32)); $_SESSION['auth'] = true; $_SESSION['t'] = time(); $_SESSION['login'] = time();
    out(['ok' => true, 'csrf' => $_SESSION['csrf']]);
}
if ($action === 'logout') { $_SESSION = []; session_destroy(); out(['ok' => true]); }

// ---------- Actions réservées à l'administrateur ----------
require_auth();

switch ($action) {
    case 'load': {
        $c = read_json_file($DATA . '/content.json');
        out(['ok' => true, 'content' => $c, 'rev' => (int)($c['rev'] ?? 0)]);
    }
    case 'save': {
        $b = body();
        try { $clean = clean_content((array)($b['content'] ?? [])); } catch (InvalidArgumentException $e) { fail($e->getMessage(), 422); }
        $res = save_content($clean, $DATA, $PRIVATE, isset($b['baseRev']) ? (int)$b['baseRev'] : null);
        out(['ok' => true] + $res);
    }
    case 'upload': {
        $f = $_FILES['file'] ?? null;
        if (!$f || !is_array($f) || ($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            $code = (int)($f['error'] ?? 4);
            fail($code === UPLOAD_ERR_INI_SIZE || $code === UPLOAD_ERR_FORM_SIZE ? "Fichier trop volumineux pour ce serveur (voir upload_max_filesize / post_max_size dans php.ini)." : 'Téléversement impossible.', 400);
        }
        if (!is_uploaded_file($f['tmp_name'])) fail('Fichier invalide.');
        $fi = new finfo(FILEINFO_MIME_TYPE);
        $mime = (string)$fi->file($f['tmp_name']);
        $map = ['image/jpeg' => ['jpg', MAX_IMAGE_MB], 'image/png' => ['png', MAX_IMAGE_MB], 'image/webp' => ['webp', MAX_IMAGE_MB], 'image/gif' => ['gif', MAX_IMAGE_MB], 'video/mp4' => ['mp4', MAX_VIDEO_MB], 'application/pdf' => ['pdf', MAX_PDF_MB]];
        if (!isset($map[$mime])) fail('Format non accepté. Autorisés : JPG, PNG, WebP, GIF, MP4 et PDF.', 415);
        [$ext, $maxMb] = $map[$mime];
        if ($f['size'] > $maxMb * 1024 * 1024) fail("Fichier trop volumineux (maximum $maxMb Mo pour ce type).", 413);
        if (str_starts_with($mime, 'image/')) {
            $info = @getimagesize($f['tmp_name']);
            if (!$info || $info[0] < 1 || $info[1] < 1 || $info[0] > 8000 || $info[1] > 8000) fail('Image invalide ou trop grande (8000 px maximum).', 415);
        }
        $orig = pathinfo((string)($f['name'] ?? ''), PATHINFO_FILENAME);
        $base = strtolower(trim((string)preg_replace('/[^a-z0-9]+/', '-', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $orig) ?: $orig)), '-'));
        $base = substr($base !== '' ? $base : 'fichier', 0, 32);
        $name = date('Ymd') . '-' . $base . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
        if (!is_dir($UPLOADS) && !@mkdir($UPLOADS, 0755, true)) fail("Dossier uploads/ introuvable ou non inscriptible.", 500);
        if (!move_uploaded_file($f['tmp_name'], $UPLOADS . '/' . $name)) fail("Enregistrement impossible (droits d'écriture sur uploads/ ?).", 500);
        @chmod($UPLOADS . '/' . $name, 0644);
        out(['ok' => true, 'url' => '/uploads/' . $name, 'name' => $name, 'size' => (int)$f['size'], 'mime' => $mime]);
    }
    case 'media': {
        $o = [];
        $types = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'mp4' => 'video/mp4', 'pdf' => 'application/pdf'];
        foreach (glob($UPLOADS . '/*') ?: [] as $p) {
            $n = basename($p); $e = strtolower(pathinfo($n, PATHINFO_EXTENSION));
            if (is_file($p) && isset($types[$e])) $o[] = ['name' => $n, 'url' => '/uploads/' . $n, 'size' => filesize($p), 'mime' => $types[$e], 'time' => date('c', (int)filemtime($p))];
        }
        usort($o, fn($a, $b) => strcmp($b['time'], $a['time']));
        out(['ok' => true, 'files' => $o]);
    }
    case 'delete_media': {
        $n = (string)(body()['name'] ?? '');
        if (!preg_match('/^[a-z0-9][a-z0-9._-]{0,120}$/', $n) || !is_file($UPLOADS . '/' . $n)) fail('Fichier introuvable.', 404);
        @unlink($UPLOADS . '/' . $n);
        out(['ok' => true]);
    }
    case 'account': {
        $adm = read_json_file($ADMIN_FILE) ?? [];
        $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
        out(['ok' => true, 'passwordChanged' => $adm['changed'] ?? null, 'created' => $adm['created'] ?? null, 'sessionMinutes' => SESSION_MINUTES, 'https' => $https, 'loginAt' => isset($_SESSION['login']) ? date('c', (int)$_SESSION['login']) : null]);
    }
    case 'backups': out(['ok' => true, 'backups' => backups_list($PRIVATE)]);
    case 'backup_now': {
        $cur = read_json_file($DATA . '/content.json');
        if (!is_array($cur)) fail("Aucun contenu publié à sauvegarder : publiez d'abord une modification.", 409);
        $manual = array_values(array_filter(backups_list($PRIVATE), fn($b) => !empty($b['manual'])));
        foreach (array_slice($manual, 19) as $b) @unlink($PRIVATE . '/backups/' . $b['id'] . '.json'); // 20 sauvegardes manuelles au maximum
        $id = 'content-' . date('Ymd-His') . '-r' . (int)($cur['rev'] ?? 0) . '-m';
        write_atomic($PRIVATE . '/backups/' . $id . '.json', json_encode($cur, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
        out(['ok' => true, 'id' => $id]);
    }
    case 'delete_backup': {
        $id = (string)(body()['id'] ?? '');
        if (!preg_match('/^content-\d{8}-\d{6}-r\d+(-m)?$/', $id) || !is_file($PRIVATE . '/backups/' . $id . '.json')) fail('Sauvegarde introuvable.', 404);
        @unlink($PRIVATE . '/backups/' . $id . '.json');
        out(['ok' => true]);
    }
    case 'restore': {
        $id = (string)(body()['id'] ?? '');
        if (!preg_match('/^content-\d{8}-\d{6}-r\d+(-m)?$/', $id) || !is_file($PRIVATE . '/backups/' . $id . '.json')) fail('Sauvegarde introuvable.', 404);
        $old = read_json_file($PRIVATE . '/backups/' . $id . '.json') ?? [];
        try { $clean = clean_content($old); } catch (InvalidArgumentException $e) { fail('Sauvegarde invalide : ' . $e->getMessage(), 422); }
        $res = save_content($clean, $DATA, $PRIVATE, null);
        out(['ok' => true] + $res);
    }
    case 'password': {
        $b = body(); $adm = read_json_file($ADMIN_FILE);
        if (!$adm || !password_verify((string)($b['current'] ?? ''), (string)($adm['hash'] ?? ''))) { usleep(500000); fail('Mot de passe actuel incorrect.', 401); }
        $new = (string)($b['new'] ?? '');
        if (mb_strlen($new) < 10) fail('Le nouveau mot de passe doit contenir au moins 10 caractères.');
        $adm['hash'] = password_hash($new, PASSWORD_DEFAULT); $adm['changed'] = date('c');
        write_atomic($ADMIN_FILE, json_encode($adm));
        session_regenerate_id(true);
        out(['ok' => true]);
    }
    default: fail('Action inconnue.', 404);
}
