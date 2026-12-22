<?php
declare(strict_types=1);
/*
 * Beatty Parents' Space: the server.
 * Plain PHP 8, no database and no libraries. Data is kept as JSON in api/data/.
 * Sign in is by Singpass where it is set up (see singpass.php). The server keeps only a keyed hash of the
 * Singpass identifier: no NRIC, no name, no contact details. Staff have roles; parents have saved choices.
 * Call it as api/?r=<route>. The contract is described in parents/SERVER.md.
 */
const API = '0.9';
$cfg = ['data' => __DIR__ . '/data', 'seed' => __DIR__ . '/../content/2026.json'];
if (is_file(__DIR__ . '/config.php')) $cfg = array_merge($cfg, (array) require __DIR__ . '/config.php');
if (getenv('BPS_DATA')) $cfg['data'] = getenv('BPS_DATA');
date_default_timezone_set($cfg['timezone'] ?? 'Asia/Singapore');
define('DATA', rtrim($cfg['data'], '/'));
define('SEED', $cfg['seed']);
require __DIR__ . '/singpass.php';
const GUARD = "<?php http_response_code(404); exit; ?>\n";
const ROLES = ['leader', 'contributor'];
const GROUPS = ['school', 'psg', 'alumni'];

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

/* ---------- storage ---------- */
function boot(): void {
  if (!is_dir(DATA)) @mkdir(DATA, 0700, true);
  foreach (['sessions', 'versions', 'media'] as $d) if (!is_dir(DATA . "/$d")) @mkdir(DATA . "/$d", 0700, true);
  if (!is_file(DATA . '/.htaccess')) @file_put_contents(DATA . '/.htaccess', "Require all denied\nDeny from all\n");
  if (!is_file(DATA . '/secret.php')) put('secret', bin2hex(random_bytes(32)));
  if (!get('users', []) && !is_file(DATA . '/setup-key.txt.php')) @file_put_contents(DATA . '/setup-key.txt.php', GUARD . bin2hex(random_bytes(12)) . "\n");
}
function path(string $n): string { return DATA . '/' . $n . '.php'; }
function get(string $n, $def = null) {
  $f = path($n); if (!is_file($f)) return $def;
  $s = (string) file_get_contents($f); $s = substr($s, strlen(GUARD));
  $v = json_decode($s, true); return $v === null ? $def : $v;
}
function put(string $n, $v): void {
  $f = path($n); $t = $f . '.' . bin2hex(random_bytes(4)) . '.tmp'; $j = json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  if ($j === false) fail('That could not be saved.', 500); $d = GUARD . $j;
  /* A full disk must never replace a good file with a short one. */
  if (@file_put_contents($t, $d) !== strlen($d) || !@rename($t, $f)) { @unlink($t); fail('The server could not save just now. Nothing was changed.', 500); }
}
/* Read, change and write one file under a lock, so two people saving at once cannot lose work. */
function mutate(string $n, $def, callable $fn) {
  $l = fopen(DATA . '/' . str_replace('/', '_', $n) . '.lock', 'c'); flock($l, LOCK_EX);
  try {
    $f = path($n); if (is_file($f) && filesize($f) > 0) { $raw = substr((string) file_get_contents($f), strlen(GUARD)); if ($raw !== 'null' && json_decode($raw, true) === null) fail('A data file on the server is damaged. Nothing was changed. Please restore it from a backup.', 500); }
    $v = get($n, $def); $r = $fn($v); if (!(is_array($r) && (isset($r['error']) || isset($r['clash'])))) put($n, $v); return $r; } finally { flock($l, LOCK_UN); fclose($l); }
}

/* ---------- plumbing ---------- */
function out($d, int $code = 200): never { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(string $m, int $code = 400): never { out(['error' => $m], $code); }
function body(): array {
  $raw = file_get_contents('php://input', false, null, 0, 700000);
  $j = json_decode($raw ?: '{}', true); if (!is_array($j)) fail('Bad request'); return $j;
}
function str($v, int $max, bool $need = false): string {
  $s = trim(is_string($v) ? $v : ''); $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $s) ?? '';
  if ($need && $s === '') fail('Please fill in every required field'); return mb_substr($s, 0, $max);
}
function paras($v, int $max = 12): array { $o = []; foreach ((array) $v as $p) { $p = str($p, 1500); if ($p !== '') $o[] = $p; } return array_slice($o, 0, $max); }
function levels($v): array { $o = []; foreach ((array) $v as $n) { $n = (int) $n; if ($n >= 1 && $n <= 5) $o[$n] = $n; } sort($o); return array_values($o); }
function who(): string {
  $ip = $_SERVER['REMOTE_ADDR'] ?? ''; $bin = @inet_pton($ip); if ($bin !== false && strlen($bin) === 16) $ip = bin2hex(substr($bin, 0, 8));   // one IPv6 household, not one address
  return substr(hash('sha256', $ip . get('secret', '')), 0, 16);
}
/* Shapes a parent's saved choices: nothing but what the page itself writes is ever stored or sent back. */
/* Stored choices come back from disk as plain arrays: an empty set must still leave as {} and not []. */
function sendState($s) { if (!is_array($s)) return null; foreach (['done', 'pulsed'] as $k) $s[$k] = (object) ($s[$k] ?? []); return $s; }
function cleanState($s): array {
  $s = is_array($s) ? $s : []; $set = function ($v, int $max): object { $o = []; foreach ((array) $v as $k => $x) { if (count($o) >= $max) break; if ($x) $o[mb_substr((string) $k, 0, 40)] = 1; } return (object) $o; };
  $list = function ($v, int $max, int $len): array { $o = []; foreach ((array) $v as $x) if (is_string($x) && $x !== '' && count($o) < $max) $o[] = mb_substr($x, 0, $len); return $o; };
  return ['levels' => levels($s['levels'] ?? []), 'done' => $set($s['done'] ?? [], 400), 'pulsed' => $set($s['pulsed'] ?? [], 20), 'saved' => $list($s['saved'] ?? [], 300, 200), 'hidden' => $list($s['hidden'] ?? [], 100, 40),
    'anon' => preg_replace('/[^A-Za-z0-9-]/', '', mb_substr(is_string($s['anon'] ?? null) ? $s['anon'] : '', 0, 64)), 'big' => !empty($s['big']), 't' => (int) min(max((float) ($s['t'] ?? 0), 0), (microtime(true) + 60) * 1000)];
}
function rate(string $bucket, int $max, int $secs, ?string $key = null, bool $count = true): void {
  $k = $bucket . ':' . ($key ?? who()); $now = time();
  if (!$count) { if (count(array_filter(get('rate', [])[$k] ?? [], fn($t) => $t > $now - $secs)) >= $max) fail('Too many tries. Please wait a little and try again.', 429); return; }
  $ok = mutate('rate', [], function (&$r) use ($k, $max, $secs, $now) {
    foreach ($r as $key => $hits) { $r[$key] = array_values(array_filter($hits, fn($t) => $t > $now - 86400)); if (!$r[$key]) unset($r[$key]); }
    $recent = array_filter($r[$k] ?? [], fn($t) => $t > $now - $secs);
    if (count($recent) >= $max) return false; $r[$k][] = $now; return true;
  });
  if (!$ok) fail('Too many tries. Please wait a little and try again.', 429);
}
function audit(string $what, ?array $u = null): void {
  mutate('audit', [], function (&$a) use ($what, $u) { array_unshift($a, ['at' => date('c'), 'by' => $u['name'] ?? 'system', 'what' => $what]); $a = array_slice($a, 0, 300); });
}
function uid(): string { return bin2hex(random_bytes(6)); }

