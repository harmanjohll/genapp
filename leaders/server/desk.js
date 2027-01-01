/* The desk: the one place that decides who may read and who may change what.
   On Spaceship it runs on the server. In the trial it runs in the page, over lists of made up people on that device. The rules are the same.

     const desk = makeDesk({ store, clusters, modules, owners, trial });
     const { status, body } = await desk(email, request);       email comes from the sign in, never from the page

   store     where the tables are kept: see memory.js
   clusters  { S1: [schools], ... } from content/schools.json
   modules   the list in content/modules.json: one module for each group of leaders, and one for each course
   owners    emails that are admin before anyone else is
   trial     true while the app is tried on made up people: a new person is let in at once

   Every answer carries the whole of what that person may have, worked out again each time. Nothing else is ever sent.

   Whom a row is for has two parts. module says which leaders: a module's id, or nothing for all school leaders. scope says where: the zone, or one cluster.
   Who runs things has two parts too. An admin runs the whole app. Someone who runs a module (people.runs) is admin for that module alone: a VPA on the
   VPA committee never receives what Principals shared with one another, or what they said in a survey. */

import { match, opens } from './pair.js';
const LIMIT = { short: 160, line: 400, text: 6000, file: 3_000_000, piece: 90_000 };
export const ACROSS = 'Across schools'; // for people who do not belong to one school, and so to no cluster
export const SMALL = 5, GROUP = 8; // a survey without names shows nothing until this many have answered, and no cluster apart until it has this many
export const KINDS = ['reflection', 'ask', 'offer', 'problem', 'resource'];
export const FILES = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', txt: 'text/plain', csv: 'text/csv' };
const HOUR = 3600000, DAY = 86400000, WITHIN = ['people', 'sessions', 'rooms', 'picks']; // all that a room needs

class No extends Error { constructor(why, status = 400) { super(why); this.status = status; } }
const no = (why, status) => { throw new No(why, status); };
const str = (v, most = LIMIT.short) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, most);
const list = (v, most = 12, f = x => str(x)) => (Array.isArray(v) ? v : []).slice(0, most).map(f).filter(Boolean);
const one = (v, of, other) => (of.includes(v) ? v : other);
const num = (v, lo, hi, other) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : other);
/** Only a web address may be a link. Anything else, such as javascript:, is refused. */
export const link = v => { const s = str(v, 1000); if (!s) return ''; let u; try { u = new URL(s); } catch { no('That link does not look right. It should begin with https.'); } if (u.protocol !== 'https:' && u.protocol !== 'http:') no('That link does not look right. It should begin with https.'); return u.href; };
const slides = v => (/^[a-z0-9-]{1,60}$/.test(v ?? '') ? v : ''); // which set of slides, by its id in content
const thing = v => (/^(idea|case|tool|walk|book|path|session|sitting|part|deck):[a-z0-9-]{1,60}$/.test(v ?? '') ? v : '');
const clean = (v, depth = 0) => { // whatever a tool saves: plain values only, and not too much of it
  if (typeof v === 'string') return v.slice(0, 1500); if (typeof v === 'number' || typeof v === 'boolean') return v; if (depth > 4 || v == null) return null;
  if (Array.isArray(v)) return v.slice(0, 60).map(x => clean(x, depth + 1)); return Object.fromEntries(Object.entries(v).slice(0, 40).filter(([k]) => /^[a-z_]{1,30}$/i.test(k)).map(([k, x]) => [k, clean(x, depth + 1)]));
};

/** Which groups may be shown, when the total is shown too. A small group stays hidden, and so does enough of the rest that nobody can work it out by taking away. */
export function showable(counts) {
  const all = Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => a[1] - b[1]), hide = all.filter(([, n]) => n < GROUP), rest = all.filter(([, n]) => n >= GROUP);
  while (hide.length && rest.length && hide.reduce((t, [, n]) => t + n, 0) < GROUP) hide.push(rest.shift());
  return rest.map(([k]) => k).sort();
}

/** What admin sees of a survey: totals, and comments in no order. Never who said what, unless the survey said so at the top.
    Without names, the results wait until the survey has closed. Otherwise, looking before and after one more person answers would show what that person said. */
export function results(survey, responses, people, now = Infinity) {
  const mine = responses.filter(r => r.survey === survey.id), n = mine.length, who = id => people.find(p => p.id === id), closed = survey.close <= now;
  if (!survey.named && (!closed || n < SMALL)) return { n, closed, wait: SMALL };
  const tally = (q, rows) => {
    const a = rows.map(r => r.answers?.[q.id]).filter(v => v != null && v !== '' && !(Array.isArray(v) && !v.length));
    if (q.kind === 'scale') { const c = [0, 0, 0, 0, 0]; for (const v of a) c[v - 1]++; return { n: a.length, counts: c, mean: a.length ? Math.round(a.reduce((t, v) => t + v, 0) / a.length * 10) / 10 : null }; }
    if (q.kind === 'one' || q.kind === 'many') { const c = q.options.map(() => 0); for (const v of a) for (const i of [v].flat()) c[i]++; return { n: a.length, counts: c }; }
    return { n: a.length, texts: a.map(String).sort((x, y) => x.localeCompare(y)) }; // in the order of the alphabet, so the order says nothing
  };
  const groups = {}; for (const r of mine) { const c = r.cluster ?? who(r.person)?.cluster ?? ''; if (c) (groups[c] ??= []).push(r); }
  const apart = q => { const g = Object.entries(groups).map(([cluster, rows]) => { const { n, mean } = tally(q, rows); return { cluster, n, mean }; }).sort((a, b) => a.cluster.localeCompare(b.cluster)), ok = showable(Object.fromEntries(g.map(x => [x.cluster, x.n]))); return survey.named ? g : g.filter(x => ok.includes(x.cluster)); }; // worked out for each question, because people skip some
  const out = survey.questions.map(q => ({ id: q.id, ...tally(q, mine), ...(q.kind === 'scale' ? { clusters: apart(q) } : {}) })), least = Math.min(...out.filter(q => q.clusters).map(q => q.clusters.length));
  return {
    n, closed, questions: out, hidden: Number.isFinite(least) ? Object.keys(groups).length - least : 0,
    ...(survey.named ? { named: mine.map(r => ({ name: who(r.person)?.name ?? 'Someone who has left', cluster: who(r.person)?.cluster ?? '', answers: r.answers })) } : {}),
  };
}

