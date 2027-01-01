/* Makes a calendar file on the device: a session, or a weekly slot that a person sets aside. */
const two = n => String(n).padStart(2, '0'), utc = t => { const d = new Date(t); return `${d.getUTCFullYear()}${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())}T${two(d.getUTCHours())}${two(d.getUTCMinutes())}00Z`; };
const esc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fold = l => { const out = []; let s = l; const size = x => new TextEncoder().encode(x).length; while (size(s) > 74) { let n = Math.min(74, s.length); while (size(s.slice(0, n)) > 73) n--; out.push(s.slice(0, n)); s = ` ${s.slice(n)}`; } out.push(s); return out.join('\r\n'); };
export function calendar(events, now = Date.now()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//School Leadership Development//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) lines.push('BEGIN:VEVENT', `UID:${e.id}@sldev`, `DTSTAMP:${utc(now)}`, `DTSTART:${utc(e.start)}`, `DTEND:${utc(e.end)}`, `SUMMARY:${esc(e.title)}`, ...(e.place ? [`LOCATION:${esc(e.place)}`] : []), ...(e.note ? [`DESCRIPTION:${esc(e.note)}`] : []), ...(e.weekly ? ['RRULE:FREQ=WEEKLY;COUNT=12'] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-PT${e.remind ?? 30}M`, 'END:VALARM', 'END:VEVENT');
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
/** The next time a weekday comes round, at an hour in Singapore. day: 0 for Sunday. */
export function slot(day, hour, minute, now = Date.now()) { const Z = 8 * 3600000, d = new Date(now + Z), t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + ((day - d.getUTCDay() + 7) % 7), hour, minute) - Z; return t > now ? t : t + 7 * 86400000; }
