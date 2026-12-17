<?php
declare(strict_types=1);
/*
 * Sign in with Singpass (the FAPI 2.0 Authentication API), with no libraries.
 * Pushed authorisation request, PKCE, DPoP, private_key_jwt, and an ID token that is signed then encrypted.
 * Only the scope "openid" is asked for: Singpass returns an opaque identifier for the person, and nothing else is read.
 * Needs PHP 8.1 with openssl. Uses get(), put(), mutate() and DATA from index.php.
 */
final class SpError extends RuntimeException {}

function b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function b64d(string $s): string { $r = base64_decode(strtr($s, '-_', '+/'), true); if ($r === false) throw new SpError('Bad encoding'); return $r; }

/* ---------- keys: P-256 only ---------- */
function ec_new(): string {
  $k = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
  if (!$k || !openssl_pkey_export($k, $pem)) throw new SpError('This server cannot create keys');
  return $pem;
}
function ec_public_jwk(string $pem): array {
  $d = openssl_pkey_get_details(openssl_pkey_get_private($pem) ?: throw new SpError('Bad key'));
  return ['kty' => 'EC', 'crv' => 'P-256', 'x' => b64u(str_pad($d['ec']['x'], 32, "\0", STR_PAD_LEFT)), 'y' => b64u(str_pad($d['ec']['y'], 32, "\0", STR_PAD_LEFT))];
}
function ec_pem_from_jwk(array $j): string {
  if (($j['kty'] ?? '') !== 'EC' || ($j['crv'] ?? '') !== 'P-256') throw new SpError('Unsupported key');
  $x = b64d($j['x']); $y = b64d($j['y']); if (strlen($x) !== 32 || strlen($y) !== 32) throw new SpError('Bad key');
  $der = hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . "\x04" . $x . $y;
  return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}
function jwk_thumb(array $j): string { return b64u(hash('sha256', json_encode(['crv' => $j['crv'], 'kty' => $j['kty'], 'x' => $j['x'], 'y' => $j['y']], JSON_UNESCAPED_SLASHES), true)); }

/* ---------- ES256 ---------- */
function der_to_raw(string $der): string {
  $p = 2; if (ord($der[1]) & 0x80) $p += ord($der[1]) & 0x7f; $o = '';
  for ($i = 0; $i < 2; $i++) { if ($der[$p] !== "\x02") throw new SpError('Bad signature'); $l = ord($der[$p + 1]); $v = ltrim(substr($der, $p + 2, $l), "\0"); $o .= str_pad($v, 32, "\0", STR_PAD_LEFT); $p += 2 + $l; }
  return $o;
}
function raw_to_der(string $raw): string {
  if (strlen($raw) !== 64) throw new SpError('Bad signature'); $o = '';
  foreach (str_split($raw, 32) as $v) { $v = ltrim($v, "\0"); if ($v === '' || ord($v[0]) & 0x80) $v = "\0" . $v; $o .= "\x02" . chr(strlen($v)) . $v; }
  return "\x30" . chr(strlen($o)) . $o;
}
function jws_sign(array $header, array $claims, string $pem): string {
  $in = b64u(json_encode($header, JSON_UNESCAPED_SLASHES)) . '.' . b64u(json_encode($claims, JSON_UNESCAPED_SLASHES));
  if (!openssl_sign($in, $sig, $pem, OPENSSL_ALGO_SHA256)) throw new SpError('Could not sign');
  return $in . '.' . b64u(der_to_raw($sig));
}
/* Returns the claims of a compact JWS, after checking its ES256 signature against one of the given keys. */
function jws_verify(string $jws, array $jwks): array {
  $p = explode('.', $jws); if (count($p) !== 3) throw new SpError('Bad token');
  $h = json_decode(b64d($p[0]), true); if (($h['alg'] ?? '') !== 'ES256') throw new SpError('Unexpected signature type');
  $keys = array_filter($jwks, fn($k) => ($k['kty'] ?? '') === 'EC' && ($k['crv'] ?? '') === 'P-256' && ($k['use'] ?? 'sig') === 'sig' && (!isset($h['kid']) || ($k['kid'] ?? null) === $h['kid']));
  foreach ($keys as $k) if (openssl_verify($p[0] . '.' . $p[1], raw_to_der(b64d($p[2])), ec_pem_from_jwk($k), OPENSSL_ALGO_SHA256) === 1) { $c = json_decode(b64d($p[1]), true); if (!is_array($c)) throw new SpError('Bad token'); return $c; }
  throw new SpError('The signature could not be checked');
}