export function makeDesk({ store, clusters, modules = [], owners = [], trial = false, clock = () => Date.now(), id = () => crypto.randomUUID().slice(0, 13).replace('-', '') }) {
  const clusterOf = school => Object.keys(clusters).find(c => clusters[c].includes(school)) ?? '';
  const mail = v => str(v, 200).toLowerCase();

  return async function desk(email, req = {}) {
    const me = mail(email); if (!me) return { status: 401, body: { why: 'Please sign in first.' } };
    try {
      const act = req.do && req.do !== 'look' ? ACTS[req.do] : null; if (req.do && req.do !== 'look' && !act) no('The app asked for something that this desk does not do.');
      if (req.do === 'room.look' && Number.isInteger(req.since) && await store.version() === req.since) return { status: 200, body: { same: true, version: req.since } }; // many phones ask this every few seconds, so it costs next to nothing
      for (let turn = 0; turn < 6; turn++) {
        const { version, tables } = await store.load({ piece: req.do === 'file' ? `${str(req.file, 40)}/${num(req.n, 0, 99, 0)}` : '', ...(act?.room ? { only: WITHIN } : {}) }), now = clock(), T = new Proxy(tables, { get: (t, k) => (t[k] ??= []) });
        const ops = [], put = (t, row) => { const i = T[t].findIndex(r => r.id === row.id); if (i < 0) T[t].push(row); else T[t][i] = row; ops.push({ table: t, put: row }); return row; };
        const drop = (t, f) => { for (const r of T[t].filter(f)) ops.push({ table: t, drop: r.id }); T[t] = T[t].filter(r => !f(r)); };
        const who = () => { const P = T.people.find(p => mail(p.email) === me && p.state !== 'left'), isIn = P?.state === 'in', admin = (isIn && !!P.admin) || owners.map(mail).includes(me); return { P, isIn, admin, runs: admin ? modules.map(m => m.id) : isIn ? (P.runs ?? []).filter(x => modules.some(m => m.id === x)) : [] }; }, { P, isIn, admin, runs } = who(), team = admin || runs.length > 0;
        const cx = { T, now, P, isIn, admin, runs, modules, put, drop, me, id, clusterOf, clusters, trial, get: (t, x) => T[t].find(r => r.id === x) };
        let extra = {};
        if (act) {
          if (act.who === 'in' && !isIn && !admin) no('This opens once the admin team has confirmed your sign up.', 403);
          if (act.who === 'team' && !team) no('Only the admin team can do this.', 403);
          if (act.who === 'admin' && !admin) no('Only the admin team can do this.', 403);
          if (act.who === 'in' && !P) no('Please sign up first.', 403);
          if (act.who === 'self' && !P) no('Please sign up first.', 403);
          extra = act.run(req, cx) ?? {};
        }
        if (act?.room) sweep(cx); else settle(cx);
        const apart = !!act?.apart && ops.every(o => o.table === 'picks' && o.put); // it changes this person's own row and nothing else, so nobody else's save can spoil it
        if (ops.length && !await store.save({ version, ops, ...(apart ? { apart } : {}) })) continue; // someone else saved first, so look again and do it once more
        if (act?.room) return { status: 200, body: { room: roomView(cx, req.session), version: version + (ops.length && !apart ? 1 : 0) } }; // the room alone, and not the whole app
        return { status: 200, body: { ...view({ ...cx, ...who() }), ...extra, version: version + (ops.length ? 1 : 0) } };
      }
      no('Several people saved at the same moment. Please try again.', 409);
    } catch (e) { if (e instanceof No) return { status: e.status, body: { why: e.message } }; throw e; }
  };
}

/** Does this person run what a row is for? A row for all school leaders belongs to the admins of the whole app. */
const can = (cx, module) => cx.admin || (!!module && cx.runs.includes(module));
/** Is this person one of the leaders that a module is for? A course has no list, so it is for everyone. */
const isFor = (cx, module, role = cx.P?.role) => { if (!module) return true; const m = cx.modules.find(x => x.id === module); return !!m && (m.kind === 'group' ? m.id === role : !m.for || m.for.includes(role)); };
/** Is a session, a survey or a notice meant for this person? */
const meant = (cx, row) => !!cx.P && isFor(cx, row.module) && (row.scope === 'zone' || row.scope === cx.P.cluster);
const near = (cx, row) => can(cx, row.module) || meant(cx, row);
const canSee = (cx, p) => p && (can(cx, p.module) || p.person === cx.P?.id || (!!cx.P && isFor(cx, p.module) && (p.scope === 'zone' || (!!p.cluster && p.cluster === cx.P.cluster))));
const group = (cx, role = cx.P?.role) => cx.modules.find(m => m.kind === 'group' && m.id === role) ?? null;
/** A module as it stands: what came with the app, and what its team has written since. */
const whole = (cx, m) => m && { ...m, ...(cx.T.modules.find(x => x.id === m.id) ?? {}) };
const community = (cx, role, v) => (whole(cx, group(cx, role))?.communities?.some(c => c.id === v) ? v : '');
/** The module that someone on the team is writing for. */
const mod = (cx, v, was) => { const m = v === undefined ? was ?? (cx.admin ? '' : cx.runs[0]) : str(v, 30); if (m && !cx.modules.some(x => x.id === m)) no('The app did not say which leaders this is for.'); if (!can(cx, m) || (was !== undefined && !can(cx, was))) no('Only the admin team for these leaders can do this.', 403); return m; };

/* What one person may have. Everything that leaves the desk leaves through here, or through results() and file.get. */
function view(cx) {
  const { T, now, P, isIn, admin, runs, me } = cx, team = admin || runs.length > 0;
  const mine = t => (P ? T[t].filter(r => r.person === P.id) : []), out = { me: P ? { ...P, admin } : null, admin, runs, modules: T.modules, mine: P ? { prefs: T.prefs.find(r => r.id === P.id) ?? null, progress: mine('progress'), notes: mine('notes'), trials: mine('trials'), works: mine('works'), shelf: mine('shelf') } : null };
  if (!isIn && !admin) return { ...out, people: [], posts: [], replies: [], sessions: [], questions: [], surveys: [], notices: [], circles: [], round: null, join: null, talks: [] };
  const posts = T.posts.filter(p => canSee(cx, p)), seen = new Set(posts.map(p => p.id));
  const sessions = T.sessions.filter(s => near(cx, s)), there = new Set(sessions.map(s => s.id));
  Object.assign(out, {
    people: T.people.filter(p => p.state === 'in').map(({ id, name, school, cluster, role, nlc, help, about, show_email, email, admin: a, runs: r }) => ({ id, name, school, cluster, role, nlc, help, about, ...(a ? { admin: true } : {}), ...(admin ? { runs: r ?? [] } : {}), ...(show_email || can(cx, group(cx, role)?.id) ? { email } : {}) })),
    posts: posts.map(p => { const t = T.thanks.filter(x => x.post === p.id); return { ...p, thanks: t.length, thanked: t.some(x => x.person === P?.id), mine: p.person === P?.id }; }),
    replies: T.replies.filter(r => seen.has(r.post)).map(r => ({ ...r, mine: r.person === P?.id })),
    sessions: sessions.map(s => { const g = T.going.filter(x => x.session === s.id); const room = cx.get('rooms', s.id); return { ...s, room: room && (!room.practice || can(cx, s.module)) ? room.state : '', going: g.find(x => x.person === P?.id)?.going ?? null, ...(can(cx, s.module) ? { coming: g.filter(x => x.going === 'yes').map(x => x.person), away: g.filter(x => x.going === 'no').map(x => x.person) } : {}) }; }),
    questions: T.questions.filter(q => there.has(q.session)).map(q => { const v = T.votes.filter(x => x.question === q.id); return { id: q.id, session: q.session, text: q.text, at: q.at, votes: v.length, voted: v.some(x => x.person === P?.id), mine: q.person === P?.id, person: q.named ? q.person : null }; }),
    surveys: T.surveys.filter(s => can(cx, s.module) || (meant(cx, s) && s.open <= now && now < s.close)).map(s => { const r = T.responses.filter(x => x.survey === s.id), m = r.find(x => x.person === P?.id); return { ...s, for_me: meant(cx, s) && s.open <= now && now < s.close, answered: !!m, answers: m?.answers ?? null, ...(can(cx, s.module) ? { count: r.length, of: T.people.filter(p => p.state === 'in' && isFor(cx, s.module, p.role) && (s.scope === 'zone' || p.cluster === s.scope)).length } : {}) }; }),
    notices: T.notices.filter(n => (meant(cx, n) && n.until > now) || can(cx, n.module)),
    circles: T.circles.map(({ person, book }) => ({ person, book })),
  });
  /* Conversations. What is on a person's mind goes to the one they are paired with, and to nobody else. Admin gets numbers */
  const round = current(cx), joins = id => T.joins.filter(j => j.round === id);
  Object.assign(out, {
    round: round && { id: round.id, title: round.title, pair_on: round.pair_on, end: round.end, paired: !!round.paired, in: joins(round.id).length },
    join: (round && P && T.joins.find(j => j.id === `${round.id}/${P.id}`)) ?? null,
    talks: P ? T.talks.filter(t => t.people.includes(P.id) && t.state !== 'gone').map(({ said, ...t }) => ({ ...t, said: said[P.id] ?? null, others: t.people.filter(x => x !== P.id).map(x => ({ ...said[x], id: x, email: T.people.find(p => p.id === x)?.email ?? '' })), lines: T.lines.filter(l => l.talk === t.id).sort((a, b) => a.at - b.at) })) : [],
    ...(team ? { rounds: T.rounds.filter(r => can(cx, r.module)).sort((a, b) => b.at - a.at).map(r => { const t = T.talks.filter(x => x.round === r.id && x.state !== 'gone'); return { ...r, in: joins(r.id).length, waiting: joins(r.id).filter(j => j.state === 'waiting').length, talks: t.length, set: t.filter(x => x.time).length, done: t.filter(x => x.state === 'done').length }; }) } : {}),
  });
  if (team) Object.assign(out, { waiting: T.people.filter(p => p.state === 'waiting' && can(cx, p.role)), invites: T.invites.filter(i => can(cx, i.role)) });
  return out;
}

