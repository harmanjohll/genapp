// Copies the 2027 school dates from Beatty for Parents and gives each one its effect on assessments.
// Run after the dates change: node exadmin/tools/calendar.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = new URL('../../parents/content/2027.json', import.meta.url), out = new URL('../data/calendar-2027.json', import.meta.url);
const C = JSON.parse(readFileSync(src, 'utf8'));
// Effects: ph public holiday, holiday no school, hbl, swap timetable swap, closed no assessments, avoid allowed but ranked last,
// oral counts as an assessment, info nothing. The exam admin can change any of these in Settings.
const closed = ['Chinese New Year celebrations', 'Beatty Mass Run', 'Annual Awards Day', 'Beatty Sports Carnival', 'National Day celebrations', "Teachers' Day celebrations", 'Level Activities Week', 'Sec 3 OBS', 'NEXUS@BTY Conference', 'Graduation Day', 'Beatty Recognition Day'];
const avoid = ['Unity Camp and Parade', 'health screening', 'NRIC registration', 'Experience ITE visit', 'Parent Teacher Meeting', 'Parent Engagement Session', 'vaccination'];
const orals = { 'Sec 2 Mother Tongue oral examination': { s: 'MT' }, 'Sec 1 English oral examination, G3': { s: 'EL', lvl: ['G3'] }, 'Sec 1 English oral examination, G1, G2 and G3': { s: 'EL' } };
const effect = e => /public holiday/.test(e.t) ? 'ph' : e.c === 'holiday' || e.off ? 'holiday' : e.c === 'hbl' ? 'hbl' : /Timetable swap/.test(e.t) ? 'swap'
  : orals[e.t] ? 'oral' : e.c === 'exam' && !/results/.test(e.t) ? 'closed' : closed.some(t => e.t.includes(t)) ? 'closed' : avoid.some(t => e.t.includes(t)) ? 'avoid' : 'info';
const events = C.events.map(e => ({ id: e.d + ' ' + e.t, d: e.d, ...(e.e && { e: e.e }), t: e.t, ...(e.lv && { lv: e.lv }), ...(e.tm && { tm: e.tm, te: e.te }), ...(e.tbc && { tbc: true }), fx: effect(e), ...(orals[e.t] || {}) }));
const text = JSON.stringify({ year: 2027, source: 'parents/content/2027.json', updated: C.meta.updated, terms: C.terms.map(t => ({ id: t.id, start: t.start, end: t.end })), events }).replaceAll('},{', '},\n{') + '\n';
export const fresh = () => readFileSync(out, 'utf8') === text;
if (process.argv[1]?.endsWith('exadmin/tools/calendar.mjs')) { writeFileSync(out, text); const n = {}; events.forEach(e => n[e.fx] = (n[e.fx] || 0) + 1); console.log(events.length, 'dates', n); }