/* ---------- staff sessions ---------- */
function session(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  session_save_path(DATA . '/sessions'); session_name('bps');
  $https = (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => $https]);
  ini_set('session.use_strict_mode', '1'); ini_set('session.gc_maxlifetime', '28800'); ini_set('session.gc_probability', '1'); ini_set('session.gc_divisor', '100');
  session_start();
  if ((isset($_SESSION['seen']) && time() - $_SESSION['seen'] > 28800) || (isset($_SESSION['born']) && time() - $_SESSION['born'] > 43200)) { $_SESSION = []; }
  $_SESSION['seen'] = time(); $_SESSION['born'] ??= time();
}
function user(): ?array {
  if (!isset($_COOKIE['bps'])) return null; session(); $id = $_SESSION['uid'] ?? null; if (!$id) return null;
  foreach (get('users', []) as $u) if ($u['id'] === $id && !empty($u['active']) && ($u['sv'] ?? 0) === ($_SESSION['sv'] ?? 0)) return $u;
  return null;
}
function staff(?string $role = null): array {
  $u = user(); if (!$u) fail('Please sign in', 401);
  if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET' && !hash_equals($_SESSION['csrf'] ?? '', $_SERVER['HTTP_X_CSRF'] ?? '')) fail('Your session has expired. Please sign in again.', 403);
  if ($role && $u['role'] !== $role) fail('This needs a school leader', 403);
  return $u;
}
function pub(array $u): array { return ['id' => $u['id'], 'name' => $u['name'], 'email' => $u['email'] ?? '', 'role' => $u['role'], 'group' => $u['group'], 'active' => !empty($u['active']), 'linked' => !empty($u['sp']), 'invited' => !empty($u['invite']) && $u['invite']['until'] > time()]; }
function signIn(array $u): void { session(); session_regenerate_id(true); unset($_SESSION['sp']); $_SESSION['born'] = time(); $_SESSION['uid'] = $u['id']; $_SESSION['sv'] = $u['sv'] ?? 0; $_SESSION['csrf'] = bin2hex(random_bytes(16)); audit('Signed in', $u); }
function passwords(): bool {
  global $cfg; if (isset($cfg['password_login'])) return (bool) $cfg['password_login']; if (!sp_cfg()) return true;
  foreach (get('users', []) as $u) if (!empty($u['active']) && !empty($u['hash']) && empty($u['sp'])) return true;   // nobody is locked out by switching Singpass on
  return false;
}

/* ---------- parents: an account is a keyed hash of the Singpass identifier, and nothing else ---------- */
function pidOf(string $sub): string { return substr(hash_hmac('sha256', $sub, (string) get('secret', '')), 0, 32); }
function settings(): array { return (array) get('settings', []) + ['access' => 'open', 'join' => '', 'epoch' => 1]; }
function parentId(): ?string { if (!isset($_COOKIE['bps'])) return null; session(); return $_SESSION['pid'] ?? null; }
function isMember(?string $pid): bool { if (user()) return true; if (!$pid) return false; $p = get('parents', [])[$pid] ?? null; return $p && ($p['epoch'] ?? 0) === settings()['epoch']; }
function parentNeed(): string {
  $pid = parentId(); if (!$pid) fail('Please sign in with Singpass', 401);
  if (!hash_equals($_SESSION['pcsrf'] ?? '', $_SERVER['HTTP_X_CSRF'] ?? '')) fail('Please reload the page and try again.', 403);
  return $pid;
}
function joinCode(): string { $w = ['amber', 'anchor', 'arte', 'atlas', 'banyan', 'beacon', 'bee', 'bloom', 'brave', 'bridge', 'bright', 'calm', 'cedar', 'clover', 'comet', 'coral', 'crest', 'dawn', 'delta', 'dream', 'ember', 'fern', 'field', 'flame', 'forest', 'garden', 'gentle', 'glow', 'gold', 'grace', 'harbour', 'harmony', 'heart', 'hive', 'honey', 'honour', 'island', 'jade', 'kind', 'lantern', 'leaf', 'light', 'lotus', 'maple', 'meadow', 'mindful', 'navy', 'north', 'oak', 'ocean', 'orchid', 'path', 'pearl', 'quiet', 'river', 'skill', 'spark', 'steady', 'stone', 'summit', 'sunrise', 'thrive', 'together', 'willow']; return $w[random_int(0, 63)] . '-' . $w[random_int(0, 63)] . '-' . random_int(10000, 99999); }
function go(string $page, string $flag): never { header('Content-Type: text/html; charset=utf-8'); header('Location: ../' . $page . '?signin=' . $flag, true, 302); exit; }
function goodPassword(string $p): void { if (mb_strlen($p) < 10) fail('Choose a password of at least 10 characters'); }

