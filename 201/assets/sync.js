// Live sync: the one module that talks to the relay. The move to Cloudflare swaps this file, not the app.
//
// Today the relay is a public MQTT broker reached over a secure WebSocket, the same one the 101 ran on.
// This file speaks just enough MQTT 3.1.1 for that: connect, subscribe, publish at most once, ping.
// It has no other imports, so the load test runs this same code in Node.
//
// What travels: small anonymous messages only. A slide position, a poll choice under a random id, counts.
// No names and no typed text, ever. Anyone who knows a room code can read that room's messages.

export const RELAY = 'wss://broker.hivemq.com:8884/mqtt';
const NS = 'ail201/v1';
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no I, L, O, 0 or 1: easy to read off a screen
const ID_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789';
const KEEPALIVE = 30;          // seconds, told to the broker
const PING_EVERY = 20000;      // ms
const STALE_AFTER = 50000;     // ms with nothing heard: drop the socket and connect again
const MAX_PACKET = 65536;
const MAX_MESSAGE = 2048;
const OUTBOX = 20;

const enc = new TextEncoder();
const dec = new TextDecoder();

function pick(chars, n) {
  const a = new Uint32Array(n);
  crypto.getRandomValues(a);
  return [...a].map((x) => chars[x % chars.length]).join('');
}

export const newCode = () => pick(CODE_CHARS, 4);
export const newId = () => pick(ID_CHARS, 10);
export const isId = (s) => typeof s === 'string' && /^[a-z0-9]{6,16}$/.test(s);
export function normCode(s) {
  const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return new RegExp(`^[${CODE_CHARS}]{4}$`).test(c) ? c : '';
}

// ---------- MQTT packets ----------

const str = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };

function packet(head, body) {
  const len = [];
  let n = body.length;
  do {
    let d = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) d |= 128;
    len.push(d);
  } while (n > 0);
  return new Uint8Array([head, ...len, ...body]);
}

const CONNECT = (id) => packet(0x10, [...str('MQTT'), 4, 0x02, 0, KEEPALIVE, ...str(id)]);
const SUBSCRIBE = (pid, topic) => packet(0x82, [pid >> 8, pid & 255, ...str(topic), 0]);
const PUBLISH = (topic, text) => packet(0x30, [...str(topic), ...enc.encode(text)]);
const PINGREQ = new Uint8Array([0xc0, 0]);
const DISCONNECT = new Uint8Array([0xe0, 0]);

// ---------- a connection that keeps itself alive ----------

