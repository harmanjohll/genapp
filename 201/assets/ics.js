// A calendar file (iCalendar, RFC 5545) for a group's sessions, made on the phone.
// Pure functions only: no storage, no page, so the checks can run them anywhere.
//
// Times in content/schedule.md are Singapore times ("8.30am to 4.30pm"). Singapore keeps one offset
// all year (UTC+8), so we write every time in UTC and need no time zone block. A session whose time
// we cannot read becomes an all day event on its date.

export const REMINDERS = {
  day: { label: 'The day before', trigger: '-P1D' },
  two: { label: 'Two days before', trigger: '-P2D' },
  hour: { label: 'An hour before', trigger: '-PT1H' },
  none: { label: 'No reminder', trigger: '' },
};

const SGT = 8;   // hours ahead of UTC

// "8.30am to 4.30pm", "9am to 12.15pm", "2:30 pm to 4:30 pm" to minutes after midnight. Anything else gives null.
export function parseTimes(text) {
  const m = String(text || '').trim().match(/^(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)\s*(?:to|until)\s*(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)$/i);
  if (!m) return null;
  const mins = (h, mm, ap) => {
    let hour = Number(h) % 12;
    if (ap.toLowerCase() === 'pm') hour += 12;
    return hour * 60 + Number(mm || 0);
  };
  const start = mins(m[1], m[2], m[3]);
  const end = mins(m[4], m[5], m[6]);
  if (Number(m[1]) > 12 || Number(m[4]) > 12 || Number(m[2] || 0) > 59 || Number(m[5] || 0) > 59 || end <= start) return null;
  return { start, end };
}

const pad = (n) => String(n).padStart(2, '0');

// "2027-02-23" and minutes after midnight in Singapore to "20270223T003000Z".
export function utcStamp(iso, minutes) {
  const [y, mo, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, 0, minutes) - SGT * 3600000);
  return stamp(t);
}

export function stamp(date) {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

const dayStamp = (iso) => iso.replace(/-/g, '');
function nextDay(iso) {
  const [y, mo, d] = iso.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d + 1));
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`;
}

// Text values escape backslashes, semicolons, commas and line breaks.
export const escapeText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Lines longer than 75 octets fold onto the next line, which starts with a space.
// Count bytes, not letters, and never split a letter.
const encoder = new TextEncoder();
export function fold(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    if (bytes + n > 75) {
      out.push(cur);
      cur = ' ';
      bytes = 1;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join('\r\n');
}

// A stable name for a session within its group, so its event keeps one id when its date moves.
export const sessionKey = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '') || 'session';

// Every dated session of a group, with its key and what we compare to spot a change.
export function entries(group) {
  const seen = new Map();
  return group.sessions.filter((s) => s.date).map((s) => {
    let key = sessionKey(s.name);
    const n = (seen.get(key) || 0) + 1;
    seen.set(key, n);
    if (n > 1) key += n;
    return { key, session: s, sig: [s.date, s.time, s.place].join('|') };
  });
}

const known = (place) => (place && !/^to be confirmed$/i.test(place.trim()) ? place.trim() : '');

// The whole file. opts: { code, title, reminder, provisional, appUrl, host, now, only }
// only: a set of keys to include (for the changed sessions); every dated session when left out.
export function buildIcs(group, opts) {
  const { code, title = 'AI and Leadership 201', reminder = 'day', provisional = false, appUrl = '', host = 'localhost', now = new Date(), only = null } = opts;
  const trigger = (REMINDERS[reminder] || REMINDERS.day).trigger;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//genapp//AI and Leadership 201//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(title)}`,
  ];
  for (const { key, session: s } of entries(group)) {
    if (only && !only.has(key)) continue;
    const times = parseTimes(s.time);
    const place = known(s.place);
    // Steps by number, then by word: "steps 1 and 2, Root and Experiment" (v0.69).
    const and = (xs) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
    const words = s.moves.every((m) => m.name) ? `, ${and(s.moves.map((m) => m.name))}` : '';
    const moves = s.moves.length ? `${s.moves.length > 1 ? 'steps' : 'step'} ${and(s.moves.map((m) => m.n))}${words}` : '';
    const about = [
      moves ? `Works on ${moves}.` : '',
      s.before ? `Before it: ${s.before}` : '',
      provisional ? 'Our dates are still to be confirmed. The course app tells you if this one changes.' : '',
      appUrl ? `The course app: ${appUrl}` : '',
    ].filter(Boolean).join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${code}.${key}.ail201@${host}`,
      `DTSTAMP:${stamp(now)}`,
      ...(times
        ? [`DTSTART:${utcStamp(s.date, times.start)}`, `DTEND:${utcStamp(s.date, times.end)}`]
        : [`DTSTART;VALUE=DATE:${dayStamp(s.date)}`, `DTEND;VALUE=DATE:${nextDay(s.date)}`]),
      `SUMMARY:${escapeText(`${title}: ${s.name}`)}`,
      ...(place ? [`LOCATION:${escapeText(place)}`] : []),
      ...(about ? [`DESCRIPTION:${escapeText(about)}`] : []),
      ...(appUrl ? [`URL:${appUrl}`] : []),
      ...(trigger ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(`${title}: ${s.name}`)}`, `TRIGGER:${trigger}`, 'END:VALARM'] : []),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
