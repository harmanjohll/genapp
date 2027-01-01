/* Reads an idea aloud with the voice that the phone already has. Nothing is downloaded, and only our own published text is ever read out. */
const S = globalThis.speechSynthesis;
export const canListen = () => !!S && typeof SpeechSynthesisUtterance === 'function';
const voice = () => { const v = S.getVoices().filter(x => /^en/i.test(x.lang)), rank = x => (x.localService ? 4 : 0) + (/en.SG/i.test(x.lang) ? 3 : /en.(GB|AU|IE|IN)/i.test(x.lang) ? 2 : 1); return v.sort((a, b) => rank(b) - rank(a))[0]; };
/** parts: the paragraphs. on({ at, playing, ended, silent }) is called as it goes. */
export function reader(parts, on) {
  let at = 0, rate = 1, turn = 0, playing = false; const tell = more => on({ at, playing, of: parts.length, rate, ...more });
  const say = () => {
    const mine = ++turn; S.cancel(); if (at >= parts.length) { at = 0; playing = false; return tell({ ended: true }); } const u = new SpeechSynthesisUtterance(parts[at]), v = voice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB'; u.rate = rate;
    u.onend = () => { if (mine === turn && playing) { at++; say(); } }; u.onerror = e => { if (mine === turn && !/interrupted|canceled/.test(e.error)) { playing = false; tell({ silent: true }); } }; S.speak(u); tell();
    clearTimeout(say.t); say.t = setTimeout(() => { if (mine === turn && playing && !S.speaking && !S.pending) { playing = false; tell({ silent: true }); } }, 2500);
  };
  return { play() { playing = true; say(); }, pause() { playing = false; turn++; S.cancel(); tell(); }, go(n) { at = Math.max(0, Math.min(parts.length - 1, n)); if (playing) say(); else tell(); }, next() { this.go(at + 1); }, back() { this.go(at - 1); }, speed() { rate = { 1: 1.2, 1.2: 1.4, 1.4: 0.9, 0.9: 1 }[rate] ?? 1; if (playing) say(); else tell(); }, stop() { playing = false; turn++; clearTimeout(say.t); S.cancel(); }, get playing() { return playing; } };
}
