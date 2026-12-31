// Checks for the Beatty for Parents content file. Run: node parents/tools/check.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readdirSync, existsSync } from 'node:fs';
import { build } from './calendar.mjs';
const dir = fileURLToPath(new URL('../content/', import.meta.url));
const files = readdirSync(dir).filter(f => /^\d{4}\.json$/.test(f)).sort();
const listed = JSON.parse(readFileSync(dir + 'years.json', 'utf8')).years;
let fail = files.map(f => +f.slice(0, 4)).join() !== listed.join();
if (fail) console.log('FAIL\nyears.json does not list the content files: ' + files.join(', '));
// The films are drawn in widgets.js; their captions are parent facing text, so the house style holds there too.
const WJS = ['widgets.js', 'stories.js'].map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
const FILMS = [...WJS.slice(WJS.indexOf('const FILMS = {')).matchAll(/^    ([a-z]+): \{ title:/gm)].map(x => x[1]);
const caps = [...WJS.matchAll(/(?:cap|sub): "([^"]*)"/g)].map(x => x[1]);
const capBad = caps.filter(c => /[\u2013\u2014]/.test(c) || /[A-Za-z]-[A-Za-z]/.test(c));
if (!FILMS.length || !caps.length || capBad.length) { console.log('FAIL films\n' + (capBad.length ? capBad.map(c => 'house style, film caption: "' + c.slice(0, 70) + '"').join('\n') : 'no films found in widgets.js')); fail = true; }
else console.log(`PASS films: ${FILMS.length} films, ${caps.length} captions (${FILMS.join(', ')})`);
for (const file of files) {
const C = JSON.parse(readFileSync(dir + file, 'utf8'));
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(new Date(s));
const cats = ['exam', 'hbl', 'parents', 'event', 'holiday', 'admin'];
C.events.forEach((e, i) => {
  ok(isDate(e.d), `event ${i}: bad date ${e.d}`); ok(!e.e || (isDate(e.e) && e.e >= e.d), `event ${i}: bad end ${e.e}`);
  ok(e.d.startsWith(String(C.meta.year)), `event ${i}: outside ${C.meta.year}`); ok(cats.includes(e.c), `event ${i}: kind ${e.c}`); ok(e.t, `event ${i}: no title`);
  ok(!e.lv || e.lv.every(n => n >= 1 && n <= 5), `event ${i}: levels`);
  (e.plan || []).forEach(p => { ok(isDate(p.d) && p.d >= e.d && p.d <= (e.e || e.d), `event ${i}: a planned day outside its dates, ${p.d}`); ok([1, 2, 3, 4, 5].every(n => p.rows.some(r => r.lv.includes(n))), `event ${i}: ${p.d} leaves out a level`);
    p.rows.forEach(r => ok(r.do.length && (/^\d\d:\d\d$/.test(r.end || '') || r.when), `event ${i}: ${p.d} needs what happens and a dismissal time`)); });
});
ok(C.meta.year === +file.slice(0, 4), 'meta.year does not match the file name'); ok(/^[A-Z]{3,8}$/.test(C.meta.frame || ''), 'meta.frame missing'); ok(C.heart.map(h => h.k).join('') === C.meta.frame, 'the letters do not spell the frame'); ok(new Set(C.heart.map(h => h.k)).size === C.heart.length, 'letters repeat');
ok(C.heart.every(h => C.terms.some(t => t.id === h.term && t.focus.includes(h.k))), 'a letter is not carried by its term'); ok(Array.isArray(C.library), 'no library list');
const kinds = ['video', 'image', 'html', 'pdf', 'link', 'app'], fors = ['child', 'school', 'know'];
C.library.forEach((x, i) => { ok(x.title && kinds.includes(x.kind) && fors.includes(x.for), `library ${i}: title, kind or for`); ok(/^https:\/\//.test(x.src) || /^(?![a-z][a-z0-9+.-]*:)(?!\/\/)[^<>"\s]+$/i.test(x.src), `library ${i}: address`); });
const guides = C.guides || [], gids = guides.map(g => g.id);
ok(new Set(gids).size === gids.length, 'guide ids repeat');
const ICONS = readFileSync(new URL('../widgets.js', import.meta.url), 'utf8');
guides.forEach((g, i) => {
  C.tasks.forEach(t => i || ok(!t.guide || gids.includes(t.guide), `quick answer ${t.id}: no such guide, ${t.guide}`)); C.library.forEach((x, j) => i || ok(!x.within || gids.includes(x.within), `library ${j}: no such guide, ${x.within}`));
  (g.body || []).forEach(l => { const m = l.match(/^\+ ([a-z]+) \| \S/); ok(l[0] !== '+' || (m && new RegExp(`\\n    ${m[1]}: '`).test(ICONS)), `guide ${g.id}: no such icon, ${l.slice(0, 40)}`); });
  ok(/^[a-z0-9]+$/.test(g.id || '') && g.title && fors.includes(g.for), `guide ${i}: id, title or for`); ok(Array.isArray(g.body) && g.body.some(l => l[0] === '#'), `guide ${g.id}: needs a body with a heading`);
  (g.body || []).forEach(l => { const m = l.match(/^\[[^\]]+\]\(([^)]+)\)$/); if (!m) return; const a = m[1];
    ok(/^https:\/\//.test(a) || C.library.some(x => x.src === a) || (a.startsWith('#guide/') ? gids.includes(a.slice(7)) : /^#(term|year|heart|library|find|voices|letters|howto)$/.test(a)), `guide ${g.id}: button goes nowhere, ${a}`); });
  ok(!g.lv || g.lv.every(n => n >= 1 && n <= 5), `guide ${g.id}: levels`);
  (g.body || []).forEach(l => { const m = l.match(/^\{([a-z]+)(?::([a-z0-9]+))?\}$/); if (!m) return; const S = C.sets || {};
    ok(['pick', 'options', 'mix', 'globe', 'sgmap', 'film', 'howto', 'habits', 'pillars', 'tunein', 'grows'].includes(m[1]), `guide ${g.id}: no such moving part, ${l}`); ok(m[1] !== 'film' || FILMS.includes(m[2]), `guide ${g.id}: no such film, ${l}`); ok(m[1] !== 'howto' || C.tasks.some(t => t.id === m[2] && (t.steps || []).length), `guide ${g.id}: no quick answer with steps, ${l}`);
    ok(m[1] !== 'pick' || (S.pick && S.pick[m[2]]), `guide ${g.id}: nothing to pick from, ${l}`); ok(m[1] !== 'options' || S.options, `guide ${g.id}: no baskets`);
    ok(m[1] !== 'grows' || ((S.grows || []).length === 3 && S.grows.every(x => ['think', 'learn', 'give'].includes(x.id) && x.name && x.be && x.become)), `guide ${g.id}: nothing in sets.grows`);
    ok(m[1] !== 'habits' || ((S.habits || []).length === 4 && S.habits.every(h => h.steps.length === { GROW: 4, ACT: 3, MAP: 3, ASK: 3 }[h.id] && h.steps.every(s => s.w && s.q.length))), `guide ${g.id}: the drawings need GROW with four steps, and ACT, MAP and ASK with three`);
    ok(m[1] !== 'globe' || (S.exchanges && S.home), `guide ${g.id}: no places for the globe`); ok(m[1] !== 'sgmap' || (S.attachments && S.sgmap && S.home), `guide ${g.id}: no places for the map`); });
});
[...C.tasks, ...C.topics].forEach(k => ok(!k.film || FILMS.includes(k.film), `${k.q || k.t}: no such film, ${k.film}`));
C.terms.forEach(t => (t.home || []).forEach(b => ok(b.type !== 'tunein' || ((C.sets || {}).tunein || []).length, `term ${t.id}: no tuning in moves in sets.tunein`)));
((C.sets || {}).tunein || []).forEach(x => ok(['box', 'grounding', 'pmr', 'listen'].includes(x.id) && x.name && (x.id === 'box' || (x.steps || []).length), `tuning in: ${x.id} is not a move tunein.js can draw`));
const win = (x, what) => { ok(!x.from || isDate(x.from), `${what}: first day shown`); ok(!x.until || isDate(x.until), `${what}: last day shown`); ok(!x.from || !x.until || x.from <= x.until, `${what}: shown until a day before it starts`); };
C.library.forEach((x, i) => { win(x, `library ${i}`); ok(!x.added || isDate(x.added), `library ${i}: date added`); }); guides.forEach(g => win(g, `guide ${g.id}`));
// Letters and newsletters: dated, and each has something to read, a summary or the file itself.
const letters = C.letters || [];
letters.forEach((x, i) => {
  ok(x.title && ['letter', 'newsletter', 'notice'].includes(x.kind), `letter ${i}: title or kind`); ok(isDate(x.date) && x.date.startsWith(String(C.meta.year)), `letter ${i}: date ${x.date}`);
  ok(x.note || (x.body && x.body.length) || x.src, `letter ${i}: nothing to read`); ok(!x.src || /^https:\/\//.test(x.src) || (/^(?![a-z][a-z0-9+.-]*:)(?!\/\/)[^<>"\s]+$/i.test(x.src) && existsSync(new URL('../' + x.src, import.meta.url))), `letter ${i}: file not found, ${x.src}`);
  ok(!x.pg || isDate(x.pg), `letter ${i}: Parents Gateway date`); ok(!x.lv || x.lv.every(n => n >= 1 && n <= 5), `letter ${i}: levels`); win(x, `letter ${i}`);
});
C.tasks.forEach(t => { (t.steps || []).forEach((l, i) => ok(typeof l === 'string' && l.split(' | ').length <= 3 && l.trim(), `quick answer ${t.id}: step ${i + 1}`));
  ok(!t.video || /^https:\/\//.test(t.video) || existsSync(new URL('../' + t.video, import.meta.url)), `quick answer ${t.id}: video not found, ${t.video}`); });
(C.glossary || []).forEach((g, i) => ok(g.t && g.m, `glossary ${i}: needs the word and its meaning`));
C.terms.forEach((t, i) => { ok(t.start.startsWith(String(C.meta.year)) && (!i || t.start > C.terms[i - 1].end), `term ${t.id}: order`); ok(isDate(t.start) && isDate(t.end) && t.start < t.end, `term ${t.id}: dates`); ok(t.message.length, `term ${t.id}: no message`); ok(t.focus.every(k => C.heart.some(h => h.k === k)), `term ${t.id}: focus`); });
const ids = [...C.terms.flatMap(t => t.actions.map(a => a.id)), ...C.tasks.map(t => t.id)];
ok(new Set(ids).size === ids.length, 'duplicate ids');
// House style: no hyphens or dashes in anything a parent reads.
const walk = (v, path) => {
  if (typeof v === 'string') { if (/[\u2013\u2014]/.test(v) || (/[A-Za-z]-[A-Za-z]/.test(v.replace(/\]\([^)]*\)$/, '')) && !/^https?:/.test(v))) bad.push(`house style, ${path}: "${v.slice(0, 70)}"`); }
  else if (v && typeof v === 'object') for (const [k, w] of Object.entries(v)) if (!['id', 'd', 'e', 'start', 'end', 'week1', 'updated', 'url', 'src', 'image', 'animation', 'col', 'tags', 'for', 'date', 'from', 'until', 'pg', 'added', 'video'].includes(k)) walk(w, `${path}/${k}`);
};
walk(C, '');
// The walkthrough keeps the house style too, and the words it suggests must find something.
for (const [, t] of readFileSync(new URL('../walk.js', import.meta.url), 'utf8').matchAll(/\b[hp]: '((?:[^'\\]|\\.)*)'/g)) { walk(t, 'walkthrough'); const w = /such as (\w+) or (\w+)/.exec(t); if (w) for (const x of w.slice(1)) ok(JSON.stringify([C.tasks, C.topics, C.guides || []]).toLowerCase().includes(x), `walkthrough: nothing here about ${x}`); }
if (bad.length) { console.log(`FAIL ${file}\n` + bad.join('\n')); fail = true; continue; }
console.log(`PASS ${file}: ${C.events.length} dates, ${C.terms.length} terms, ${C.tasks.length} quick answers, ${C.topics.length} topics, ${C.voices.length} voices, ${C.library.length} library, ${guides.length} guides, ${letters.length} letters, ${(C.glossary || []).length} glossary, frame ${C.meta.frame}`);
}
// An iPhone makes small lettering bigger on a wide page unless the page says not to; an Android phone does not. Every page must say so.
const here = f => new URL('../' + f, import.meta.url), css = readFileSync(here('app.css'), 'utf8'), adj = /-webkit-text-size-adjust:\s*100%/;
const pages = readdirSync(fileURLToPath(here('.')), { recursive: true }).filter(f => f.endsWith('.html'));
const loose = pages.filter(f => { const t = readFileSync(here(f), 'utf8'); return !(adj.test(t) || (/href="[^"]*app\.css/.test(t) && adj.test(css))) || !/name="viewport"[^>]*width=device-width/.test(t); });
// Our recordings are silent, so none may show the phone's own controls, which carry a sound button.
const sound = readFileSync(here('app.js'), 'utf8').match(/<video class="howvid"[^>]*\bcontrols\b/);
if (loose.length || sound) { console.log('FAIL phones\n' + loose.map(f => f + ': add -webkit-text-size-adjust:100% and a width=device-width viewport').join('\n') + (sound ? 'a silent recording shows a sound button' : '')); fail = true; } else console.log(`PASS phones: ${pages.length} pages keep their lettering on an iPhone, and silent films show no sound button`);
// The calendar files a phone subscribes to must match the dates in the content files.
const cal = build(), stale = Object.keys(cal).filter(f => { try { return readFileSync(new URL('../calendar/' + f, import.meta.url), 'utf8') !== cal[f]; } catch { return true; } });
if (stale.length) { console.log('FAIL calendar: ' + stale.join(', ') + ' out of date. Run: node parents/tools/calendar.mjs'); fail = true; } else console.log(`PASS calendar: ${Object.keys(cal).length} files match the dates`);
if (fail) process.exit(1);