const own = (cx, t, x) => { const r = cx.get(t, x); if (r && r.person !== cx.P.id) no('This belongs to someone else.', 403); return r; };
/* ---------- Conversations ---------- */
const current = (cx, module = group(cx)?.id) => (module && cx.T.rounds.filter(r => r.module === module && r.end > cx.now).sort((a, b) => b.at - a.at)[0]) || null; // each group of leaders has rounds of its own
/** One person steps out of a conversation. A three goes on as two. Anyone left alone goes back to wait for somebody else. */
function stepOut(cx, talk, person) {
  const left = talk.people.filter(x => x !== person); if (left.length > 1) return void cx.put('talks', { ...talk, people: left, first: talk.first === person ? left[0] : talk.first, time: talk.time?.by === person ? null : talk.time && { ...talk.time, yes: talk.time.yes.filter(x => x !== person) } });
  cx.put('talks', { ...talk, state: 'gone' }); cx.drop('lines', l => l.talk === talk.id); for (const x of left) { const j = cx.get('joins', `${talk.round}/${x}`); if (j) cx.put('joins', { ...j, state: 'waiting', again: cx.now }); }
}
/* ---------- A room: a session, live. Its row has the id of the session ----------
   Which slide we are on, and what people chose. Who chose what never leaves the desk, not even for the one who leads. How many chose each is shown once the one
   who leads shows it, to everyone at the same moment. When the room closes, the choices themselves are deleted and only the numbers stay. */
const at = r => `${r.deck}/${r.slide}`;
const count = (cx, r, key, n) => { const c = Array(n).fill(0); for (const p of cx.T.picks) if (p.session === r.id && p.key === key && p.pick < n) c[p.pick]++; return c; };
const moved = (cx, r, to, n) => cx.put('rooms', { ...r, ...to, moves: Math.max(r.moves + 1, num(n, 0, 1e9, 0)) });
function shut(cx, r) {
  if (r.practice) cx.drop('rooms', x => x.id === r.id); // nothing stays of a practice
  else { const counts = { ...r.counts }; for (const p of cx.T.picks) if (p.session === r.id && !counts[p.key]) counts[p.key] = count(cx, r, p.key, p.of); moved(cx, r, { state: 'closed', timer: null, counts, closed: cx.now }); }
  cx.drop('picks', p => p.session === r.id);
}
/** A room that someone forgot to close closes by itself three hours after the session, so that no choice stays longer than it has to. */
function sweep(cx) {
  for (const r of cx.T.rooms.filter(x => x.state === 'open')) { const s = cx.get('sessions', r.id); if (!s || Math.max(s.end, r.opened) + 3 * HOUR < cx.now) shut(cx, r); }
  const open = new Set(cx.T.rooms.filter(r => r.state === 'open').map(r => r.id)); if (cx.T.picks.some(p => !open.has(p.session))) cx.drop('picks', p => !open.has(p.session));
}
const visit = (cx, id) => { const s = cx.get('sessions', str(id, 40)); if (!s || !near(cx, s)) no('That session is no longer here.'); return s; };
const leads = (cx, id) => { const s = visit(cx, id); if (!can(cx, s.module)) no('Only the admin team for these leaders can do this.', 403); return s; };
const inside = (cx, s) => { const r = cx.get('rooms', s.id); return r?.state === 'open' && (!r.practice || can(cx, s.module)) ? r : no('The room is not open.'); };
function roomView(cx, id) {
  const s = visit(cx, id), r = cx.get('rooms', s.id), mine = {}; if (!r || (r.practice && !can(cx, s.module))) return { session: s.id, state: '', now: cx.now };
  for (const p of cx.T.picks) if (p.session === r.id && p.person === cx.P?.id) mine[p.key] = p.pick;
  const { id: _, opened, closed, ...row } = r; return { session: s.id, ...row, mine, answered: cx.T.picks.filter(p => p.session === r.id && p.key === at(r)).length, now: cx.now };
}

