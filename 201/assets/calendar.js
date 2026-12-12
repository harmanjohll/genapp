// The calendar: every session for a leader's group, in one file their calendar opens, with a reminder.
// Screen: #/calendar. The file is made on this phone by assets/ics.js, from content/schedule.md.
//
// What we remember (store key "calendar"): the group, the day the file was made, the reminder chosen,
// and for each session its name and its date, time and place. Only course dates, nothing about the leader.
// When the schedule changes after that, Today and this screen say which sessions changed.

import { store } from './store.js';
import { esc } from './md.js';
import { loadSchedule, todayISO, formatDate } from './schedule.js';
import { REMINDERS, buildIcs, entries } from './ics.js';

const TITLE = 'AI and Leadership 201';

function saved(code) {
  const s = store.get('calendar');
  if (!s || typeof s !== 'object' || s.group !== code || !s.sessions || typeof s.sessions !== 'object') return null;
  const sessions = {};
  for (const [k, v] of Object.entries(s.sessions)) {
    if (v && typeof v.name === 'string' && typeof v.sig === 'string') sessions[k] = { name: v.name, sig: v.sig };
  }
  return {
    on: /^\d{4}-\d{2}-\d{2}$/.test(s.on) ? s.on : '',
    reminder: REMINDERS[s.reminder] ? s.reminder : 'day',
    sessions,
  };
}

// Where a group's sessions stand against the calendar file the leader made.
//   added: false when no file was made for this group on this phone
//   moved: sessions whose date, time or place changed; fresh: new sessions; gone: sessions no longer held
export function calendarState(g) {
  const now = entries(g);
  const s = saved(g.code);
  if (!s) return { added: false, now };
  const moved = [];
  const fresh = [];
  for (const e of now) {
    const old = s.sessions[e.key];
    if (!old) fresh.push(e);
    else if (old.sig !== e.sig) moved.push({ ...e, old: old.sig });
  }
  const gone = Object.entries(s.sessions).filter(([k]) => !now.some((e) => e.key === k)).map(([key, v]) => ({ key, name: v.name, old: v.sig }));
  return { added: true, on: s.on, reminder: s.reminder, now, moved, fresh, gone, current: !moved.length && !fresh.length && !gone.length };
}

const names = (list) => {
  const n = list.map((x) => x.name || x.session.name);
  return n.length < 3 ? n.join(' and ') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};

// One line for Today and the schedule: which sessions changed since the calendar file was made.
export function changeLine(st) {
  const all = [...st.moved, ...st.fresh, ...st.gone];
  return `${names(all)} ${all.length > 1 ? 'have' : 'has'} changed since you added our sessions to your calendar.`;
}

const when = (sig) => {
  const [date, time, place] = sig.split('|');
  return [formatDate(date), time, place && !/^to be confirmed$/i.test(place) ? place : ''].filter(Boolean).join(', ');
};

function reminderChoices(chosen) {
  return `
    <fieldset>
      <legend class="field-label">When should your calendar remind you?</legend>
      ${Object.entries(REMINDERS).map(([code, r]) => `
        <label class="choice">
          <input type="radio" name="reminder" value="${code}"${code === chosen ? ' checked' : ''}>
          <span class="choice-name">${r.label}</span>
        </label>`).join('')}
    </fieldset>`;
}

const help = `
  <details class="how">
    <summary>If the file does not open your calendar</summary>
    <p>On an iPhone, Safari keeps the file in its downloads. Open the downloads, tap the file, then Add All, and pick the calendar you use for work.</p>
    <p>On a computer, open the file with Outlook or Apple Calendar. For Google Calendar, go to Settings, then Import and export, and choose the file (Google's phone app cannot import a file, so this step needs a computer).</p>
    <p>On an Android phone, open the file from your downloads with your calendar app. If it will not open there, please import it on a computer instead.</p>
    <p>Some calendars leave out the reminder when they import a file, so please glance at the first session once it is in.</p>
  </details>`;

const how = `
  <details class="how">
    <summary>How this screen works</summary>
    <p>This phone makes the file from our schedule, the same text file that sets the dates on Today. Nothing about you goes into it, and nothing leaves this phone until you open the file with your calendar.</p>
    <p>A file in your calendar does not update itself, so this app keeps watch for you. It remembers which sessions you added and their dates (only those), and tells you here and on Today when one changes.</p>
  </details>`;