/* ---------- content ---------- */
/* One content file for each school year. The year's theme (HEART in 2026, REACH in 2027) lives inside its file. */
function years(): array {
  $ys = []; foreach (array_merge(glob(dirname(SEED) . '/[0-9][0-9][0-9][0-9].json') ?: [], glob(DATA . '/seed-[0-9][0-9][0-9][0-9].json') ?: [], glob(DATA . '/content-[0-9][0-9][0-9][0-9].php') ?: []) as $f) if (preg_match('/(\d{4})\.(json|php)$/', $f, $m)) $ys[(int) $m[1]] = 1;
  ksort($ys); return array_keys($ys);
}
function year(): int {
  $ys = years(); if (!$ys) fail('No content has been published yet', 503); $y = (int) ($_GET['y'] ?? 0); if (in_array($y, $ys, true)) return $y;
  $now = (int) date('Y'); if (in_array($now, $ys, true)) return $now; $past = array_filter($ys, fn($x) => $x < $now); return $past ? max($past) : $ys[0];
}
function content(int $y): array {
  $c = get("content-$y");
  if (!$c) { $seed = json_decode((string) (@file_get_contents(dirname(SEED) . "/$y.json") ?: @file_get_contents(DATA . "/seed-$y.json")), true); if (!$seed) fail('No content has been published yet', 503); $c = ['v' => 0, 'at' => date('c'), 'by' => 'Seed file', 'note' => 'From the content file', 'content' => $seed]; }
  return $c;
}
/* Members only: the content file must not sit beside the page, on any kind of host. It is kept in the data folder and put back if the space reopens. */
function sealSeed(): bool {
  $ok = true; foreach (glob(dirname(SEED) . '/[0-9][0-9][0-9][0-9].json') ?: [] as $f) { $to = DATA . '/seed-' . basename($f); $ok = (@rename($f, $to) || (@copy($f, $to) && @unlink($f))) && $ok; }
  return $ok;
}
function unsealSeed(): void { foreach (glob(DATA . '/seed-[0-9][0-9][0-9][0-9].json') ?: [] as $f) { $to = dirname(SEED) . '/' . substr(basename($f), 5); if (!is_file($to)) @rename($f, $to) || @copy($f, $to); } }
function sealed(): bool { return !glob(dirname(SEED) . '/[0-9][0-9][0-9][0-9].json'); }
/* ---------- notifications: a nudge with no content in it. The device then asks the server what is new. ---------- */
function pushKeys(): array { $k = get('pushkeys'); if ($k) return $k; return mutate('pushkeys', null, function (&$k) { if (!$k) $k = ['pem' => ec_new()]; return $k; }); }
function pushKey(): string { $j = ec_public_jwk(pushKeys()['pem']); return b64u("\x04" . b64d($j['x']) . b64d($j['y'])); }
function pushHost(string $url): ?string {
  global $cfg; $u = parse_url($url); $h = strtolower($u['host'] ?? ''); if ($h === '') return null;
  $extra = array_filter(array_map('trim', explode(',', (string) (getenv('BPS_PUSH_HOSTS') ?: ($cfg['push_hosts'] ?? '')))));
  if (in_array($h . (isset($u['port']) ? ':' . $u['port'] : ''), $extra, true)) return $u['scheme'] . '://' . $h . (isset($u['port']) ? ':' . $u['port'] : '');
  if (($u['scheme'] ?? '') !== 'https' || isset($u['port']) || !preg_match('/(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|notify\.windows\.com)$/', $h)) return null;   // only the real push services, so the server can never be pointed elsewhere
  return 'https://' . $h;
}
function pushAll(array $levels): int {
  if (!function_exists('curl_multi_init')) return 0; @set_time_limit(180);
  $subs = get('push', []); $pem = pushKeys()['pem']; $pub = pushKey(); $jwt = []; $sent = 0; $gone = [];
  $school = content(year())['content']['meta']['school']['email'] ?? 'school@example.sg';
  $todo = array_filter($subs, fn($s) => !$levels || empty($s['lv']) || array_intersect($levels, $s['lv']));
  foreach (array_chunk($todo, 40, true) as $batch) {
    $mh = curl_multi_init(); $hs = [];
    foreach ($batch as $id => $s) {
      $aud = pushHost($s['e']); if (!$aud) { $gone[] = $id; continue; }
      $jwt[$aud] ??= jws_sign(['typ' => 'JWT', 'alg' => 'ES256'], ['aud' => $aud, 'exp' => time() + 12 * 3600, 'sub' => 'mailto:' . $school], $pem);
      $c = curl_init($s['e']); curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => '', CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HTTPHEADER => ['TTL: 86400', 'Urgency: normal', 'Content-Length: 0', 'Authorization: vapid t=' . $jwt[$aud] . ', k=' . $pub]]);
      curl_multi_add_handle($mh, $c); $hs[$id] = $c;
    }
    do { curl_multi_exec($mh, $run); if ($run) curl_multi_select($mh, 1); } while ($run);
    foreach ($hs as $id => $c) { $code = (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE); if ($code >= 200 && $code < 300) $sent++; elseif ($code === 404 || $code === 410) $gone[] = $id; curl_multi_remove_handle($mh, $c); curl_close($c); }
    curl_multi_close($mh);
  }
  if ($gone) mutate('push', [], function (&$p) use ($gone) { foreach ($gone as $id) unset($p[$id]); });
  return $sent;
}
function icsText(string $s): string { return str_replace(["\\", ';', ',', "\n"], ["\\\\", '\\;', '\\,', '\\n'], $s); }
function liveUpdates(): array {
  $today = date('Y-m-d'); $o = [];
  foreach (get('updates', []) as $u) if ($u['status'] === 'published' && (empty($u['until']) || $u['until'] >= $today)) { unset($u['byId'], $u['note'], $u['status']); $o[] = $u; }
  usort($o, fn($a, $b) => [$b['pin'] ?? false, $b['at']] <=> [$a['pin'] ?? false, $a['at']]);
  return $o;
}

