<?php
// Réception du formulaire de contact (hébergement PHP requis).
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
ini_set('display_errors', '0');
date_default_timezone_set('Africa/Dakar');

// ===== À PERSONNALISER AVANT PUBLICATION =====
$TO     = 'contact.afrilames@gmail.com';   // destinataire des demandes
$FROM   = 'contact.afrilames@gmail.com';   // expéditeur provisoire : à remplacer par une adresse de VOTRE domaine dès qu'il existe (SPF/DKIM)
$SECRET = 'CHANGER-CETTE-VALEUR-PAR-UNE-CHAINE-ALEATOIRE'; // clé de signature du délai anti-robot
// Créneaux de rendez-vous : à garder identiques à RDV dans lib/site.ts
$SLOTS_WEEK = array('08:30', '09:30', '10:30', '11:30', '14:00', '15:00', '16:00', '17:00');
$SLOTS_SAT  = array('09:00', '10:00', '11:00', '12:00');
$RDV_MAX_DAYS = 90;
// =============================================

function out($c, $a) { http_response_code($c); echo json_encode($a); exit; }
function v($k, $n) { return isset($_POST[$k]) && is_string($_POST[$k]) ? substr(trim(preg_replace('/[\r\n]+/', ' ', $_POST[$k])), 0, $n) : ''; }
function sign($ts, $secret) { return hash_hmac('sha256', (string)$ts, $secret); }
function limited($ip) { // 5 envois par heure et par adresse IP
  $f = sys_get_temp_dir() . '/labo_rl_' . md5($ip);
  $now = time(); $a = array();
  if (is_file($f)) { $j = json_decode(@file_get_contents($f), true); if (is_array($j)) { foreach ($j as $x) { if ($x > $now - 3600) $a[] = $x; } } }
  if (count($a) >= 5) return true;
  $a[] = $now; @file_put_contents($f, json_encode($a), LOCK_EX);
  return false;
}

// Jeton horodaté et signé, demandé par la page au chargement.
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['token'])) {
  $ts = time();
  out(200, array('t' => $ts, 's' => sign($ts, $SECRET)));
}

$en = v('lang', 5) === 'en';
$m = function ($fr, $e) use ($en) { return $en ? $e : $fr; };

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, array('error' => $m('Méthode non autorisée.', 'Method not allowed.')));

// Champ piège rempli : on répond « ok » sans rien envoyer.
if (v('website', 200) !== '') out(200, array('ok' => true));

// Contrôle du jeton : signature valide, au moins 3 s de remplissage, valable 24 h.
$ts = (int)v('t', 12);
if ($ts <= 0 || !hash_equals(sign($ts, $SECRET), v('s', 64))) out(400, array('error' => $m('Session invalide. Merci de recharger la page.', 'Invalid session. Please reload the page.')));
$age = time() - $ts;
if ($age < 3) out(400, array('error' => $m('Merci de patienter quelques secondes puis de renvoyer.', 'Please wait a few seconds and send again.')));
if ($age > 86400) out(400, array('error' => $m('Page expirée. Merci de la recharger.', 'Page expired. Please reload it.')));

$name = v('name', 120); $first = v('firstName', 120); $email = v('email', 200);
$msg = isset($_POST['message']) && is_string($_POST['message']) ? substr(trim($_POST['message']), 0, 5000) : '';
if ($name === '' || $first === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($msg) < 10 || v('consent', 5) !== 'oui')
  out(400, array('error' => $m('Veuillez vérifier les champs du formulaire.', 'Please check the form fields.')));

// Demande de rendez-vous : date valide (du lundi au samedi, de demain à +90 jours) et créneau proposé.
$rdv = v('rdv', 1) === '1';
$rdvDate = ''; $rdvTime = ''; $rdvAlt = '';
if ($rdv) {
  $rdvDate = v('rdvDate', 10); $rdvTime = v('rdvTime', 5); $rdvAlt = v('rdvAlt', 10);
  $dt = DateTime::createFromFormat('!Y-m-d', $rdvDate);
  $ok = $dt && $dt->format('Y-m-d') === $rdvDate;
  if ($ok) {
    $days = (int)(new DateTime('today'))->diff($dt)->format('%r%a');
    $dow = (int)$dt->format('N'); // 1 = lundi … 7 = dimanche
    $ok = $days >= 1 && $days <= $RDV_MAX_DAYS && $dow <= 6 && in_array($rdvTime, $dow === 6 ? $SLOTS_SAT : $SLOTS_WEEK, true);
  }
  if (!$ok) out(400, array('error' => $m('Date ou créneau indisponible. Merci d\'en choisir un autre.', 'Date or time slot unavailable. Please choose another.')));
  if ($rdvAlt !== '') { $a = DateTime::createFromFormat('!Y-m-d', $rdvAlt); if (!$a || $a->format('Y-m-d') !== $rdvAlt) $rdvAlt = ''; }
}

$ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'x';
if (limited($ip)) out(429, array('error' => $m('Trop de demandes. Merci de réessayer plus tard ou de nous contacter directement.', 'Too many requests. Please try again later or contact us directly.')));

$type = v('type', 60); if ($type === '') $type = 'Demande de devis';
if ($rdv) {
  $type = 'Demande de rendez-vous';
  $body = "Type: $type\nMotif: " . v('service', 80) . "\nFormat: " . v('rdvMode', 40) . "\nDate souhaitée: $rdvDate à $rdvTime\nAutre date possible: " . ($rdvAlt !== '' ? $rdvAlt : '-') . "\nNom: $name $first\nE-mail: $email\nTél: " . v('phone', 40) . "\nStructure: " . v('address', 240) . "\n\nObjet :\n$msg";
} else {
  $body = "Type: $type\nNom: $name $first\nE-mail: $email\nTél: " . v('phone', 40) . "\nStructure: " . v('address', 240) . "\nGamme: " . v('service', 80) . "\n\n$msg";
}
$h = "From: =?UTF-8?B?" . base64_encode('Site web') . "?= <$FROM>\r\nReply-To: $email\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8";
$subject = '=?UTF-8?B?' . base64_encode($type . ' - ' . $name . ($rdv ? ' - ' . $rdvDate . ' ' . $rdvTime : '')) . '?=';
$params = filter_var($FROM, FILTER_VALIDATE_EMAIL) ? '-f' . $FROM : '';
if (@mail($TO, $subject, $body, $h, $params)) out(200, array('ok' => true));
out(500, array('error' => $m('Envoi impossible. Merci de nous contacter directement.', 'Unable to send. Please contact us directly.')));