export async function calendar(rest, ctx, pickGroup) {
  const data = await loadSchedule();
  const g = data.groups[store.get('group')];
  if (!g) return pickGroup(data, true);
  const st = calendarState(g);
  const tag = data.provisional ? '<p class="tag">Dates to be confirmed</p>' : '';
  const back = `<p class="actions"><a class="button quiet" href="#/schedule">See every session</a> <a class="button quiet" href="#/today">Back to today</a></p>`;

  if (!st.now.length) {
    return `
      ${tag}
      <p class="eyebrow">${esc(g.name)}</p>
      <h1>Our dates are not set yet</h1>
      <p>Once they are, you can add every session to your calendar from here. Please look in again soon.</p>
      ${back}`;
  }

  const unsure = data.provisional
    ? '<p>Our dates are still to be confirmed. You are welcome to add them now (this app will tell you if one changes, so you can update your calendar).</p>'
    : '';

  if (!st.added) {
    return `
      ${tag}
      <p class="eyebrow">${esc(g.name)}</p>
      <h1>Shall we put our sessions in your calendar?</h1>
      <p class="lede">One file holds every session for the ${esc(g.name.toLowerCase())}, with the date and time, the place, what to do before each one, and a reminder.</p>
      ${unsure}
      <form id="cal-form" data-only="" novalidate>
        ${reminderChoices('day')}
        <p class="actions"><button class="button" type="submit">Add every session to my calendar</button></p>
      </form>
      <p id="cal-status" class="status" role="status"></p>
      ${help}
      ${how}
      ${back}`;
  }

  if (st.current) {
    return `
      ${tag}
      <p class="eyebrow">${esc(g.name)}</p>
      <h1>Is every session in your calendar?</h1>
      <p class="lede">You made the calendar file${st.on ? ` on ${esc(formatDate(st.on))}` : ''}, and our dates have not changed since. If a date moves, we will tell you here and on Today.</p>
      <p id="cal-status" class="status" role="status"></p>
      <details class="how">
        <summary>Make the file again, or add it to another calendar</summary>
        <form id="cal-form" data-only="" novalidate>
          ${reminderChoices(st.reminder)}
          <p class="actions"><button class="button quiet" type="submit">Add every session again</button></p>
        </form>
      </details>
      ${help}
      ${how}
      ${back}`;
  }

  const changes = [
    ...st.moved.map((e) => `<li><span class="field">${esc(e.session.name)}</span> was ${esc(when(e.old))}, and is now ${esc(when(e.sig))}.</li>`),
    ...st.fresh.map((e) => `<li><span class="field">${esc(e.session.name)}</span> is new, on ${esc(when(e.sig))}.</li>`),
    ...st.gone.map((e) => `<li><span class="field">${esc(e.name)}</span>, on ${esc(when(e.old))}, is no longer on our schedule.</li>`),
  ].join('');
  const toAdd = [...st.moved, ...st.fresh].map((e) => e.key);
  const steps = [
    toAdd.length ? 'Please add the changed sessions with the button below.' : '',
    st.moved.length || st.gone.length ? 'Then delete the old entries from your calendar, so you do not keep both.' : '',
  ].filter(Boolean).join(' ');

  return `
    ${tag}
    <p class="eyebrow">${esc(g.name)}</p>
    <h1>Let's bring your calendar up to date</h1>
    <p class="lede">${esc(changeLine(st))}</p>
    <ul class="changes">${changes}</ul>
    <p>${esc(steps)}</p>
    <form id="cal-form" data-only="${esc(toAdd.join(' '))}" novalidate>
      ${toAdd.length ? `${reminderChoices(st.reminder)}
      <p class="actions"><button class="button" type="submit">Add the changed sessions</button> <button class="button quiet" type="button" data-cal-done>My calendar is up to date</button></p>` : `
      <p class="actions"><button class="button" type="button" data-cal-done>My calendar is up to date</button></p>`}
    </form>
    <p id="cal-status" class="status" role="status"></p>
    ${help}
    ${how}
    ${back}`;
}

// ---------- behaviour ----------

function remember(g, reminder, day) {
  const sessions = {};
  for (const e of entries(g)) sessions[e.key] = { name: e.session.name, sig: e.sig };
  store.set('calendar', { group: g.code, on: day, reminder, sessions });
}

function download(textBody, filename) {
  const url = URL.createObjectURL(new Blob([textBody], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function wireCalendar(main, ctx) {
  const form = main.querySelector('#cal-form');
  if (!form) return;
  const data = await loadSchedule();
  const g = data.groups[store.get('group')];
  if (!g) return;
  const day = todayISO(ctx.previewDate);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const reminder = form.querySelector('input[name=reminder]:checked')?.value || 'day';
    const only = form.dataset.only ? new Set(form.dataset.only.split(' ')) : null;
    const appUrl = `${location.origin}${location.pathname}?group=${encodeURIComponent(g.code)}#/today`;
    const body = buildIcs(g, { code: g.code, title: TITLE, reminder, provisional: data.provisional, appUrl, host: location.hostname || 'localhost', only });
    download(body, `ai_leadership_201_${g.code}${only ? '_changes' : ''}.ics`);
    remember(g, REMINDERS[reminder] ? reminder : 'day', day);
    await ctx.rerender(`Your calendar file is ready. Please open it to add ${only ? 'the changed sessions' : 'the sessions'}; on an iPhone, tap it in Safari's downloads, then Add All.`);
  });

  form.querySelector('[data-cal-done]')?.addEventListener('click', async () => {
    remember(g, calendarState(g).reminder || 'day', day);
    await ctx.rerender('Thank you. We will tell you here if a date changes again.');
  });
}