/* ---------- JWE: ECDH-ES + AES key wrap, with A256CBC-HS512 or A256GCM content ---------- */
function aes_unwrap(string $kek, string $wrapped): string {
  $n = intdiv(strlen($wrapped), 8) - 1; if ($n < 2 || strlen($wrapped) % 8) throw new SpError('Bad wrapped key');
  $a = substr($wrapped, 0, 8); $r = str_split(substr($wrapped, 8), 8); $cipher = 'aes-' . (strlen($kek) * 8) . '-ecb';
  for ($j = 5; $j >= 0; $j--) for ($i = $n; $i >= 1; $i--) {
    $t = pack('J', $n * $j + $i); $b = openssl_decrypt(($a ^ $t) . $r[$i - 1], $cipher, $kek, OPENSSL_RAW_DATA | OPENSSL_ZERO_PADDING);
    if ($b === false) throw new SpError('Could not unwrap'); $a = substr($b, 0, 8); $r[$i - 1] = substr($b, 8);
  }
  if (!hash_equals(str_repeat("\xA6", 8), $a)) throw new SpError('Could not unwrap'); return implode('', $r);
}
function jwe_decrypt(string $jwe, string $privatePem): string {
  $p = explode('.', $jwe); if (count($p) !== 5) throw new SpError('The token was not encrypted as expected');
  $h = json_decode(b64d($p[0]), true); $alg = $h['alg'] ?? ''; $enc = $h['enc'] ?? '';
  if (!preg_match('/^ECDH-ES\+A(128|192|256)KW$/', $alg, $m)) throw new SpError('Unsupported key agreement');
  $z = openssl_pkey_derive(openssl_pkey_get_public(ec_pem_from_jwk($h['epk'] ?? [])), openssl_pkey_get_private($privatePem));
  if ($z === false) throw new SpError('Could not agree a key'); $z = str_pad($z, 32, "\0", STR_PAD_LEFT);
  $lv = fn(string $s) => pack('N', strlen($s)) . $s; $bits = (int) $m[1];
  $kek = substr(hash('sha256', pack('N', 1) . $z . $lv($alg) . $lv(isset($h['apu']) ? b64d($h['apu']) : '') . $lv(isset($h['apv']) ? b64d($h['apv']) : '') . pack('N', $bits), true), 0, intdiv($bits, 8));
  $cek = aes_unwrap($kek, b64d($p[1])); $iv = b64d($p[2]); $ct = b64d($p[3]); $tag = b64d($p[4]); $aad = $p[0];
  if ($enc === 'A256GCM') { if (strlen($cek) !== 32 || strlen($tag) !== 16 || strlen($iv) !== 12) throw new SpError('Bad key'); $pt = openssl_decrypt($ct, 'aes-256-gcm', $cek, OPENSSL_RAW_DATA, $iv, $tag, $aad); }
  elseif ($enc === 'A256CBC-HS512') {
    if (strlen($cek) !== 64) throw new SpError('Bad key');
    $want = substr(hash_hmac('sha512', $aad . $iv . $ct . pack('J', strlen($aad) * 8), substr($cek, 0, 32), true), 0, 32);
    if (!hash_equals($want, $tag)) throw new SpError('The token failed its integrity check');
    $pt = openssl_decrypt($ct, 'aes-256-cbc', substr($cek, 32), OPENSSL_RAW_DATA, $iv);
  } else throw new SpError('Unsupported encryption');
  if ($pt === false) throw new SpError('The token could not be opened'); return $pt;
}

/* ---------- HTTP ---------- */
function sp_http(string $method, string $url, array $headers = [], ?array $form = null): array {
  $hs = ['Accept: application/json']; foreach ($headers as $k => $v) $hs[] = "$k: $v"; $body = $form === null ? null : http_build_query($form);
  if ($body !== null) $hs[] = 'Content-Type: application/x-www-form-urlencoded';
  if (function_exists('curl_init')) {
    $c = curl_init($url); $rh = [];
    curl_setopt_array($c, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $hs, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_FOLLOWLOCATION => false,
      CURLOPT_HEADERFUNCTION => function ($c, $line) use (&$rh) { $kv = explode(':', $line, 2); if (count($kv) === 2) $rh[strtolower(trim($kv[0]))] = trim($kv[1]); return strlen($line); }]);
    if ($body !== null) curl_setopt($c, CURLOPT_POSTFIELDS, $body);
    $out = curl_exec($c); $code = (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE); curl_close($c);
    if ($out === false) throw new SpError('Singpass could not be reached');
  } else {
    $ctx = stream_context_create(['http' => ['method' => $method, 'header' => implode("\r\n", $hs), 'content' => $body ?? '', 'timeout' => 15, 'ignore_errors' => true, 'follow_location' => 0]]);
    $out = @file_get_contents($url, false, $ctx); if ($out === false) throw new SpError('Singpass could not be reached');
    $rh = []; $code = 0; foreach ($http_response_header ?? [] as $line) { if (preg_match('#^HTTP/\S+ (\d+)#', $line, $mm)) $code = (int) $mm[1]; $kv = explode(':', $line, 2); if (count($kv) === 2) $rh[strtolower(trim($kv[0]))] = trim($kv[1]); }
  }
  return ['code' => $code, 'headers' => $rh, 'json' => json_decode((string) $out, true), 'raw' => (string) $out];
}

