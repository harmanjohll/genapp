<?php
declare(strict_types=1);
/*
 * Beatty Parents' Space: the server.
 * One file, plain PHP 8, no database and no libraries. Data is kept as JSON in api/data/.
 * Parents never sign in and no personal data about them is stored. Staff sign in with roles.
 * Call it as api/?r=<route>. The contract is described in parents/SERVER.md.
 */
const API = '0.2';
$cfg = ['data' => __DIR__ . '/data', 'seed' => __DIR__ . '/../content/2026.json'];
if (is_file(__DIR__ . '/config.php')) $cfg = array_merge($cfg, (array) require __DIR__ . '/config.php');
if (getenv('BPS_DATA')) $cfg['data'] = getenv('BPS_DATA');
define('DATA', rtrim($cfg['data'], '/'));
define('SEED', $cfg['seed']);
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
  foreach (['sessions', 'versions'] as $d) if (!is_dir(DATA . "/$d")) @mkdir(DATA . "/$d", 0700, true);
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
  $f = path($n); $t = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
  file_put_contents($t, GUARD . json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)); rename($t, $f);
}
/* Read, change and write one file under a lock, so two people saving at once cannot lose work. */
function mutate(string $n, $def, callable $fn) {
  $l = fopen(DATA . '/' . str_replace('/', '_', $n) . '.lock', 'c'); flock($l, LOCK_EX);
  try { $v = get($n, $def); $r = $fn($v); put($n, $v); return $r; } finally { flock($l, LOCK_UN); fclose($l); }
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
function who(): string { return substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . get('secret', '')), 0, 16); }
function rate(string $bucket, int $max, int $secs): void {
  $k = $bucket . ':' . who(); $now = time();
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
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict', 'secure' => $https]);
  ini_set('session.use_strict_mode', '1'); ini_set('session.gc_maxlifetime', '28800');
  session_start();
  if (isset($_SESSION['seen']) && time() - $_SESSION['seen'] > 28800) { $_SESSION = []; }
  $_SESSION['seen'] = time();
}
function user(): ?array {
  session(); $id = $_SESSION['uid'] ?? null; if (!$id) return null;
  foreach (get('users', []) as $u) if ($u['id'] === $id && !empty($u['active'])) return $u;
  return null;
}
function staff(?string $role = null): array {
  $u = user(); if (!$u) fail('Please sign in', 401);
  if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET' && !hash_equals($_SESSION['csrf'] ?? '', $_SERVER['HTTP_X_CSRF'] ?? '')) fail('Your session has expired. Please sign in again.', 403);
  if ($role && $u['role'] !== $role) fail('This needs a school leader', 403);
  return $u;
}
function pub(array $u): array { return ['id' => $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'], 'group' => $u['group'], 'active' => !empty($u['active'])]; }
function goodPassword(string $p): void { if (mb_strlen($p) < 10) fail('Choose a password of at least 10 characters'); }

/* ---------- content ---------- */
function content(): array {
  $c = get('content');
  if (!$c) { $seed = json_decode((string) @file_get_contents(SEED), true); if (!$seed) fail('No content has been published yet', 503); $c = ['v' => 0, 'at' => date('c'), 'by' => 'Seed file', 'note' => 'From the content file', 'content' => $seed]; }
  return $c;
}
function liveUpdates(): array {
  $today = date('Y-m-d'); $o = [];
  foreach (get('updates', []) as $u) if ($u['status'] === 'published' && (empty($u['until']) || $u['until'] >= $today)) { unset($u['byId'], $u['note'], $u['status']); $o[] = $u; }
  usort($o, fn($a, $b) => [$b['pin'] ?? false, $b['at']] <=> [$a['pin'] ?? false, $a['at']]);
  return $o;
}

boot();
$r = preg_replace('/[^a-z.]/', '', $_GET['r'] ?? ''); $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($m !== 'GET' && $m !== 'POST') fail('Not allowed', 405);
if ($m === 'POST' && stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) fail('Send JSON', 415);
$need = fn(string $want) => $m === $want || fail('Not allowed', 405);

switch ($r) {

/* ===== what every parent's page asks for ===== */
case 'state':
  $c = content(); $day = date('Y-m-d');
  mutate('opens', [], function (&$o) use ($day) { $o[$day] = ($o[$day] ?? 0) + 1; if (count($o) > 120) $o = array_slice($o, -120, null, true); });
  out(['api' => API, 'v' => $c['v'], 'at' => $c['at'], 'content' => $c['content'], 'updates' => liveUpdates()]);

/* ===== a parent's saved choices, carried between devices by a code. No names, no contact details. ===== */
case 'sync.new': case 'sync.save': case 'sync':
  $words = ['amber','anchor','arte','atlas','banyan','beacon','bee','bloom','brave','bridge','bright','calm','cedar','clover','comet','coral','crest','dawn','delta','dream','ember','fern','field','flame','forest','garden','gentle','glow','gold','grace','harbour','harmony','heart','hive','honey','honour','island','jade','kind','lantern','leaf','light','lotus','maple','meadow','mindful','navy','north','oak','ocean','orchid','path','pearl','quiet','river','skill','spark','steady','stone','summit','sunrise','thrive','together','willow'];
  $clean = function ($s): array { $s = is_array($s) ? $s : []; $j = json_encode($s); if (strlen($j) > 20000) fail('Too much to save'); return $s; };
  if ($r === 'sync.new') { $need('POST'); rate('syncnew', 6, 3600); $b = body();
    $code = mutate('sync', [], function (&$all) use ($words, $b, $clean) {
      $cut = time() - 400 * 86400; foreach ($all as $k => $row) if (($row['t'] ?? 0) < $cut) unset($all[$k]);
      do { $code = $words[random_int(0, 63)] . '-' . $words[random_int(0, 63)] . '-' . $words[random_int(0, 63)] . '-' . random_int(10000, 99999); } while (isset($all[$code]));
      $all[$code] = ['t' => time(), 'state' => $clean($b['state'] ?? [])]; return $code; });
    out(['code' => $code]); }
  $code = strtolower(str($m === 'GET' ? ($_GET['code'] ?? '') : (body()['code'] ?? ''), 60));
  if ($r === 'sync') { rate('syncget', 30, 3600); $row = get('sync', [])[$code] ?? null; if (!$row) fail('We could not find that code. Please check it and try again.', 404); out(['state' => $row['state'], 't' => $row['t']]); }
  $need('POST'); rate('syncsave', 240, 3600); $b = body();
  $ok = mutate('sync', [], function (&$all) use ($code, $b, $clean) { if (!isset($all[$code])) return false; $all[$code] = ['t' => time(), 'state' => $clean($b['state'] ?? [])]; return true; });
  $ok ? out(['ok' => true]) : fail('We could not find that code.', 404);

/* ===== anonymous signals back to the school ===== */
case 'noted':
  $need('POST'); rate('noted', 120, 3600); $b = body(); $id = str($b['id'] ?? '', 40, true); $anon = substr(hash('sha256', str($b['anon'] ?? '', 64, true)), 0, 12); $on = !empty($b['on']);
  mutate('noted', [], function (&$n) use ($id, $anon, $on) { $set = array_flip($n[$id] ?? []); if ($on) $set[$anon] = 1; else unset($set[$anon]); $n[$id] = array_keys($set); if (count($n) > 400) $n = array_slice($n, -400, null, true); });
  out(['ok' => true]);
case 'pulse':
  $need('POST'); rate('pulse', 4, 86400); $b = body(); $score = (int) ($b['score'] ?? 0); if ($score < 1 || $score > 3) fail('Bad request');
  mutate('pulse', [], function (&$p) use ($b, $score) { array_unshift($p, ['at' => date('Y-m-d'), 'term' => (int) ($b['term'] ?? 0), 'score' => $score, 'note' => str($b['note'] ?? '', 280)]); $p = array_slice($p, 0, 3000); });
  out(['ok' => true]);

/* ===== staff: signing in ===== */
case 'me':
  $u = user(); if ($u && empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16));
  out(['user' => $u ? pub($u) : null, 'csrf' => $u ? $_SESSION['csrf'] : null, 'setup' => !get('users', [])]);
case 'setup':
  $need('POST'); rate('setup', 8, 3600); if (get('users', [])) fail('Setup is already complete', 403); $b = body();
  $key = trim(substr((string) @file_get_contents(DATA . '/setup-key.txt.php'), strlen(GUARD)));
  if ($key === '' || !hash_equals($key, str($b['key'] ?? '', 80))) fail('That setup key is not right. It is in the file api/data/setup-key.txt.php on the server.', 403);
  goodPassword((string) ($b['password'] ?? ''));
  $u = ['id' => uid(), 'name' => str($b['name'] ?? '', 80, true), 'email' => strtolower(str($b['email'] ?? '', 120, true)), 'role' => 'leader', 'group' => 'school', 'hash' => password_hash((string) $b['password'], PASSWORD_DEFAULT), 'active' => true, 'created' => date('c')];
  put('users', [$u]); @unlink(DATA . '/setup-key.txt.php'); audit('Set up the space and created the first school leader', $u);
  session(); session_regenerate_id(true); $_SESSION['uid'] = $u['id']; $_SESSION['csrf'] = bin2hex(random_bytes(16));
  out(['user' => pub($u), 'csrf' => $_SESSION['csrf']]);
case 'login':
  $need('POST'); rate('login', 8, 900); $b = body(); $email = strtolower(str($b['email'] ?? '', 120)); $found = null;
  foreach (get('users', []) as $u) if ($u['email'] === $email) $found = $u;
  $hash = $found['hash'] ?? '$2y$10$usesomesillystringfore7hnbRJHxXVLeakoG8K30oukPsA.ztMG';
  if (!password_verify((string) ($b['password'] ?? ''), $hash) || !$found || empty($found['active'])) fail('That email and password do not match.', 401);
  session(); session_regenerate_id(true); $_SESSION['uid'] = $found['id']; $_SESSION['csrf'] = bin2hex(random_bytes(16)); audit('Signed in', $found);
  out(['user' => pub($found), 'csrf' => $_SESSION['csrf']]);
case 'logout':
  $need('POST'); session(); $_SESSION = []; session_destroy(); out(['ok' => true]);
case 'password':
  $need('POST'); $me = staff(); $b = body(); if (!password_verify((string) ($b['old'] ?? ''), $me['hash'])) fail('Your current password is not right.', 403); goodPassword((string) ($b['new'] ?? ''));
  mutate('users', [], function (&$us) use ($me, $b) { foreach ($us as &$u) if ($u['id'] === $me['id']) $u['hash'] = password_hash((string) $b['new'], PASSWORD_DEFAULT); });
  audit('Changed their password', $me); out(['ok' => true]);

/* ===== staff: everything the Studio shows ===== */
case 'staff':
  $me = staff(); $lead = $me['role'] === 'leader'; $c = content();
  $ups = array_values(array_filter(get('updates', []), fn($u) => $lead || $u['byId'] === $me['id']));
  $o = ['user' => pub($me), 'v' => $c['v'], 'at' => $c['at'], 'by' => $c['by'], 'content' => $c['content'], 'updates' => $ups];
  if ($lead) {
    $noted = array_map('count', get('noted', [])); $pulse = get('pulse', []);
    $o += ['users' => array_map('pub', get('users', [])), 'versions' => get('versions', []), 'audit' => array_slice(get('audit', []), 0, 60),
      'insights' => ['opens' => array_slice(get('opens', []), -30, null, true), 'noted' => $noted, 'pulse' => array_slice($pulse, 0, 200), 'synced' => count(get('sync', []))]];
  }
  out($o);

/* ===== staff: the content file ===== */
case 'content.publish':
  $need('POST'); $me = staff('leader'); $b = body(); $new = $b['content'] ?? null;
  if (!is_array($new) || !is_array($new['terms'] ?? null) || !is_array($new['events'] ?? null) || !is_array($new['meta'] ?? null) || count($new['terms']) < 1) fail('That content is incomplete, so it was not published.');
  $base = (int) ($b['base'] ?? -1);
  $res = mutate('content', null, function (&$c) use ($new, $me, $b, $base) {
    $cur = $c ?: content(); if ($base !== (int) $cur['v']) return ['clash' => $cur['by']];
    put('versions/v' . $cur['v'], $cur);
    $new['meta']['updated'] = date('Y-m-d');
    $c = ['v' => $cur['v'] + 1, 'at' => date('c'), 'by' => $me['name'], 'note' => str($b['note'] ?? '', 200), 'content' => $new]; return ['v' => $c['v']];
  });
  if (isset($res['clash'])) fail($res['clash'] . ' published a newer version while you were editing. Reload to see it, then make your change again.', 409);
  $c = get('content');
  mutate('versions', [], function (&$vs) use ($c) { array_unshift($vs, ['v' => $c['v'], 'at' => $c['at'], 'by' => $c['by'], 'note' => $c['note']]); foreach (array_slice($vs, 40) as $old) @unlink(path('versions/v' . $old['v'])); $vs = array_slice($vs, 0, 40); });
  audit('Published content, version ' . $c['v'] . ($c['note'] ? ': ' . $c['note'] : ''), $me); out(['v' => $c['v'], 'at' => $c['at']]);
case 'content.version':
  $me = staff('leader'); $v = (int) ($_GET['v'] ?? -1); $c = get('versions/v' . $v); if (!$c) fail('That version is no longer kept.', 404); out($c);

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
  audit(ucfirst($want) . ' update: ' . $res['update']['title'], $me); out($res);
case 'update.delete':
  $need('POST'); $me = staff(); $id = str(body()['id'] ?? '', 20);
  $t = mutate('updates', [], function (&$all) use ($id, $me) { foreach ($all as $k => $u) if ($u['id'] === $id && ($me['role'] === 'leader' || ($u['byId'] === $me['id'] && $u['status'] !== 'published'))) { array_splice($all, $k, 1); return $u['title']; } return null; });
  if ($t === null) fail('That piece could not be removed.', 403); audit('Removed update: ' . $t, $me); out(['ok' => true]);

/* ===== staff: people ===== */
case 'user.save':
  $need('POST'); $me = staff('leader'); $b = body();
  $res = mutate('users', [], function (&$us) use ($b, $me) {
    $id = str($b['id'] ?? '', 20); $email = strtolower(str($b['email'] ?? '', 120, true)); $i = null;
    foreach ($us as $k => $u) { if ($u['id'] === $id) $i = $k; elseif ($u['email'] === $email) return ['error' => 'Someone already signs in with that email.']; }
    $u = $i === null ? ['id' => uid(), 'created' => date('c')] : $us[$i];
    $u['name'] = str($b['name'] ?? '', 80, true); $u['email'] = $email;
    $u['role'] = in_array($b['role'] ?? '', ROLES, true) ? $b['role'] : 'contributor'; $u['group'] = in_array($b['group'] ?? '', GROUPS, true) ? $b['group'] : 'school';
    $u['active'] = !isset($b['active']) || !empty($b['active']);
    if ($u['id'] === $me['id']) { $u['role'] = 'leader'; $u['active'] = true; }
    $pw = (string) ($b['password'] ?? ''); if ($i === null || $pw !== '') { goodPassword($pw); $u['hash'] = password_hash($pw, PASSWORD_DEFAULT); }
    if ($i === null) $us[] = $u; else $us[$i] = $u;
    $leaders = array_filter($us, fn($x) => $x['role'] === 'leader' && !empty($x['active'])); if (!$leaders) return ['error' => 'At least one school leader must remain.'];
    return ['user' => pub($u), 'new' => $i === null];
  });
  if (isset($res['error'])) fail($res['error']);
  audit(($res['new'] ? 'Added ' : 'Changed ') . $res['user']['name'] . ' (' . $res['user']['role'] . ')', $me); out($res);

default: fail('Unknown route', 404);
}