/** Runs with every request, because nothing here runs by the clock. It frees anyone whose partner has left the app, and makes the pairs when the day has come. */
function settle(cx) {
  const { T, now } = cx, here = id => T.people.find(p => p.id === id && p.state === 'in'); sweep(cx);
  for (const t of T.talks.filter(x => x.state === 'on')) for (const x of t.people) if (!here(x)) { const live = T.talks.find(y => y.id === t.id); if (live.state === 'on') stepOut(cx, live, x); }
  const gone = j => { const p = here(j.person); return !p || (j.state === 'waiting' && p.role !== T.rounds.find(r => r.id === j.round)?.module); }; // someone who has moved to another role looks for a partner there
  for (const j of T.joins.filter(gone)) cx.drop('joins', x => x.id === j.id);
  for (const m of cx.modules) { const round = current(cx, m.id); if (round && round.pair_on <= now) pairUp(cx, round, here); }
}
function pairUp(cx, round, here) {
  const { T, now } = cx, pool = T.joins.filter(j => j.round === round.id && j.state === 'waiting');
  if (pool.length > 1) { const met = (a, b) => T.talks.some(t => t.people.includes(a) && t.people.includes(b)), all = pool.map(j => ({ ...j, ...(({ cluster, school, since }) => ({ cluster, school, since }))(here(j.person)), id: j.person }));
    for (const ids of match(all, { met, late: !!round.paired })) { const g = ids.map(i => all.find(p => p.id === i)), id = cx.id(); cx.put('talks', { id, round: round.id, people: ids, first: opens(g), said: Object.fromEntries(g.map(({ id: who, topic, need, gives, free }) => [who, { topic, need, gives, free }])), time: null, state: 'on', at: now }); for (const i of ids) { const j = cx.get('joins', `${round.id}/${i}`); cx.put('joins', { ...j, state: 'paired', talk: id }); } } }
  if (!round.paired) cx.put('rounds', { ...round, paired: now });
}
const myTalk = (cx, id) => { const t = cx.get('talks', id); if (!t || !cx.P || !t.people.includes(cx.P.id) || t.state === 'gone') no('That conversation is no longer here.'); return t; };