export function connect({ url = RELAY, topics = [], onMessage = () => {}, onStatus = () => {} }) {
  const clientId = `ail${newId()}`;
  let ws = null;
  let ready = false;
  let closed = false;
  let tries = 0;
  let wasOpen = false;   // once a socket has been open, a drop may have hit the whole room at once
  let timer = null;
  let ping = null;
  let heard = 0;
  let buf = new Uint8Array(0);
  let pid = 0;
  const outbox = [];

  const status = (s) => { try { onStatus(s, tries); } catch (e) { console.warn(e); } };

  function open() {
    if (closed) return;
    clearTimeout(timer);
    buf = new Uint8Array(0);
    ready = false;
    status(tries ? 'retrying' : 'connecting');
    try {
      ws = new WebSocket(url, ['mqtt']);
    } catch {
      ws = null;
      retry();
      return;
    }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(CONNECT(clientId));
    ws.onmessage = (e) => { heard = Date.now(); read(e.data); };
    ws.onclose = () => drop(false);
    ws.onerror = () => {};   // a close always follows
  }

  // Forget this socket and connect again: now, or after a growing wait.
  function drop(now) {
    if (ws) {
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      try { ws.close(); } catch { /* already gone */ }
      ws = null;
    }
    ready = false;
    clearInterval(ping);
    if (closed) return;
    status('retrying');
    if (now) { tries++; open(); } else retry();
  }

  // A first connection tries again after a growing wait, give or take a quarter. After a drop, the whole room may
  // have lost the relay at once, through one venue's wifi, and a public broker limits how fast connections arrive.
  // So each phone waits a random time from a quarter second up to twice that wait, and the room comes back spread
  // out (full jitter; v0.95, audit 93, F89).
  function retry() {
    tries++;
    const step = Math.min(10000, 1000 * 2 ** Math.min(tries - 1, 4));
    const wait = wasOpen ? 250 + Math.random() * (Math.min(10000, 2 * step) - 250) : step * (0.75 + Math.random() / 2);
    clearTimeout(timer);
    timer = setTimeout(open, wait);
  }

  function read(data) {
    if (typeof data === 'string') return;
    const chunk = new Uint8Array(data);
    const joined = new Uint8Array(buf.length + chunk.length);
    joined.set(buf);
    joined.set(chunk, buf.length);
    buf = joined;
    for (;;) {
      if (buf.length < 2) return;
      let len = 0;
      let mult = 1;
      let i = 1;
      let byte;
      do {
        if (i >= buf.length) return;
        byte = buf[i++];
        len += (byte & 127) * mult;
        mult *= 128;
      } while (byte & 128 && i < 5);
      if (byte & 128 || len > MAX_PACKET) { drop(false); return; }
      if (buf.length < i + len) return;
      const head = buf[0];
      const body = buf.subarray(i, i + len);
      buf = buf.slice(i + len);
      handle(head >> 4, head & 15, body);
    }
  }

  function handle(type, flags, body) {
    if (type === 2) {                       // CONNACK
      if (body[1] !== 0) { drop(false); return; }
      ready = true;
      wasOpen = true;
      tries = 0;
      for (const t of topics) { pid = (pid % 65535) + 1; ws.send(SUBSCRIBE(pid, t)); }
      while (outbox.length) ws.send(outbox.shift());
      clearInterval(ping);
      ping = setInterval(() => {
        if (Date.now() - heard > STALE_AFTER) drop(true);
        else if (ws && ready) ws.send(PINGREQ);
      }, PING_EVERY);
      status('open');
    } else if (type === 3) {                // PUBLISH
      const tl = (body[0] << 8) | body[1];
      const topic = dec.decode(body.subarray(2, 2 + tl));
      const qos = (flags >> 1) & 3;
      const payload = body.subarray(2 + tl + (qos ? 2 : 0));
      if (payload.length > MAX_MESSAGE) return;
      try { onMessage(topic, dec.decode(payload)); } catch (e) { console.warn(e); }
    }
    // SUBACK (9) and PINGRESP (13) need nothing: hearing them is enough.
  }

  // A phone back from the background may hold a dead socket: check at once.
  const wake = () => {
    if (closed || document.visibilityState !== 'visible') return;
    if (!ws || Date.now() - heard > PING_EVERY + 5000) drop(true);
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', wake);

  open();

  return {
    publish(topic, text) {
      const p = PUBLISH(topic, text);
      if (ws && ready) ws.send(p);
      else { outbox.push(p); if (outbox.length > OUTBOX) outbox.shift(); }
    },
    close() {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      clearInterval(ping);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', wake);
      if (ws) {
        try { if (ready) ws.send(DISCONNECT); } catch { /* ignore */ }
        ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
        try { ws.close(); } catch { /* ignore */ }
        ws = null;
      }
    },
    get ready() { return ready; },
  };
}

// ---------- a room: the facilitator speaks on one topic, phones on another ----------
// Phones never hear each other, so the room stays quiet however many join.

export function joinRoom({ code, role, url, onMessage = () => {}, onStatus }) {
  const base = `${NS}/${code}`;
  const hear = role === 'host' ? `${base}/p` : `${base}/h`;
  const say = role === 'host' ? `${base}/h` : `${base}/p`;
  const conn = connect({
    url,
    topics: [hear],
    onStatus,
    onMessage(topic, raw) {
      if (topic !== hear) return;
      let m;
      try { m = JSON.parse(raw); } catch { return; }
      if (m && typeof m === 'object' && !Array.isArray(m)) onMessage(m);
    },
  });
  return {
    send: (m) => conn.publish(say, JSON.stringify(m)),
    close: () => conn.close(),
    get ready() { return conn.ready; },
  };
}

// ---------- a check: can this network reach the relay? (v0.94, audit 93, F90) ----------
// A facilitator can test a network in a few seconds without opening a room. It sends one random word to a topic of
// its own, and waits to hear it back. Nothing else travels, and nothing is kept.

export function checkRelay({ url = RELAY, wait = 10000, giveUp = 2 } = {}) {
  return new Promise((resolve) => {
    const topic = `${NS}/check/${newId()}`;
    const word = newId();
    const t0 = Date.now();
    let timer = null;
    let conn = null;
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      conn?.close();
      resolve({ ok, ms: Date.now() - t0 });
    };
    timer = setTimeout(() => finish(false), wait);
    conn = connect({
      url,
      topics: [topic],
      onStatus(s, tries) {
        if (s === 'open') conn.publish(topic, word);
        else if (s === 'retrying' && tries >= giveUp) finish(false);
      },
      onMessage(t, raw) { if (t === topic && raw === word) finish(true); },
    });
  });
}