/* ---------- this site as a Singpass client ---------- */
function sp_cfg(): ?array {
  global $cfg; $c = $cfg['singpass'] ?? [];
  if (getenv('BPS_SP_ISSUER')) $c = ['issuer' => getenv('BPS_SP_ISSUER'), 'client_id' => getenv('BPS_SP_CLIENT') ?: 'bps'] + $c;
  if (empty($c['issuer']) || empty($c['client_id'])) return null;
  $c['issuer'] = rtrim($c['issuer'], '/'); $c += ['context' => 'APP_AUTHENTICATION_DEFAULT', 'scope' => 'openid'];
  return $c;
}
function sp_base(): string {
  global $cfg; if (!empty($cfg['base'])) return rtrim($cfg['base'], '/');
  $https = (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'), '/');
}
function sp_redirect_uri(): string { return sp_cfg()['redirect'] ?? sp_base() . '/callback.php'; }
function sp_jwks_uri(): string { return sp_base() . '/jwks.php'; }
/* This site's own two keys: one to sign with, one that Singpass encrypts to. Made once, kept in the data folder. */
function sp_keys(): array {
  $k = get('spkeys'); if ($k) return $k;
  return mutate('spkeys', null, function (&$k) { if (!$k) { $id = date('Ymd') . '-' . bin2hex(random_bytes(3)); $k = ['sig' => ['kid' => "bps-sig-$id", 'pem' => ec_new()], 'enc' => ['kid' => "bps-enc-$id", 'pem' => ec_new()], 'made' => date('c')]; } return $k; });
}
function sp_public_jwks(): array {
  $k = sp_keys();
  return ['keys' => [ec_public_jwk($k['sig']['pem']) + ['kid' => $k['sig']['kid'], 'use' => 'sig', 'alg' => 'ES256'], ec_public_jwk($k['enc']['pem']) + ['kid' => $k['enc']['kid'], 'use' => 'enc', 'alg' => 'ECDH-ES+A256KW']]];
}
function sp_discovery(bool $fresh = false): array {
  $c = sp_cfg(); $d = get('spdisco');
  if (!$fresh && $d && ($d['issuer'] ?? '') === $c['issuer'] && ($d['_at'] ?? 0) > time() - 86400) return $d;
  $r = sp_http('GET', $c['issuer'] . '/.well-known/openid-configuration'); $j = $r['json'];
  if ($r['code'] !== 200 || !is_array($j) || rtrim($j['issuer'] ?? '', '/') !== $c['issuer']) throw new SpError('Singpass did not describe itself as expected');
  foreach (['pushed_authorization_request_endpoint', 'authorization_endpoint', 'token_endpoint', 'jwks_uri'] as $need) if (empty($j[$need])) throw new SpError('Singpass did not describe itself as expected');
  $k = sp_http('GET', $j['jwks_uri']); if ($k['code'] !== 200 || !is_array($k['json']['keys'] ?? null)) throw new SpError('The Singpass keys could not be read');
  $j['_keys'] = $k['json']['keys']; $j['_at'] = time(); put('spdisco', $j); return $j;
}
function sp_assertion(array $c): string {
  $k = sp_keys()['sig']; $now = time();
  return jws_sign(['alg' => 'ES256', 'typ' => 'JWT', 'kid' => $k['kid']], ['iss' => $c['client_id'], 'sub' => $c['client_id'], 'aud' => $c['issuer'], 'jti' => bin2hex(random_bytes(16)), 'iat' => $now, 'exp' => $now + 110], $k['pem']);
}
function sp_dpop(string $pem, string $method, string $url, ?string $nonce = null): string {
  $now = time(); $cl = ['htm' => $method, 'htu' => $url, 'jti' => bin2hex(random_bytes(16)), 'iat' => $now, 'exp' => $now + 110]; if ($nonce) $cl['nonce'] = $nonce;
  return jws_sign(['typ' => 'dpop+jwt', 'alg' => 'ES256', 'jwk' => ec_public_jwk($pem)], $cl, $pem);
}
/* A POST that proves possession of the session's key, and answers once if Singpass asks for a fresh nonce. */
function sp_post(string $url, callable $form, string $dpopPem): array {
  $r = sp_http('POST', $url, ['DPoP' => sp_dpop($dpopPem, 'POST', $url)], $form());
  if (($r['json']['error'] ?? '') === 'use_dpop_nonce' && !empty($r['headers']['dpop-nonce'])) $r = sp_http('POST', $url, ['DPoP' => sp_dpop($dpopPem, 'POST', $url, $r['headers']['dpop-nonce'])], $form());   // a fresh assertion each time
  return $r;
}
/* Step 1. Returns [where to send the browser, what to remember until it comes back]. */
function sp_begin(): array {
  $c = sp_cfg() ?? throw new SpError('Singpass is not set up'); $d = sp_discovery();
  $flow = ['state' => b64u(random_bytes(32)), 'nonce' => b64u(random_bytes(32)), 'verifier' => b64u(random_bytes(48)), 'dpop' => ec_new(), 'redirect' => sp_redirect_uri(), 'at' => time()];
  $form = fn() => ['response_type' => 'code', 'client_id' => $c['client_id'], 'redirect_uri' => $flow['redirect'], 'scope' => $c['scope'], 'state' => $flow['state'], 'nonce' => $flow['nonce'],
    'code_challenge' => b64u(hash('sha256', $flow['verifier'], true)), 'code_challenge_method' => 'S256',
    'client_assertion_type' => 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer', 'client_assertion' => sp_assertion($c)] + ($c['context'] ? ['authentication_context_type' => $c['context']] : []);
  $r = sp_post($d['pushed_authorization_request_endpoint'], $form, $flow['dpop']);
  if (empty($r['json']['request_uri'])) { error_log('Singpass PAR refused: ' . substr($r['raw'], 0, 300)); throw new SpError('Singpass did not accept the request'); }
  return [$d['authorization_endpoint'] . '?' . http_build_query(['client_id' => $c['client_id'], 'request_uri' => $r['json']['request_uri']]), $flow];
}
/* Step 2. Returns the person's Singpass identifier (an opaque value, not an NRIC) once every check has passed. */
function sp_finish(array $flow, string $code, string $state): string {
  $c = sp_cfg() ?? throw new SpError('Singpass is not set up'); $d = sp_discovery();
  if (time() - ($flow['at'] ?? 0) > 600) throw new SpError('That took too long. Please try again.');
  if (!hash_equals($flow['state'] ?? '', $state)) throw new SpError('The reply did not match the request');
  $r = sp_post($d['token_endpoint'], fn() => ['grant_type' => 'authorization_code', 'code' => $code, 'redirect_uri' => $flow['redirect'], 'code_verifier' => $flow['verifier'], 'client_id' => $c['client_id'],
    'client_assertion_type' => 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer', 'client_assertion' => sp_assertion($c)], $flow['dpop']);
  $tok = $r['json']['id_token'] ?? null; if (!is_string($tok)) { error_log('Singpass token refused: ' . substr($r['raw'], 0, 300)); throw new SpError('Singpass did not confirm the sign in'); }
  $jws = substr_count($tok, '.') === 4 ? jwe_decrypt($tok, sp_keys()['enc']['pem']) : throw new SpError('The token was not encrypted as expected');
  try { $cl = jws_verify($jws, $d['_keys']); } catch (SpError $e) { $cl = jws_verify($jws, sp_discovery(true)['_keys']); }
  $now = time(); $aud = (array) ($cl['aud'] ?? []);
  if (rtrim((string) ($cl['iss'] ?? ''), '/') !== $c['issuer'] || !in_array($c['client_id'], $aud, true)) throw new SpError('The token was meant for someone else');
  if (($cl['exp'] ?? 0) < $now - 60 || ($cl['iat'] ?? 0) > $now + 60) throw new SpError('The token has expired');
  if (!hash_equals($flow['nonce'], (string) ($cl['nonce'] ?? ''))) throw new SpError('The reply did not match the request');
  $sub = (string) ($cl['sub'] ?? ''); if ($sub === '') throw new SpError('Singpass did not say who signed in');
  return $sub;
}