const ACTS = {
  /* Joining, and who I am */
  'join': { who: 'any', run(r, cx) {
    if (cx.P) no('You have signed up already.'); const school = str(r.school), cluster = cx.clusterOf(school), name = str(r.name, 80); if (!name) no('Please tell us your name.'); if (!cluster && school !== ACROSS) no('Please choose your school from the list.');
    const role = one(r.role, cx.modules.filter(m => m.kind === 'group').map(m => m.id), ''), was = cx.T.people.find(p => p.email.toLowerCase() === cx.me), asked = cx.T.invites.find(i => i.email.toLowerCase() === cx.me), invited = !!asked && asked.role === role; // someone invited as one kind of leader who signs up as another waits, so that the admin team can check
    cx.put('people', { ...(was ?? { id: cx.id() }), email: cx.me, name, school, cluster, role, nlc: community(cx, role, r.nlc), since: one(r.since, ['new', 'some', 'long'], ''), help: '', about: '', show_email: false, admin: cx.admin, runs: [], state: cx.trial || cx.admin || invited ? 'in' : 'waiting', joined: cx.now });
    if (asked) cx.drop('invites', i => i.email.toLowerCase() === cx.me);
  } },
  'me': { who: 'self', run(r, cx) {
    const p = { ...cx.P }; if ('name' in r) p.name = str(r.name, 80) || p.name; if ('nlc' in r) p.nlc = community(cx, p.role, r.nlc); if ('since' in r) p.since = one(r.since, ['new', 'some', 'long'], ''); if ('help' in r) p.help = str(r.help, LIMIT.line); if ('about' in r) p.about = str(r.about, LIMIT.line); if ('show_email' in r) p.show_email = !!r.show_email;
    if ('school' in r && r.school !== p.school) { const c = cx.clusterOf(str(r.school)); if (!c && r.school !== ACROSS) no('Please choose your school from the list.'); p.school = str(r.school); p.cluster = c; } cx.put('people', p); // what the person wrote before stays with the cluster it was written for
  } },
  'prefs': { who: 'self', run(r, cx) { const was = cx.get('prefs', cx.P.id) ?? { id: cx.P.id, strands: [], plate: 'any', mins: 10, place: 'desk', ways: [], path: '' }, p = { ...was }; if ('strands' in r) p.strands = list(r.strands, 6); if ('plate' in r) p.plate = str(r.plate, 30); if ('mins' in r) p.mins = num(r.mins, 1, 120, 10); if ('place' in r) p.place = str(r.place, 20); if ('ways' in r) p.ways = list(r.ways, 7); if ('path' in r) p.path = str(r.path, 60); if ('pass' in r) p.pass = str(r.pass, 40); cx.put('prefs', p); } },

  /* My own learning. Nobody else ever reads these, admin included */
  'progress': { who: 'self', run(r, cx) {
    const item = thing(r.item); if (!item) no('The app did not say which item this is.'); const key = `${cx.P.id}/${item}`, was = cx.get('progress', key) ?? { id: key, person: cx.P.id, item, forms: [], state: 'started', first: cx.now }, p = { ...was, at: cx.now };
    if (r.form) p.forms = [...new Set([...p.forms, str(r.form, 20)])].slice(0, 8); if (r.state === 'done' && p.state !== 'done') { p.state = 'done'; p.done = cx.now; if (item.startsWith('idea:')) { p.due = cx.now + 3 * DAY; p.gap = 3; } } if (r.state === 'started' && p.state !== 'done') p.state = 'started';
    if ('feel' in r) p.feel = one(r.feel, ['useful', 'later', 'known'], ''); if (r.picks) p.picks = list(r.picks, 40, x => str(x, 12)); if ('step' in r) p.step = num(r.step, 0, 20, 0); cx.put('progress', p);
  } },
  'recall': { who: 'self', run(r, cx) { const p = own(cx, 'progress', `${cx.P.id}/${thing(r.item)}`); if (!p) no('There is nothing to recall here yet.'); const g = p.gap ?? 3, gap = { had: Math.min(g * 3, 120), nearly: g, gone: 3 }[r.how]; if (!gap) no('The app did not say how it went.'); cx.put('progress', { ...p, gap, due: cx.now + gap * DAY }); } },
  'note': { who: 'self', run(r, cx) { const text = str(r.text, LIMIT.text); if (!text) no('There is nothing to keep yet.'); const was = r.id ? own(cx, 'notes', r.id) : null; cx.put('notes', { ...(was ?? { id: cx.id(), person: cx.P.id, at: cx.now }), text, about: thing(r.about) || was?.about || '', ...(was ? { edited: cx.now } : {}) }); } },
  'note.seen': { who: 'self', run(r, cx) { const n = own(cx, 'notes', r.id); if (n) cx.put('notes', { ...n, seen: cx.now }); } },
  'note.drop': { who: 'self', run(r, cx) { if (own(cx, 'notes', r.id)) cx.drop('notes', n => n.id === r.id); } },
  'trial': { who: 'self', run(r, cx) {
    const was = r.id ? own(cx, 'trials', r.id) : null, t = { ...(was ?? { id: cx.id(), person: cx.P.id, at: cx.now, state: 'on', result: '' }) }; for (const k of ['when', 'then', 'look_for']) if (k in r) t[k] = str(r[k], LIMIT.line); if (!t.then) no('Please say what you will try.');
    if ('days' in r) t.due = cx.now + num(r.days, 1, 120, 14) * DAY; t.due ??= cx.now + 14 * DAY; if (r.about) t.about = thing(r.about); if (r.state) t.state = one(r.state, ['on', 'done', 'gone'], t.state); if ('result' in r) t.result = str(r.result, LIMIT.text); cx.put('trials', t);
  } },
  'trial.drop': { who: 'self', run(r, cx) { if (own(cx, 'trials', r.id)) cx.drop('trials', t => t.id === r.id); } },
  'work': { who: 'self', run(r, cx) { const was = r.id ? own(cx, 'works', r.id) : null, tool = str(r.tool, 30); if (!tool && !was) no('The app did not say which tool this is from.'); const w = cx.put('works', { ...(was ?? { id: cx.id(), person: cx.P.id, tool }), title: str(r.title) || 'Untitled', data: clean(r.data), at: cx.now }); return { saved: w.id }; } },
  'work.drop': { who: 'self', run(r, cx) { if (own(cx, 'works', r.id)) cx.drop('works', t => t.id === r.id); } },
  'shelf': { who: 'self', run(r, cx) { const book = str(r.book, 60), key = `${cx.P.id}/${book}`; if (!r.state) return void cx.drop('shelf', s => s.id === key); cx.put('shelf', { id: key, person: cx.P.id, book, state: one(r.state, ['want', 'reading', 'read'], 'want'), at: cx.now }); } },
  'circle': { who: 'in', run(r, cx) { const book = str(r.book, 60), key = `${cx.P.id}/${book}`; if (cx.get('circles', key)) cx.drop('circles', s => s.id === key); else cx.put('circles', { id: key, person: cx.P.id, book, at: cx.now }); } },

  /* Together */
  'post': { who: 'in', run(r, cx) {
    const was = r.id ? cx.get('posts', r.id) : null; if (r.id && !was) no('That post is no longer here.'); if (was && was.person !== cx.P?.id) no('Only the person who wrote this can change it.', 403); if (!cx.P) no('Please sign up first.', 403);
    const title = str(r.title), text = str(r.text, LIMIT.text); if (!title && !text) no('Please write a few words first.'); const scope = (was?.cluster ?? cx.P.cluster) ? one(r.scope, ['cluster', 'zone'], was?.scope ?? 'cluster') : 'zone', kind = one(r.kind, KINDS, was?.kind ?? 'reflection'), module = one(r.module, ['', ...(was ? [was.module] : []), ...(group(cx) ? [group(cx).id] : [])], was?.module ?? group(cx)?.id ?? ''); // with one's own kind of leader, unless one says otherwise
    let file = was?.file ?? null; if (r.file === null) { if (file) cx.drop('pieces', p => p.file === file.id); file = null; } if (r.file?.id) { const got = cx.T.pieces.filter(p => p.file === str(r.file.id, 40) && p.person === cx.P.id); if (!got.length || got.length !== +r.file.of) no('The file did not arrive in full. Please attach it again.'); const ext = str(r.file.name).split('.').pop().toLowerCase(); if (!FILES[ext]) no('That kind of file cannot be shared here. Please use PDF, Word, PowerPoint, Excel, a picture or plain text.'); if (file && file.id !== r.file.id) cx.drop('pieces', p => p.file === file.id); file = { id: str(r.file.id, 40), name: str(r.file.name), type: FILES[ext], size: got.reduce((t, p) => t + p.size, 0), of: got.length }; }
    const p = cx.put('posts', { ...(was ?? { id: cx.id(), person: cx.P.id, at: cx.now, state: kind === 'problem' || kind === 'ask' ? 'open' : '', holder: '' }), module, scope, cluster: was?.cluster ?? cx.P.cluster, kind, title, text, link: link(r.link ?? was?.link), file, strand: str(r.strand, 30), about: thing(r.about) || was?.about || '', session: str(r.session, 40) || was?.session || '', ...(was ? { edited: cx.now } : {}) }); return { saved: p.id };
  } },
  'post.drop': { who: 'in', run(r, cx) { const p = cx.get('posts', r.id); if (!p) return; if (p.person !== cx.P?.id && !can(cx, p.module)) no('Only the person who wrote this, or the admin team, can take it down.', 403); cx.drop('posts', x => x.id === r.id); cx.drop('replies', x => x.post === r.id); cx.drop('thanks', x => x.post === r.id); if (p.file) cx.drop('pieces', x => x.file === p.file.id); } },
  'post.state': { who: 'in', run(r, cx) { const p = cx.get('posts', r.id); if (!canSee(cx, p)) no('That post is no longer here.'); const state = one(r.state, ['open', 'held', 'closed'], p.state); if (state !== 'held' && ![p.person, p.holder].includes(cx.P?.id) && !can(cx, p.module)) no('Only the person who raised this, or the one holding it, can change where it stands.', 403); if (state === 'held' && p.state === 'held' && p.holder !== cx.P?.id && !can(cx, p.module)) no('Someone is holding this already. Offer a hand in the replies.'); cx.put('posts', { ...p, state, holder: state === 'held' ? cx.P.id : state === 'open' ? '' : p.holder }); } },
  'reply': { who: 'in', run(r, cx) { if (!cx.P) no('Please sign up first.', 403); const p = cx.get('posts', r.post); if (!canSee(cx, p)) no('That post is no longer here.'); const text = str(r.text, LIMIT.text); if (!text) no('Please write a few words first.'); cx.put('replies', { id: cx.id(), post: p.id, person: cx.P.id, text, at: cx.now }); } },
  'reply.drop': { who: 'in', run(r, cx) { const x = cx.get('replies', r.id); if (!x) return; if (x.person !== cx.P?.id && !can(cx, cx.get('posts', x.post)?.module)) no('Only the person who wrote this, or the admin team, can take it down.', 403); cx.drop('replies', y => y.id === r.id); } },
  'thanks': { who: 'in', run(r, cx) { const p = cx.get('posts', r.post); if (!canSee(cx, p) || !cx.P) no('That post is no longer here.'); if (p.person === cx.P.id) return; const key = `${p.id}/${cx.P.id}`; if (cx.get('thanks', key)) cx.drop('thanks', t => t.id === key); else cx.put('thanks', { id: key, post: p.id, person: cx.P.id }); } },
  /* A file travels in pieces, because what stands in front of a server may refuse a large request */
  'piece': { who: 'in', run(r, cx) { if (!cx.P) no('Please sign up first.', 403); const file = str(r.file, 40), n = num(r.n, 0, 99, 0), data = typeof r.data === 'string' && /^[A-Za-z0-9+/=]*$/.test(r.data) ? r.data : no('The file could not be read.'); if (!/^[a-z0-9-]{8,40}$/.test(file)) no('The file could not be read.'); if (data.length > LIMIT.piece) no('That piece is too large.', 413); cx.drop('pieces', p => p.at < cx.now - DAY && !cx.T.posts.some(x => x.file?.id === p.file)); const mine = cx.T.pieces.filter(p => p.file === file); if (mine.some(p => p.person !== cx.P.id)) no('The file could not be read.'); if (mine.reduce((t, p) => t + (p.n === n ? 0 : p.size), 0) + data.length * 3 / 4 > LIMIT.file) no('That file is too large. Please keep it under 3 MB, or share a link to it.', 413); cx.put('pieces', { id: `${file}/${n}`, file, n, person: cx.P.id, size: Math.floor(data.length * 3 / 4), data, at: cx.now }); } },
  'file': { who: 'in', run(r, cx) { const p = cx.T.posts.find(x => x.file?.id === r.file); if (!canSee(cx, p)) no('That file is no longer here.'); const x = cx.T.pieces.find(y => y.file === r.file && y.n === num(r.n, 0, 99, 0)); if (!x?.data) no('That file is no longer here.'); return { data: x.data, of: p.file.of }; } },

  /* Sessions */
  'going': { who: 'in', run(r, cx) { const s = cx.get('sessions', r.session); if (!s || !cx.P || !near(cx, s)) no('That session is no longer here.'); cx.put('going', { id: `${s.id}/${cx.P.id}`, session: s.id, person: cx.P.id, going: one(r.going, ['yes', 'no'], 'yes') }); } },
  'question': { who: 'in', run(r, cx) { const s = cx.get('sessions', r.session); if (!s || !cx.P || !near(cx, s)) no('That session is no longer here.'); const text = str(r.text, LIMIT.line); if (!text) no('Please write your question first.'); cx.put('questions', { id: cx.id(), session: s.id, person: cx.P.id, named: !!r.named, text, at: cx.now }); } },
  'question.drop': { who: 'in', run(r, cx) { const q = cx.get('questions', r.id); if (!q) return; if (q.person !== cx.P?.id && !can(cx, cx.get('sessions', q.session)?.module)) no('Only the person who asked this, or the admin team, can take it down.', 403); cx.drop('questions', x => x.id === r.id); cx.drop('votes', v => v.question === r.id); } },
  'vote': { who: 'in', run(r, cx) { const q = cx.get('questions', r.question), s = q && cx.get('sessions', q.session); if (!s || !cx.P || !near(cx, s)) no('That question is no longer here.'); const key = `${q.id}/${cx.P.id}`; if (cx.get('votes', key)) cx.drop('votes', v => v.id === key); else cx.put('votes', { id: key, question: q.id, person: cx.P.id }); } },

  /* A room. room: true means that the answer is the room alone. apart: true means that it changes the person's own row and nothing else */
  'room.look': { who: 'in', room: true, run() {} },
  'room.pick': { who: 'in', room: true, apart: true, run(r, cx) { const s = visit(cx, r.session), m = inside(cx, s), key = at(m); if (!cx.P) no('Please sign up first.', 403); if (r.key !== key || m.counts[key]) no('The room has moved on.'); const pick = num(r.pick, 0, 9, -1); if (!Number.isInteger(r.pick) || pick >= m.options || pick < 0) no('That is not one of the choices.'); cx.put('picks', { id: `${s.id}/${key}/${cx.P.id}`, session: s.id, key, person: cx.P.id, pick, of: m.options }); } },
  'room.open': { who: 'team', room: true, run(r, cx) {
    const s = leads(cx, r.session), was = cx.get('rooms', s.id), practice = !!r.practice; if (was?.state === 'open' && (was.practice || !practice)) { if (was.practice && !practice) shut(cx, was); else return; } else if (was?.state === 'open') no('The room is open already. Close it before you practise.'); if (practice && was) no('The room has been used already, so a practice would mix with what people said.');
    const old = cx.get('rooms', s.id); cx.put('rooms', { id: s.id, deck: s.decks?.[0] ?? '', slide: -1, options: 0, timer: null, counts: {}, own: [], moves: 0, opened: cx.now, ...old, state: 'open', practice });
  } },
  'room.move': { who: 'team', room: true, run(r, cx) { const m = inside(cx, leads(cx, r.session)), deck = r.deck === 'own' ? 'own' : slides(r.deck), slide = num(r.slide, -1, 200, -1); if (deck === 'own' && !m.own[slide]) no('That question is no longer here.'); moved(cx, m, { deck, slide, options: deck === 'own' ? m.own[slide].options.length : num(r.options, 0, 10, 0), timer: null, ...(deck !== 'own' ? { back: null } : {}) }, r.moves); } },
  /** A question of one's own, asked there and then. */
  'room.ask': { who: 'team', room: true, run(r, cx) { const m = inside(cx, leads(cx, r.session)), ask = str(r.ask, LIMIT.line), options = list(r.options, 6); if (!ask) no('Please write your question first.'); if (options.length < 2) no('A question needs at least two choices.'); if (m.own.length > 30) no('That is a great many questions for one room.'); moved(cx, m, { own: [...m.own, { ask, options }], back: m.deck === 'own' ? m.back : { deck: m.deck, slide: m.slide, options: m.options }, deck: 'own', slide: m.own.length, options: options.length, timer: null }); } },
  'room.show': { who: 'team', room: true, run(r, cx) { const m = inside(cx, leads(cx, r.session)), key = at(m), counts = { ...m.counts }; if (!m.options || r.key !== key) no('The room has moved on.'); if (r.on === false) delete counts[key]; else counts[key] = count(cx, m, key, m.options); moved(cx, m, { counts }, r.moves); } },
  'room.time': { who: 'team', room: true, run(r, cx) { const m = inside(cx, leads(cx, r.session)), mins = num(r.mins, 0, 120, 0), on = m.timer && m.timer.ends > cx.now; moved(cx, m, { timer: !mins ? null : { ends: (r.more && on ? m.timer.ends : cx.now) + mins * 60000 } }, r.moves); } },
  'room.close': { who: 'team', room: true, run(r, cx) { const m = cx.get('rooms', leads(cx, r.session).id); if (m?.state === 'open') shut(cx, m); } },
  /** In the trial, the made up people answer, so that one person can see what a full room looks like. */
  'room.fill': { who: 'team', room: true, run(r, cx) { if (!cx.trial) no('This is only for the trial.', 403); const s = leads(cx, r.session), m = inside(cx, s), key = at(m); if (!m.options || m.counts[key]) return; cx.T.people.filter(p => p.state === 'in' && p.id !== cx.P.id && isFor(cx, s.module, p.role) && (s.scope === 'zone' || s.scope === p.cluster)).forEach((p, i) => { const x = Math.abs(Math.sin((i + 1) * 12.9898 + (m.slide + 2) * 78.233) * 43758.5453) % 1; cx.put('picks', { id: `${s.id}/${key}/${p.id}`, session: s.id, key, person: p.id, pick: Math.floor(x ** (m.slide > 8 ? 0.5 : 1.5) * m.options), of: m.options }); }); } }, // spread out, and a little surer near the end

  /* Conversations: half an hour with someone from another cluster */
  'talk.join': { who: 'in', run(r, cx) {
    const round = current(cx), word = v => (/^[a-z]{2,20}$/.test(v ?? '') ? v : ''); if (!cx.P) no('Please sign up first.', 403); if (!round) no('No round is open just now.'); const key = `${round.id}/${cx.P.id}`, was = cx.get('joins', key); if (was?.state === 'paired' && cx.get('talks', was.talk)?.state === 'on') no('You have a partner already.');
    const topic = word(r.topic), free = list(r.free, 10, v => (/^[1-5][ap]$/.test(v) ? v : '')); if (!topic) no('Please choose what is on your mind.'); if (!free.length) no('Please choose at least one half day.');
    cx.put('joins', { id: key, round: round.id, person: cx.P.id, topic, need: str(r.need, LIMIT.line), gives: list(r.gives, 12, word), free, state: 'waiting', talk: '', at: cx.now });
  } },
  'talk.out': { who: 'in', run(r, cx) { if (r.talk) { const t = myTalk(cx, r.talk); if (t.state !== 'on') no('You have talked already.'); stepOut(cx, t, cx.P.id); cx.drop('joins', j => j.id === `${t.round}/${cx.P.id}`); } else cx.drop('joins', j => j.person === cx.P?.id && j.state === 'waiting'); } },
  'talk.time': { who: 'in', run(r, cx) { const t = myTalk(cx, r.talk); if (t.state !== 'on') no('You have talked already.'); if (r.start === null) return void cx.put('talks', { ...t, time: null }); const start = num(r.start, 0, 4102444800000, 0); if (start < cx.now) no('That time has passed. Please choose another.'); if (start > cx.now + 120 * DAY) no('That is a long way off. Please choose something sooner.'); cx.put('talks', { ...t, time: { start, how: one(r.how, ['call', 'video', 'meet'], 'call'), place: str(r.place), by: cx.P.id, yes: [cx.P.id] } }); } },
  'talk.yes': { who: 'in', run(r, cx) { const t = myTalk(cx, r.talk); if (!t.time || t.time.start !== r.start) no('The time has changed. Please look again.'); cx.put('talks', { ...t, time: { ...t.time, yes: [...new Set([...t.time.yes, cx.P.id])] } }); } },
  'talk.line': { who: 'in', run(r, cx) { const t = myTalk(cx, r.talk), text = str(r.text, LIMIT.line); if (!text) no('Please write a few words first.'); cx.put('lines', { id: cx.id(), talk: t.id, person: cx.P.id, text, at: cx.now }); } },
  'talk.done': { who: 'in', run(r, cx) { const t = myTalk(cx, r.talk); if (t.state === 'on') cx.put('talks', { ...t, state: 'done', done: cx.now }); } },
  'round': { who: 'team', run(r, cx) {
    const was = r.id ? cx.get('rounds', r.id) : null; if (r.id && !was) no('That round is no longer here.'); const module = was ? mod(cx, undefined, was.module) : mod(cx, r.module), open = current(cx, module); if (!cx.modules.some(m => m.id === module && m.kind === 'group')) no('Please say which leaders this round is for.'); if (!was && open) no('A round is open already. Change its dates, or end it first.'); const title = str(r.title) || was?.title || 'Conversations', pair_on = was?.paired ? was.pair_on : num(r.pair_on, 0, 4102444800000, 0), end = num(r.end, 0, 4102444800000, 0);
    if (!pair_on || !end) no('Please choose both dates.'); if (end <= Math.max(pair_on, cx.now)) no('A round has to end after the day on which the pairs are made.'); cx.put('rounds', { ...(was ?? { id: cx.id(), at: cx.now, paired: 0 }), module, title, pair_on, end });
  } },
  'round.pair': { who: 'team', run(r, cx) { const x = cx.get('rounds', r.id); if (x) mod(cx, undefined, x.module); if (!x || x.paired) no('These pairs have been made already.'); if (cx.T.joins.filter(j => j.round === x.id).length < 2) no('There have to be at least two people first.'); cx.put('rounds', { ...x, pair_on: cx.now }); } },
  'round.end': { who: 'team', run(r, cx) { const x = cx.get('rounds', r.id); if (!x) no('That round is no longer here.'); mod(cx, undefined, x.module); cx.put('rounds', { ...x, end: cx.now }); cx.drop('joins', j => j.round === x.id && j.state === 'waiting'); } },

  /* Surveys */
  'answer': { who: 'in', run(r, cx) {
    const s = cx.get('surveys', r.survey); if (!s || !meant(cx, s) || s.open > cx.now || s.close <= cx.now) no('This survey is not open.'); const answers = {};
    for (const q of s.questions) { const v = r.answers?.[q.id]; if (v == null || v === '') continue; if (q.kind === 'scale') { if (Number.isInteger(v) && v >= 1 && v <= 5) answers[q.id] = v; } else if (q.kind === 'one') { if (Number.isInteger(v) && q.options[v] != null) answers[q.id] = v; } else if (q.kind === 'many') { const a = [...new Set([v].flat())].filter(i => Number.isInteger(i) && q.options[i] != null); if (a.length) answers[q.id] = a.sort((x, y) => x - y); } else answers[q.id] = str(v, 3000); }
    if (!Object.keys(answers).length) no('Please answer at least one question.'); cx.put('responses', { id: `${s.id}/${cx.P.id}`, survey: s.id, person: cx.P.id, cluster: cx.P.cluster, answers, at: cx.now });
  } },

  /* Admin */
  'results': { who: 'team', run(r, cx) { const s = cx.get('surveys', r.survey); if (!s) no('That survey is no longer here.'); mod(cx, undefined, s.module); return { results: results(s, cx.T.responses, cx.T.people, cx.now) }; } },
  'person': { who: 'team', run(r, cx) {
    const p = cx.get('people', r.id); if (!p) no('That person is no longer here.'); if (!can(cx, p.role) || (p.admin && !cx.admin)) no('Only the admin team for these leaders can do this.', 403); const n = { ...p }, all = cx.modules.map(m => m.id);
    if (['role', 'admin', 'runs'].some(k => k in r) && !cx.admin) no('Only an admin of the whole app can change this.', 403); if ('role' in r) { n.role = one(r.role, cx.modules.filter(m => m.kind === 'group').map(m => m.id), ''); n.nlc = community(cx, n.role, n.nlc); } if ('runs' in r) n.runs = list(r.runs, 12).filter(x => all.includes(x)); if (r.state) n.state = one(r.state, ['waiting', 'in', 'left'], p.state); if ('admin' in r) n.admin = !!r.admin; if ('nlc' in r) n.nlc = community(cx, n.role, r.nlc); if ('cluster' in r) n.cluster = cx.clusters[r.cluster] ? r.cluster : p.cluster;
    if (p.admin && p.state === 'in' && (!n.admin || n.state !== 'in') && cx.T.people.filter(x => x.admin && x.state === 'in').length < 2) no('There has to be at least one admin. Please make someone else an admin first.'); cx.put('people', n);
  } },
  'invite': { who: 'team', run(r, cx) { const role = mod(cx, r.role); if (role && !group(cx, role)) no('Please say which leaders you are inviting.'); const a = list(r.emails, 200, x => str(x, 200).toLowerCase()).filter(x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)); if (!a.length) no('Please type at least one email address.'); for (const email of a) { const p = cx.T.people.find(x => x.email.toLowerCase() === email && x.state !== 'left'); if (p) { if (p.state === 'waiting' && p.role === role) cx.put('people', { ...p, state: 'in' }); } else { const had = cx.T.invites.find(i => i.email === email); if (!had) cx.put('invites', { id: cx.id(), email, role, at: cx.now }); else if (can(cx, had.role)) cx.put('invites', { ...had, role }); } } } },
  'invite.drop': { who: 'team', run(r, cx) { const i = cx.get('invites', r.id); if (!i) return; mod(cx, undefined, i.role); cx.drop('invites', i => i.id === r.id); } },
  'session': { who: 'team', run(r, cx) {
    const was = r.id ? cx.get('sessions', r.id) : null, module = mod(cx, r.module, was?.module), title = str(r.title), start = num(r.start, 0, 4102444800000, 0), end = num(r.end, 0, 4102444800000, 0); if (!title) no('Please give the session a title.'); if (!start || !end || end <= start) no('Please check the date and the times. The end has to come after the start.');
    const scope = r.scope === 'zone' || cx.clusters[r.scope] ? r.scope : 'zone';
    const s = cx.put('sessions', { ...(was ?? { id: cx.id() }), module, scope, title, start, end, place: str(r.place), why: str(r.why, LIMIT.text), ask: str(r.ask, LIMIT.line), agenda: list(r.agenda, 30, a => a && { mins: num(a.mins, 0, 600, 10), title: str(a.title), note: str(a.note, LIMIT.line) }).filter(a => a.title), before: list(r.before, 12, a => a && { text: str(a.text, LIMIT.line), mins: num(a.mins, 0, 240, 5), link: a.link && thing(a.link) ? a.link : link(a.link) }).filter(a => a.text), decks: list(r.decks, 12, slides), plan: slides(r.plan), ideas: list(r.ideas, 6), materials: list(r.materials, 20, a => a && { title: str(a.title), link: link(a.link) }).filter(a => a.link), survey: str(r.survey, 40) }); return { saved: s.id };
  } },
  'session.drop': { who: 'team', run(r, cx) { const s = cx.get('sessions', r.id); if (!s) return; mod(cx, undefined, s.module); cx.drop('sessions', s => s.id === r.id); const q = new Set(cx.T.questions.filter(x => x.session === r.id).map(x => x.id)); cx.drop('questions', x => q.has(x.id)); cx.drop('votes', v => q.has(v.question)); cx.drop('going', g => g.session === r.id); cx.drop('rooms', x => x.id === r.id); cx.drop('picks', p => p.session === r.id); } },
  'survey': { who: 'team', run(r, cx) {
    const was = r.id ? cx.get('surveys', r.id) : null, module = mod(cx, r.module, was?.module), title = str(r.title); if (!title) no('Please give the survey a title.'); const answered = was && cx.T.responses.some(x => x.survey === was.id);
    const questions = list(r.questions, 30, (q, i) => q && { id: str(q.id, 20) || `q${i + 1}`, kind: one(q.kind, ['scale', 'one', 'many', 'text'], 'text'), ask: str(q.ask, LIMIT.line), ...(['one', 'many'].includes(q.kind) ? { options: list(q.options, 15) } : {}) }).filter(q => q.ask); if (!questions.length) no('Please add at least one question.'); if (questions.some(q => q.options && q.options.length < 2)) no('A question with choices needs at least two of them.'); if (new Set(questions.map(q => q.id)).size !== questions.length) no('Two questions have the same id.');
    if (answered && (JSON.stringify(questions) !== JSON.stringify(was.questions) || !!r.named !== !!was.named)) no('People have answered this already, so the questions and the promise about names cannot change. Please make a new survey.'); if (answered && module !== was.module) no('People have answered this already, and they were told who would see it. Please make a new survey for other leaders.');
    const open = num(r.open, 0, 4102444800000, cx.now), close = num(r.close, 0, 4102444800000, 0); if (close <= open) no('Please check the dates. The survey has to close after it opens.'); if (answered && !was.named && was.close <= cx.now && close > was.close) no('This survey has closed, and its results can be seen, so it cannot open again. Please make a new one.'); const s = cx.put('surveys', { ...(was ?? { id: cx.id() }), module, title, line: str(r.line, LIMIT.line), scope: r.scope === 'zone' || cx.clusters[r.scope] ? r.scope : 'zone', open, close, named: !!r.named, questions }); return { saved: s.id };
  } },
  'survey.drop': { who: 'team', run(r, cx) { const s = cx.get('surveys', r.id); if (!s) return; mod(cx, undefined, s.module); cx.drop('surveys', s => s.id === r.id); cx.drop('responses', x => x.survey === r.id); } },
  'notice': { who: 'team', run(r, cx) { const module = mod(cx, r.module, r.id ? cx.get('notices', r.id)?.module : undefined), text = str(r.text, LIMIT.line); if (!text) no('Please write the notice first.'); const was = r.id ? cx.get('notices', r.id) : null; cx.put('notices', { ...(was ?? { id: cx.id(), at: cx.now }), module, scope: r.scope === 'zone' || cx.clusters[r.scope] ? r.scope : 'zone', text, link: link(r.link), until: num(r.until, 0, 4102444800000, cx.now + 7 * DAY) }); } },
  'notice.drop': { who: 'team', run(r, cx) { const n = cx.get('notices', r.id); if (!n) return; mod(cx, undefined, n.module); cx.drop('notices', x => x.id === r.id); } },
  /* What a module is for, its arcs and its learning communities. Its team can write these, so a new group of leaders needs no change to the app */
  'module': { who: 'team', run(r, cx) {
    const m = cx.modules.find(x => x.id === str(r.id, 30)); if (!m) no('That module is not here.'); mod(cx, m.id); const was = whole(cx, m), day = v => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? v : ''), n = { ...(cx.get('modules', m.id) ?? { id: m.id }), at: cx.now }; if ('line' in r) n.line = str(r.line, LIMIT.line);
    if ('arcs' in r) { n.arcs = list(r.arcs, 8, a => a && { name: str(a.name, 60), from: day(a.from), to: day(a.to), years: str(a.years, 40), line: str(a.line, LIMIT.line) }).filter(a => a.name); if (n.arcs.some(a => !a.from || !a.to || a.to < a.from)) no('Each arc needs the year that it begins and the year that it ends.'); }
    if ('communities' in r) { const had = was.communities ?? [], used = new Set(); n.communities = list(r.communities, 12, c => str(c, 80)).map((name, i, names) => { const old = had.find(c => c.name === name) ?? (names.length === had.length && !names.includes(had[i].name) ? had[i] : null), base = old?.id ?? (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'community'); let id = base, k = 2; while (used.has(id)) id = `${base}-${k++}`; used.add(id); return { ...(old?.name === name ? old : { name, short: name }), id }; }); } // a new name for the same community keeps its people
    if ('start' in r) n.start = list(r.start, 6, thing).filter(Boolean);
    if ('state' in r) n.state = one(r.state, ['open', 'soon'], was.state); if (m.kind === 'group' && (n.state ?? was.state) === 'open' && !(n.line ?? was.line)) no('Please say in one line whom the module is for.'); cx.put('modules', n);
  } },

  /* Everything that is mine, taken out for good */
  'leave': { who: 'self', run(r, cx) { if (cx.P.admin && cx.T.people.filter(x => x.admin && x.state === 'in').length < 2) no('There has to be at least one admin. Please make someone else an admin first.'); const x = cx.P.id; for (const t of ['progress', 'notes', 'trials', 'works', 'shelf', 'circles', 'going', 'votes', 'thanks', 'picks']) cx.drop(t, y => y.person === x); cx.drop('prefs', y => y.id === x); cx.drop('joins', y => y.person === x); cx.drop('lines', y => y.person === x); for (const t of cx.T.talks.filter(y => y.people.includes(x))) { if (t.state === 'on') stepOut(cx, t, x); const now = cx.get('talks', t.id); cx.put('talks', { ...now, said: { ...now.said, [x]: {} } }); } cx.put('people', { ...cx.P, state: 'left', admin: false, runs: [] }); } },
};