boot();
$r = preg_replace('/[^a-z.]/', '', $_GET['r'] ?? ''); $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($m !== 'GET' && $m !== 'POST') fail('Not allowed', 405);
if ($m === 'POST' && $r !== 'media.upload' && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail('Send JSON', 415);
$need = fn(string $want) => $m === $want || fail('Not allowed', 405);

switch ($r) {

/* ===== what every parent's page asks for ===== */
case 'state':
  $y = year(); $c = content($y); $day = date('Y-m-d');
  mutate('opens', [], function (&$o) use ($day) { $o[$day] = ($o[$day] ?? 0) + 1; if (count($o) > 120) $o = array_slice($o, -120, null, true); });
  $set = settings(); if ($set['access'] === 'members' && !sealed()) sealSeed();   // an upload may have put it back
  $pid = parentId(); $member = $set['access'] !== 'members' || isMember($pid);
  $o = ['api' => API, 'year' => $y, 'years' => years(), 'v' => $c['v'], 'at' => $c['at'], 'auth' => ['push' => function_exists('curl_multi_init') ? pushKey() : null, 'singpass' => (bool) sp_cfg(), 'access' => $set['access'], 'in' => (bool) $pid, 'tag' => $pid ? substr(hash('sha256', 'tag' . $pid), 0, 10) : null, 'member' => $member, 'csrf' => $pid ? $_SESSION['pcsrf'] ?? null : null]];
  if ($pid) $o['mine'] = sendState(get('parents', [])[$pid]['state'] ?? null);
  if ($member) $o += ['content' => $c['content'], 'updates' => liveUpdates()];
  else { $mt = $c['content']['meta']; $o += ['content' => null, 'updates' => [], 'shell' => ['year' => $mt['year'], 'build' => $mt['build'], 'school' => $mt['school'], 'emergency' => $mt['emergency']]]; }
  out($o);

/* ===== sign in with Singpass: parents and staff ===== */
case 'jwks':
  header('Cache-Control: public, max-age=3600'); out(sp_public_jwks());
case 'sp.begin':
  $need('POST'); rate('spbegin', 400, 900); if (!sp_cfg()) fail('Singpass sign in is not set up yet.', 503); $b = body();
  $as = in_array($b['as'] ?? '', ['parent', 'staff', 'setup', 'invite'], true) ? $b['as'] : 'parent'; $extra = [];
  if ($as === 'setup') {
    rate('setup', 8, 3600); if (get('users', [])) fail('Setup is already complete', 403);
    $key = trim(substr((string) @file_get_contents(DATA . '/setup-key.txt.php'), strlen(GUARD)));
    if ($key === '' || !hash_equals($key, str($b['key'] ?? '', 80))) fail('That setup key is not right. It is in the file api/data/setup-key.txt.php on the server.', 403);
    $extra['name'] = str($b['name'] ?? '', 80, true);
  }
  if ($as === 'invite') {
    $h = hash('sha256', str($b['token'] ?? '', 80, true)); $ok = false;
    foreach (get('users', []) as $u) if (!empty($u['invite']) && hash_equals($u['invite']['hash'], $h) && $u['invite']['until'] > time() && !empty($u['active'])) $ok = true;
    if (!$ok) fail('That invitation is no longer valid. Please ask a school leader for a new one.', 403); $extra['invite'] = $h;
  }
  try { [$url, $flow] = sp_begin(); } catch (SpError $e) { fail($e->getMessage() . '. Please try again in a moment.', 502); } catch (Throwable $e) { error_log('Singpass begin failed: ' . $e->getMessage()); fail('Singpass could not be reached. Please try again in a moment.', 502); }
  session(); $_SESSION['sp'] = $flow + $extra + ['as' => $as]; out(['url' => $url]);
case 'sp.cb':
  $flow = null; if (isset($_COOKIE['bps'])) { session(); $flow = $_SESSION['sp'] ?? null; unset($_SESSION['sp']); }
  $page = ($flow['as'] ?? 'parent') === 'parent' ? 'index.html' : 'studio.html';
  if (!$flow || !isset($_GET['code'], $_GET['state']) || !is_string($_GET['code']) || !is_string($_GET['state'])) go($page, isset($_GET['error']) ? 'cancelled' : 'failed');
  try { $pid = pidOf(sp_finish($flow, $_GET['code'], $_GET['state'])); } catch (Throwable $e) { error_log('Singpass sign in failed: ' . $e->getMessage()); go($page, 'failed'); }
  if ($flow['as'] === 'parent') {
    mutate('parents', [], function (&$ps) use ($pid) { if (!isset($ps[$pid])) $ps[$pid] = ['first' => date('Y-m-d'), 't' => 0, 'state' => null, 'epoch' => 0]; $ps[$pid]['seen'] = date('Y-m-d'); });
    session_regenerate_id(true); $_SESSION['pid'] = $pid; $_SESSION['pcsrf'] = bin2hex(random_bytes(16)); go($page, 'ok');
  }
  if ($flow['as'] === 'setup') {
    $made = mutate('users', [], function (&$us) use ($pid, $flow) { if ($us) return ['error' => 1]; $us = [['id' => uid(), 'name' => $flow['name'], 'email' => '', 'role' => 'leader', 'group' => 'school', 'sp' => $pid, 'active' => true, 'created' => date('c')]]; return $us[0]; });
    if (isset($made['error'])) go($page, 'failed'); @unlink(DATA . '/setup-key.txt.php'); audit('Set up the space and created the first school leader', $made); signIn($made); go($page, 'ok');
  }
  if ($flow['as'] === 'invite') {
    $who = mutate('users', [], function (&$us) use ($pid, $flow) {
      foreach ($us as $u) if (($u['sp'] ?? '') === $pid) return ['error' => 'taken'];
      foreach ($us as &$u) if (!empty($u['invite']) && hash_equals($u['invite']['hash'], $flow['invite']) && $u['invite']['until'] > time() && !empty($u['active'])) { $u['sp'] = $pid; unset($u['invite']); return $u; }
      return ['error' => 'used'];
    });
    if (isset($who['error'])) go($page, $who['error']); audit('Linked their Singpass', $who); signIn($who); go($page, 'ok');
  }
  foreach (get('users', []) as $u) if (($u['sp'] ?? '') === $pid && !empty($u['active'])) { signIn($u); go($page, 'ok'); }
  go($page, 'unknown');

/* ===== a parent's own account ===== */
case 'parent.save':
  $need('POST'); $pid = parentNeed(); rate('psave', 400, 3600, $pid); $st = cleanState(body()['state'] ?? []);
  mutate('parents', [], function (&$ps) use ($pid, $st) { if (isset($ps[$pid])) { $ps[$pid]['state'] = $st; $ps[$pid]['t'] = time(); } });
  out(['ok' => true]);
case 'parent.join':
  $need('POST'); $pid = parentNeed(); rate('join', 8, 3600, $pid); $set = settings(); $code = strtolower(preg_replace('/\s+/', '', str(body()['code'] ?? '', 40)));
  if ($set['join'] === '' || !hash_equals($set['join'], $code)) fail('That code is not right. It is in the message the school sent through Parents Gateway.', 403);
  mutate('parents', [], function (&$ps) use ($pid, $set) { if (isset($ps[$pid])) $ps[$pid]['epoch'] = $set['epoch']; });
  out(['ok' => true]);
case 'parent.out':
  $need('POST'); parentNeed(); unset($_SESSION['pid'], $_SESSION['pcsrf']); out(['ok' => true]);
case 'parent.forget':
  $need('POST'); $pid = parentNeed(); mutate('parents', [], function (&$ps) use ($pid) { unset($ps[$pid]); }); unset($_SESSION['pid'], $_SESSION['pcsrf']); out(['ok' => true]);

/* ===== a parent's saved choices, carried between devices by a code. No names, no contact details. ===== */
case 'sync.new': case 'sync.save': case 'sync':
  $words = ['amber','anchor','arte','atlas','banyan','beacon','bee','bloom','brave','bridge','bright','calm','cedar','clover','comet','coral','crest','dawn','delta','dream','ember','fern','field','flame','forest','garden','gentle','glow','gold','grace','harbour','harmony','heart','hive','honey','honour','island','jade','kind','lantern','leaf','light','lotus','maple','meadow','mindful','navy','north','oak','ocean','orchid','path','pearl','quiet','river','skill','spark','steady','stone','summit','sunrise','thrive','together','willow'];
  $clean = fn($s): array => cleanState($s);
  if ($r === 'sync.new') { $need('POST'); rate('syncnew', 60, 3600); $b = body();
    $code = mutate('sync', [], function (&$all) use ($words, $b, $clean) {
      $cut = time() - 400 * 86400; foreach ($all as $k => $row) if (($row['t'] ?? 0) < $cut) unset($all[$k]);
      do { $code = $words[random_int(0, 63)] . '-' . $words[random_int(0, 63)] . '-' . $words[random_int(0, 63)] . '-' . random_int(10000, 99999); } while (isset($all[$code]));
      $all[$code] = ['t' => time(), 'state' => $clean($b['state'] ?? [])]; return $code; });
    out(['code' => $code]); }
  $code = strtolower(str($m === 'GET' ? ($_GET['code'] ?? '') : (body()['code'] ?? ''), 60));
  if ($r === 'sync') { rate('syncget', 120, 3600); $row = get('sync', [])[$code] ?? null; if (!$row) fail('We could not find that code. Please check it and try again.', 404); out(['state' => sendState($row['state']), 't' => $row['t']]); }
  $need('POST'); rate('syncsave', 240, 3600); $b = body();
  $ok = mutate('sync', [], function (&$all) use ($code, $b, $clean) { if (!isset($all[$code])) return false; $all[$code] = ['t' => time(), 'state' => $clean($b['state'] ?? [])]; return true; });
  $ok ? out(['ok' => true]) : fail('We could not find that code.', 404);

/* ===== notifications on this device, and a calendar a phone can subscribe to ===== */
case 'push.sub': case 'push.unsub':
  $need('POST'); rate('push', 600, 3600); $b = body(); $e = str($b['endpoint'] ?? '', 600, true); $id = substr(hash('sha256', $e), 0, 24);
  if ($r === 'push.unsub') { mutate('push', [], function (&$p) use ($id) { unset($p[$id]); }); out(['ok' => true]); }
  if (!pushHost($e)) fail('This browser cannot receive notifications from the space.');
  mutate('push', [], function (&$p) use ($id, $e, $b) { if (count($p) < 8000 || isset($p[$id])) $p[$id] = ['e' => $e, 'lv' => levels($b['levels'] ?? []), 't' => date('Y-m-d')]; });
  out(['ok' => true]);
case 'cal':
  if (settings()['access'] === 'members') { http_response_code(403); header('Content-Type: text/plain; charset=utf-8'); echo 'The calendar is available inside the space.'; exit; }
  $lv = levels(explode(',', (string) ($_GET['lv'] ?? ''))); $from = (int) date('Y') - (date('n') < 2 ? 1 : 0); $L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Beatty Secondary School//Parents Space//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Beatty key dates' . ($lv ? ' (Sec ' . implode(', ', $lv) . ')' : ''), 'X-WR-TIMEZONE:Asia/Singapore', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
  foreach (years() as $yy) { if ($yy < $from) continue; foreach (content($yy)['content']['events'] ?? [] as $ev) {
    if ($lv && !empty($ev['lv']) && !array_intersect($lv, $ev['lv'])) continue; if (!preg_match('/^\d{4}-\d\d-\d\d$/', $ev['d'] ?? '')) continue;
    $d = str_replace('-', '', $ev['d']); $L[] = 'BEGIN:VEVENT'; $L[] = 'UID:' . substr(hash('sha256', $ev['d'] . '|' . $ev['t']), 0, 20) . '@beatty-parents'; $L[] = 'DTSTAMP:' . gmdate('Ymd\\THis\\Z');
    if (preg_match('/^\d\d:\d\d$/', $ev['tm'] ?? '') && empty($ev['e'])) { $L[] = 'DTSTART;TZID=Asia/Singapore:' . $d . 'T' . str_replace(':', '', $ev['tm']) . '00'; $te = preg_match('/^\d\d:\d\d$/', $ev['te'] ?? '') ? $ev['te'] : date('H:i', strtotime($ev['tm']) + 3600); $L[] = 'DTEND;TZID=Asia/Singapore:' . $d . 'T' . str_replace(':', '', $te) . '00'; }
    else { $L[] = 'DTSTART;VALUE=DATE:' . $d; $L[] = 'DTEND;VALUE=DATE:' . date('Ymd', strtotime(($ev['e'] ?? $ev['d']) . ' +1 day')); }
    $L[] = 'SUMMARY:' . icsText((string) $ev['t'] . (!empty($ev['tbc']) ? ' (TBC)' : '')); if (!empty($ev['n'])) $L[] = 'DESCRIPTION:' . icsText((string) $ev['n']); $L[] = 'END:VEVENT';
  } }
  $L[] = 'END:VCALENDAR'; header('Content-Type: text/calendar; charset=utf-8'); header('Cache-Control: public, max-age=3600'); echo implode("\r\n", $L) . "\r\n"; exit;

/* ===== the library's files: video, infographic, document, interactive page ===== */
case 'media.upload':
  $need('POST'); $me = staff('leader'); $f = $_FILES['file'] ?? null;
  if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) fail(in_array($f['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'That file is larger than this server accepts. For a long video, put it on YouTube and paste the link.' : 'The file did not arrive. Please try again.');
  $ext = strtolower(pathinfo((string) $f['name'], PATHINFO_EXTENSION)); if ($ext === 'jpeg') $ext = 'jpg'; if ($ext === 'htm') $ext = 'html';
  $kinds = ['jpg' => 'image', 'png' => 'image', 'webp' => 'image', 'gif' => 'image', 'svg' => 'image', 'pdf' => 'pdf', 'mp4' => 'video', 'webm' => 'video', 'html' => 'html'];
  if (!isset($kinds[$ext])) fail('That kind of file is not accepted. Use JPG, PNG, WEBP, GIF, SVG, PDF, MP4, WEBM or HTML.'); if ($f['size'] > 60 * 1048576) fail('That file is over 60 MB. For a long video, put it on YouTube and paste the link.');
  $name = bin2hex(random_bytes(6)) . '.' . $ext; if (!@move_uploaded_file($f['tmp_name'], DATA . '/media/' . $name)) fail('The server could not keep the file.', 500);
  audit('Added a file to the library: ' . str((string) $f['name'], 80), $me); out(['src' => 'api/media.php?f=' . $name, 'kind' => $kinds[$ext], 'name' => str((string) $f['name'], 120)]);
case 'media':
  $n = (string) ($_GET['f'] ?? ''); if (!preg_match('/^[a-f0-9]{12}\.(jpg|png|webp|gif|svg|pdf|mp4|webm|html)$/', $n, $mm) || !is_file($file = DATA . '/media/' . $n)) { http_response_code(404); exit; }
  if (settings()['access'] === 'members' && !isMember(parentId())) { http_response_code(403); exit; }
  $types = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'svg' => 'image/svg+xml', 'pdf' => 'application/pdf', 'mp4' => 'video/mp4', 'webm' => 'video/webm', 'html' => 'text/html; charset=utf-8'];
  header('Content-Type: ' . $types[$mm[1]]); header('Cache-Control: private, max-age=86400'); header('Accept-Ranges: bytes');
  /* An uploaded page or drawing may run its own scripts, but walled off: it can never read this site's sessions or data. */
  if ($mm[1] === 'html' || $mm[1] === 'svg') header("Content-Security-Policy: sandbox allow-scripts allow-popups; default-src 'self' 'unsafe-inline' data: blob: https:");
  $size = filesize($file); $a = 0; $z = $size - 1;
  if (preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'] ?? '', $rg) && ($rg[1] !== '' || $rg[2] !== '')) { if ($rg[1] === '') { $a = max(0, $size - (int) $rg[2]); } else { $a = (int) $rg[1]; if ($rg[2] !== '') $z = min($z, (int) $rg[2]); } if ($a > $z) { http_response_code(416); header("Content-Range: bytes */$size"); exit; } http_response_code(206); header("Content-Range: bytes $a-$z/$size"); }
  header('Content-Length: ' . ($z - $a + 1)); if ($m === 'HEAD') exit; $h = fopen($file, 'rb'); fseek($h, $a); $left = $z - $a + 1; while ($left > 0 && !feof($h)) { $chunk = fread($h, (int) min(262144, $left)); echo $chunk; $left -= strlen($chunk); flush(); } exit;

/* ===== anonymous signals back to the school ===== */
case 'noted':
  $need('POST'); rate('noted', 2000, 3600); $b = body(); $id = str($b['id'] ?? '', 40, true); $anon = substr(hash('sha256', str($b['anon'] ?? '', 64, true)), 0, 12); $on = !empty($b['on']);
  mutate('noted', [], function (&$n) use ($id, $anon, $on) { $set = array_flip($n[$id] ?? []); if ($on) $set[$anon] = 1; else unset($set[$anon]); $n[$id] = array_keys($set); if (count($n) > 400) $n = array_slice($n, -400, null, true); });
  out(['ok' => true]);
case 'pulse':
  $need('POST'); rate('pulse', 200, 86400); $b = body(); $score = (int) ($b['score'] ?? 0); if ($score < 1 || $score > 3) fail('Bad request');
  mutate('pulse', [], function (&$p) use ($b, $score) { array_unshift($p, ['at' => date('Y-m-d'), 'y' => (int) ($b['y'] ?? 0), 'term' => (int) ($b['term'] ?? 0), 'score' => $score, 'note' => str($b['note'] ?? '', 280)]); $p = array_slice($p, 0, 3000); });
  out(['ok' => true]);

/* ===== staff: signing in ===== */
case 'me':
  $u = user(); if ($u && empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
  out(['user' => $u ? pub($u) : null, 'csrf' => $u ? $_SESSION['csrf'] : null, 'setup' => !get('users', []), 'singpass' => (bool) sp_cfg(), 'password' => passwords()]);
case 'setup':
  $need('POST'); rate('setup', 8, 3600); if (!passwords()) fail('Please set up with Singpass.', 403); if (get('users', [])) fail('Setup is already complete', 403); $b = body();
  $key = trim(substr((string) @file_get_contents(DATA . '/setup-key.txt.php'), strlen(GUARD)));
  if ($key === '' || !hash_equals($key, str($b['key'] ?? '', 80))) fail('That setup key is not right. It is in the file api/data/setup-key.txt.php on the server.', 403);
  goodPassword((string) ($b['password'] ?? ''));
  $u = ['id' => uid(), 'name' => str($b['name'] ?? '', 80, true), 'email' => strtolower(str($b['email'] ?? '', 120, true)), 'role' => 'leader', 'group' => 'school', 'hash' => password_hash((string) $b['password'], PASSWORD_DEFAULT), 'active' => true, 'created' => date('c')];
  put('users', [$u]); @unlink(DATA . '/setup-key.txt.php'); audit('Set up the space and created the first school leader', $u);
  session(); session_regenerate_id(true); $_SESSION['uid'] = $u['id']; $_SESSION['csrf'] = bin2hex(random_bytes(16));
  out(['user' => pub($u), 'csrf' => $_SESSION['csrf']]);
case 'login':
  $need('POST'); if (!passwords()) fail('Please sign in with Singpass.', 403); $b = body(); $email = strtolower(str($b['email'] ?? '', 120)); $found = null;
  $lk = substr(hash('sha256', $email), 0, 12) . who(); rate('login', 8, 900, $lk, false); rate('loginall', 300, 900, null, false);
  foreach (get('users', []) as $u) if ($email !== '' && ($u['email'] ?? '') === $email && !empty($u['hash'])) $found = $u;
  $hash = $found['hash'] ?? '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';
  if (!password_verify((string) ($b['password'] ?? ''), $hash) || !$found || empty($found['active'])) { rate('login', 8, 900, $lk); rate('loginall', 300, 900); fail('That email and password do not match.', 401); }
  signIn($found);
  out(['user' => pub($found), 'csrf' => $_SESSION['csrf']]);
case 'logout':
  $need('POST'); session(); $_SESSION = []; session_destroy(); out(['ok' => true]);
case 'password':
  $need('POST'); $me = staff(); $b = body(); if (!passwords()) fail('Passwords are not used here.', 403); if (!password_verify((string) ($b['old'] ?? ''), $me['hash'] ?? '')) fail('Your current password is not right.', 403); goodPassword((string) ($b['new'] ?? ''));
  mutate('users', [], function (&$us) use ($me, $b) { foreach ($us as &$u) if ($u['id'] === $me['id']) { $u['hash'] = password_hash((string) $b['new'], PASSWORD_DEFAULT); $u['sv'] = ($u['sv'] ?? 0) + 1; } });
  $_SESSION['sv'] = ($me['sv'] ?? 0) + 1; audit('Changed their password', $me); out(['ok' => true]);

/* ===== staff: everything the Studio shows ===== */
case 'staff':
  $me = staff(); $lead = $me['role'] === 'leader'; $y = year(); $c = content($y);
  $ups = array_values(array_filter(get('updates', []), fn($u) => $lead || $u['byId'] === $me['id']));
  $o = ['user' => pub($me), 'singpass' => ['on' => (bool) sp_cfg(), 'password' => passwords()], 'year' => $y, 'years' => years(), 'v' => $c['v'], 'at' => $c['at'], 'by' => $c['by'], 'content' => $c['content'], 'updates' => $ups];
  if ($lead) {
    $noted = array_map('count', get('noted', [])); $pulse = get('pulse', []);
    $o += ['users' => array_map('pub', get('users', [])), 'versions' => get("versions-$y", []), 'pushsubs' => count(get('push', [])), 'audit' => array_slice(get('audit', []), 0, 60),
      'insights' => ['opens' => array_slice(get('opens', []), -30, null, true), 'noted' => $noted, 'pulse' => array_slice($pulse, 0, 200), 'synced' => count(get('sync', []))]];
    $set = settings(); $ps = get('parents', []); $spc = sp_cfg();
    $o['insights'] += ['accounts' => count($ps), 'members' => count(array_filter($ps, fn($p) => ($p['epoch'] ?? 0) === $set['epoch']))];
    $o['settings'] = ['access' => $set['access'], 'join' => $set['join']];
    $o['singpass'] = ['on' => (bool) $spc, 'issuer' => $spc['issuer'] ?? '', 'client' => $spc['client_id'] ?? '', 'redirect' => sp_redirect_uri(), 'jwks' => sp_jwks_uri(), 'password' => passwords()];
  }
  out($o);

/* ===== staff: the content file ===== */
case 'content.publish':
  $need('POST'); $me = staff('leader'); $b = body(); $new = $b['content'] ?? null;
  if (!is_array($new) || !is_array($new['terms'] ?? null) || !is_array($new['events'] ?? null) || !is_array($new['meta'] ?? null) || count($new['terms']) < 1) fail('That content is incomplete, so it was not published.');
  $base = (int) ($b['base'] ?? -1); $y = (int) ($new['meta']['year'] ?? 0); if ($y < 2020 || $y > 2100) fail('That content does not say which year it is for.');
  $res = mutate("content-$y", null, function (&$c) use ($new, $me, $b, $base, $y) {
    $cur = $c ?: (in_array($y, years(), true) ? content($y) : ['v' => 0, 'by' => 'nobody']); if ($base !== (int) $cur['v']) return ['clash' => $cur['by']];
    if (isset($cur['content'])) put("versions/$y-v" . $cur['v'], $cur);
    $new['meta']['updated'] = date('Y-m-d');
    $c = ['v' => $cur['v'] + 1, 'at' => date('c'), 'by' => $me['name'], 'note' => str($b['note'] ?? '', 200), 'content' => $new]; return ['v' => $c['v']];
  });
  if (isset($res['clash'])) fail($res['clash'] . ' published a newer version while you were editing. Reload to see it, then make your change again.', 409);
  $c = get("content-$y");
  mutate("versions-$y", [], function (&$vs) use ($c, $y) { array_unshift($vs, ['v' => $c['v'], 'at' => $c['at'], 'by' => $c['by'], 'note' => $c['note']]); foreach (array_slice($vs, 40) as $old) @unlink(path("versions/$y-v" . $old['v'])); $vs = array_slice($vs, 0, 40); });
  audit("Published $y content, version " . $c['v'] . ($c['note'] ? ': ' . $c['note'] : ''), $me); out(['v' => $c['v'], 'at' => $c['at']]);
case 'content.version':
  $me = staff('leader'); $v = (int) ($_GET['v'] ?? -1); $y = year(); $c = get("versions/$y-v" . $v); if (!$c) fail('That version is no longer kept.', 404); out($c);

/* ===== staff: updates and community voices ===== */
case 'update.save':
  $need('POST'); $me = staff(); $b = body(); $lead = $me['role'] === 'leader'; $want = in_array($b['status'] ?? '', ['draft', 'submitted', 'published', 'returned'], true) ? $b['status'] : 'draft';
  if (!$lead && !in_array($want, ['draft', 'submitted'], true)) fail('A school leader publishes; you can save a draft or send it for approval.', 403);
  $res = mutate('updates', [], function (&$all) use ($b, $me, $lead, $want) {
    $id = str($b['id'] ?? '', 20); $i = null; foreach ($all as $k => $u) if ($u['id'] === $id) $i = $k;
    if ($i === null) { $u = ['id' => uid(), 'byId' => $me['id'], 'by' => $me['name'], 'group' => $me['group'], 'created' => date('c'), 'at' => null]; }
    else { $u = $all[$i]; if (!$lead && ($u['byId'] !== $me['id'] || $u['status'] === 'published')) return ['error' => 'You can change only your own pieces, before they are published.']; }
    $u['title'] = str($b['title'] ?? '', 120, true); $u['body'] = paras($b['body'] ?? []); $u['levels'] = levels($b['levels'] ?? []);
    if (!$u['body']) return ['error' => 'Please write at least one paragraph.'];
    $u['byline'] = str($b['byline'] ?? '', 100) ?: $u['by'];
    $until = str($b['until'] ?? '', 10); $u['until'] = preg_match('/^\d{4}-\d\d-\d\d$/', $until) ? $until : '';
    if ($lead) { $g = $b['group'] ?? $u['group']; $u['group'] = in_array($g, GROUPS, true) ? $g : 'school'; $u['pin'] = !empty($b['pin']); $u['urgent'] = !empty($b['urgent']); $u['note'] = str($b['note'] ?? '', 300); }
    if ($want === 'published' && ($u['status'] ?? '') !== 'published') { $u['at'] = date('c'); $u['approvedBy'] = $me['name']; }
    $u['status'] = $want; if ($i === null) array_unshift($all, $u); else $all[$i] = $u; return ['update' => $u];
  });
  if (isset($res['error'])) fail($res['error'], 403);
  if ($lead && $want === 'published' && !empty($b['notify'])) { $res['notified'] = pushAll($res['update']['levels']); audit('Notified ' . $res['notified'] . ' devices: ' . $res['update']['title'], $me); }
  audit(ucfirst($want) . ' update: ' . $res['update']['title'], $me); out($res);
case 'update.delete':
  $need('POST'); $me = staff(); $id = str(body()['id'] ?? '', 20);
  $t = mutate('updates', [], function (&$all) use ($id, $me) { foreach ($all as $k => $u) if ($u['id'] === $id && ($me['role'] === 'leader' || ($u['byId'] === $me['id'] && $u['status'] !== 'published'))) { array_splice($all, $k, 1); return $u['title']; } return null; });
  if ($t === null) fail('That piece could not be removed.', 403); audit('Removed update: ' . $t, $me); out(['ok' => true]);

/* ===== staff: people ===== */
case 'user.save':
  $need('POST'); $me = staff('leader'); $b = body();
  $res = mutate('users', [], function (&$us) use ($b, $me) {
    $pw = passwords(); $id = str($b['id'] ?? '', 20); $email = strtolower(str($b['email'] ?? '', 120, $pw)); $i = null; $link = null;
    foreach ($us as $k => $u) { if ($u['id'] === $id) $i = $k; elseif ($email !== '' && ($u['email'] ?? '') === $email) return ['error' => 'Someone already signs in with that email.']; }
    $u = $i === null ? ['id' => uid(), 'created' => date('c')] : $us[$i]; $was = [$u['role'] ?? '', !empty($u['hash']) ? $u['hash'] : ''];
    $u['name'] = str($b['name'] ?? '', 80, true); $u['email'] = $email;
    $u['role'] = in_array($b['role'] ?? '', ROLES, true) ? $b['role'] : 'contributor'; $u['group'] = in_array($b['group'] ?? '', GROUPS, true) ? $b['group'] : 'school';
    $u['active'] = !isset($b['active']) || !empty($b['active']);
    if ($u['id'] === $me['id']) { $u['role'] = 'leader'; $u['active'] = true; }
    $word = (string) ($b['password'] ?? ''); if ($pw && ($i === null || $word !== '')) { goodPassword($word); $u['hash'] = password_hash($word, PASSWORD_DEFAULT); }
    if (sp_cfg() && ($i === null || !empty($b['invite']))) { $tok = bin2hex(random_bytes(20)); $u['invite'] = ['hash' => hash('sha256', $tok), 'until' => time() + 7 * 86400]; if (!empty($b['invite'])) { unset($u['sp']); $u['sv'] = ($u['sv'] ?? 0) + 1; } $link = dirname(sp_base()) . '/studio.html?invite=' . $tok; }
    if ($i !== null && $u['id'] !== $me['id'] && $was !== [$u['role'], $u['hash'] ?? '']) $u['sv'] = ($u['sv'] ?? 0) + 1;   // a changed role or password ends their open sessions
    if ($i === null) $us[] = $u; else $us[$i] = $u;
    $leaders = array_filter($us, fn($x) => $x['role'] === 'leader' && !empty($x['active'])); if (!$leaders) return ['error' => 'At least one school leader must remain.'];
    return ['user' => pub($u), 'new' => $i === null, 'link' => $link];
  });
  if (isset($res['error'])) fail($res['error']);
  audit(($res['new'] ? 'Added ' : 'Changed ') . $res['user']['name'] . ' (' . $res['user']['role'] . ')', $me); out($res);

/* ===== staff: who may read, and the code that lets a parent in ===== */
case 'settings.save':
  $need('POST'); $me = staff('leader'); $b = body();
  $set = mutate('settings', [], function (&$s) use ($b) {
    $s = (array) $s + ['access' => 'open', 'join' => '', 'epoch' => 1];
    if (in_array($b['access'] ?? '', ['open', 'members'], true)) $s['access'] = $b['access'];
    if (!empty($b['newcode']) || ($s['access'] === 'members' && $s['join'] === '')) $s['join'] = joinCode();
    if (!empty($b['clear'])) $s['epoch']++;
    return $s;
  });
  if ($set['access'] === 'members' && !sp_cfg()) { mutate('settings', [], function (&$s) { $s['access'] = 'open'; }); fail('Singpass must be set up before the space can be limited to members.'); }
  /* The content file must not stay readable beside the page when the space is limited to members. */
  if ($set['access'] === 'members') { if (!sealSeed()) { mutate('settings', [], function (&$s) { $s['access'] = 'open'; }); fail('The server could not move the content file out of public reach, so the space stays open. Ask whoever manages the hosting to make the content folder writable.', 500); } }
  else unsealSeed();
  audit(!empty($b['clear']) ? 'Asked every parent to enter the code again' : (!empty($b['newcode']) ? 'Changed the parents\' code' : 'Set who may read: ' . ($set['access'] === 'members' ? 'Beatty parents only' : 'anyone with the address')), $me);
  out(['settings' => ['access' => $set['access'], 'join' => $set['join']]]);

default: fail('Unknown route', 404);
}
