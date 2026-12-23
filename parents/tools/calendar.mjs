// Writes the calendar files a parent's phone subscribes to: calendar/all.ics and one for each level.
// Run after any change to the dates: node parents/tools/calendar.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const pad = n => String(n).padStart(2, '0');
const day = s => s.replace(/-/g, '');
const next = s => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
const x = s => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\r?\n/g, '\\n');
const lv = all => { const l = [...new Set((all || []).map(n => n > 3 ? '4/5' : String(n)))]; return !l.length ? '' : 'Sec ' + (l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]); };
// A date with a plan spells it out, day by day, for the level the file is for.
const clock = s => { const [h, m] = s.split(':').map(Number); return `${h % 12 || 12}.${pad(m)}${h < 12 ? 'am' : 'pm'}`; };
const plan = (ev, n) => (ev.plan || []).map(p => { const r = p.rows.filter(r => !n || r.lv.includes(n)), at = new Date(p.d + 'T12:00:00Z'); return r.length ? `${at.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })} ${at.getUTCDate()} ${at.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}. ` + r.map(r => `${r.who || lv(r.lv)}: ${r.do.join(', ')}. Dismissal: ${r.end ? clock(r.end) : r.when}.`).join(' ') : ''; }).filter(Boolean).join(' ');
// A line of a calendar file is at most 75 bytes; longer ones continue on the next line after a space.
const fold = line => { const out = []; let cur = '', n = 0; for (const ch of line) { const b = Buffer.byteLength(ch); if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; } out.push(cur); return out.join('\r\n'); };
export function build() {
  const years = JSON.parse(readFileSync(root + 'content/years.json', 'utf8')).years;
  let all = years.map(y => JSON.parse(readFileSync(`${root}content/${y}.json`, 'utf8')));
  // A year that had closed when the files were last touched is left out: a phone need not carry last year's dates.
  const newest = all.map(C => C.meta.updated || '').sort().pop(); all = all.filter(C => C.terms[C.terms.length - 1].end >= newest || C === all[all.length - 1]);
  const make = n => {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:Beatty for Parents', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:Beatty key dates${n ? ', ' + lv([n]) : ''}`, 'X-WR-TIMEZONE:Asia/Singapore', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
    for (const C of all) for (const ev of C.events) {
      if (n && ev.lv && ev.lv.length && !ev.lv.includes(n)) continue;
      const end = ev.e || ev.d, stamp = day(C.meta.updated || ev.d) + 'T000000Z';
      lines.push('BEGIN:VEVENT', `UID:${ev.d}${ev.t.replace(/\W/g, '')}@beatty`, `DTSTAMP:${stamp}`);
      if (ev.tm) { const te = ev.te || `${pad(Math.min(23, +ev.tm.slice(0, 2) + 1))}:${ev.tm.slice(3)}`; lines.push(`DTSTART;TZID=Asia/Singapore:${day(ev.d)}T${ev.tm.replace(':', '')}00`, `DTEND;TZID=Asia/Singapore:${day(end)}T${te.replace(':', '')}00`); }
      else lines.push(`DTSTART;VALUE=DATE:${day(ev.d)}`, `DTEND;VALUE=DATE:${next(end)}`);
      lines.push(`SUMMARY:${x('Beatty: ' + ev.t + (ev.tbc ? ' (TBC)' : '') + (!n && lv(ev.lv) ? ' (' + lv(ev.lv) + ')' : ''))}`, `DESCRIPTION:${x([ev.n, plan(ev, n), ev.foot, ev.tbc && C.meta.tbc].filter(Boolean).join(' '))}`, `LOCATION:${x(C.meta.school.name)}`);
      // A reminder at nine in the morning on the day before; a phone may keep it or drop it, by its own settings.
      if (ev.c !== 'holiday') lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x('Beatty: ' + ev.t)}`, ev.tm ? 'TRIGGER:-P1D' : 'TRIGGER:-PT15H', 'END:VALARM');
      lines.push('END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  };
  const out = { 'all.ics': make(0) }; for (let n = 1; n <= 5; n++) out[`sec${n}.ics`] = make(n);
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(root + 'calendar', { recursive: true });
  const out = build(); for (const [f, t] of Object.entries(out)) writeFileSync(root + 'calendar/' + f, t);
  console.log('Wrote ' + Object.keys(out).map(f => 'calendar/' + f).join(', '));
}
