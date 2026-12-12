// The app: a small router and one function per screen.
// Screens: today (home), schedule, group, menu. Routes are hashes: #/today, #/schedule ...

import { store } from './store.js';
import { esc } from './md.js';
import { loadSchedule, todayISO, formatDate, daysBetween, inDays, standing, moveLabel } from './schedule.js';

const main = document.getElementById('main');
const menuLink = document.getElementById('menu-link');
const params = new URLSearchParams(location.search);
const PREVIEW_DATE = params.get('on');   // ?on=2027-03-09 shows the app as it will look that day
let firstRender = true;

// A group link (?group=days) saves the group, so a facilitator can send one link per group.
{
  const code = (params.get('group') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (code) {
    store.set('group', code);
    params.delete('group');
    const q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? `?${q}` : '') + location.hash);
  }
}

const TITLES = { today: 'Today', schedule: 'Every session', group: 'Your group', menu: 'Menu' };

const routes = { today, schedule, group, menu };

async function render() {
  const name = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'today';
  const view = routes[name] || notFound;

  main.setAttribute('aria-busy', 'true');
  try {
    main.innerHTML = await view();
  } catch (err) {
    console.warn(err);
    main.innerHTML = failed();
  }
  main.removeAttribute('aria-busy');
  wire(name);

  document.title = `${TITLES[name] || 'Not found'}: AI and Leadership 201`;
  const onMenu = name === 'menu';
  menuLink.textContent = onMenu ? 'Close' : 'Menu';
  menuLink.href = onMenu ? '#/today' : '#/menu';
  menuLink.setAttribute('aria-label', onMenu ? 'Close the menu' : 'Open the menu');

  const h1 = main.querySelector('h1');
  if (h1) {
    h1.tabIndex = -1;
    if (!firstRender) h1.focus();
  }
  if (!firstRender) window.scrollTo(0, 0);
  firstRender = false;
}

// ---------- screens ----------

async function today() {
  const data = await loadSchedule();
  const g = data.groups[store.get('group')];
  if (!g) return pickGroup(data, true);

  const day = todayISO(PREVIEW_DATE);
  const s = standing(g.sessions, day);
  const tag = data.provisional ? '<p class="tag">Dates to be confirmed</p>' : '';

  if (s.state === 'after') {
    return `
      ${tag}
      <p class="eyebrow">${esc(g.name)}</p>
      <h1>Every session is done</h1>
      <section class="card next" aria-labelledby="now">
        <h2 id="now">Do this now</h2>
        <p>Keep building at school. Test what you built with one colleague, and ask whether it helped.</p>
      </section>
      <section class="card" aria-labelledby="then">
        <h2 id="then">Then</h2>
        <p>Whatever you keep in this app stays on this phone.</p>
      </section>
      <p><a class="button quiet" href="#/schedule">See every session</a></p>
      ${howToday()}`;
  }

  const c = s.current;
  const n = daysBetween(day, c.date);
  const when = [formatDate(c.date), c.time, c.place && c.place !== 'To be confirmed' ? c.place : ''].filter(Boolean).join(', ');
  const focus = c.moves.length
    ? `<ul class="focus" aria-label="What this session works on">${c.moves.map((m) => `<li><span class="move">${esc(moveLabel(m))}</span> ${esc(m.question)}</li>`).join('')}</ul>`
    : '';

  const doNow = s.state === 'today'
    ? 'Keep this page open. When the session starts, the slides will follow your facilitator here.'
    : c.before || 'Nothing to prepare. Come as you are.';

  const then = s.state === 'today'
    ? (s.next ? `Before ${esc(s.next.name)} on ${esc(formatDate(s.next.date))}: ${esc(s.next.before || 'nothing to prepare.')}` : 'This is the last session. Keep building at school.')
    : (s.next ? `${esc(s.next.name)}, ${esc(formatDate(s.next.date))}.` : 'That is the last session.');

  return `
    ${tag}
    <p class="eyebrow">${s.state === 'today' ? 'Today' : `Your next session, ${esc(inDays(n))}`}</p>
    <h1>${esc(c.name)}</h1>
    <p class="when">${esc(when)}</p>
    ${focus}
    <section class="card next" aria-labelledby="now">
      <h2 id="now">Do this now</h2>
      <p>${esc(doNow)}</p>
    </section>
    <section class="card" aria-labelledby="then">
      <h2 id="then">Then</h2>
      <p>${then}</p>
    </section>
    <p><a class="button quiet" href="#/schedule">See every session</a></p>
    ${howToday()}`;
}

function howToday() {
  return `
    <details class="how">
      <summary>How this screen works</summary>
      <p>The dates come from a text file on GitHub that your facilitator edits, even from a phone. Change the file and this screen changes.</p>
      <p>Your group is saved in this browser: that is saved state. Nothing about you leaves this phone.</p>
    </details>`;
}

async function schedule() {
  const data = await loadSchedule();
  const g = data.groups[store.get('group')];
  if (!g) return pickGroup(data, true);
  const day = todayISO(PREVIEW_DATE);

  const items = g.sessions.map((x) => {
    const past = x.date && x.date < day;
    const isToday = x.date === day;
    const moves = x.moves.map((m) => moveLabel(m)).join(', ');
    const status = isToday ? '<span class="pill now">Today</span>' : past ? '<span class="pill">Done</span>' : '';
    return `
      <li class="session${past ? ' past' : ''}">
        <h2>${esc(x.name)} ${status}</h2>
        <p>${esc([formatDate(x.date), x.time].filter(Boolean).join(', '))}</p>
        ${x.place ? `<p>Place: ${esc(x.place)}</p>` : ''}
        ${moves ? `<p>Works on: ${esc(moves)}</p>` : ''}
        ${x.before && !past ? `<p>Before it: ${esc(x.before)}</p>` : ''}
      </li>`;
  }).join('');

  return `
    ${data.provisional ? '<p class="tag">Dates to be confirmed</p>' : ''}
    <p class="eyebrow">${esc(g.name)}</p>
    <h1>Every session</h1>
    <p>${esc(g.format)}</p>
    <ol class="sessions">${items}</ol>
    <p><a class="button quiet" href="#/group">Change your group</a></p>
    <p><a class="button" href="#/today">Back to today</a></p>`;
}

async function group() {
  return pickGroup(await loadSchedule(), false);
}

function pickGroup(data, first) {
  const mine = store.get('group');
  const options = data.order.map((code) => {
    const g = data.groups[code];
    const start = g.sessions.find((x) => x.date);
    return `
      <label class="choice">
        <input type="radio" name="group" value="${esc(code)}"${code === mine ? ' checked' : ''}>
        <span>
          <span class="choice-name">${esc(g.name)}</span>
          <span class="choice-meta">${esc(g.format)}</span>
          ${start ? `<span class="choice-meta">Starts ${esc(formatDate(start.date))}</span>` : ''}
        </span>
      </label>`;
  }).join('');

  return `
    <h1>${first ? 'Which group are you in?' : 'Change your group'}</h1>
    <p>Your facilitator will tell you. You can change it later from the menu.</p>
    <form id="group-form" novalidate>
      <fieldset>
        <legend class="visually-hidden">Groups</legend>
        ${options}
      </fieldset>
      <p id="group-error" class="error" role="alert"></p>
      <button class="button" type="submit">Save my group</button>
    </form>
    <details class="how">
      <summary>How this screen works</summary>
      <p>Your choice is saved in this phone's browser, not on a server. That is saved state: the page remembers your group without knowing who you are. Clear the browser and it forgets.</p>
    </details>`;
}

async function menu() {
  const data = await loadSchedule().catch(() => null);
  const g = data && data.groups[store.get('group')];
  return `
    <h1>Find what you need</h1>
    <nav aria-label="Course">
      <ul class="menu">
        <li><a href="#/today"><span class="menu-name">Today</span><span class="menu-meta">Your session, the one thing to do now, and the step after</span></a></li>
        <li><a href="#/schedule"><span class="menu-name">Every session</span><span class="menu-meta">All the dates for your group</span></a></li>
        <li><a href="#/group"><span class="menu-name">Your group</span><span class="menu-meta">${g ? `You are in the ${esc(g.name.toLowerCase())}. Change it here` : 'Pick the group you are in'}</span></a></li>
      </ul>
    </nav>
    <details class="how">
      <summary>Coming to this app</summary>
      <ul class="soon">
        <li><span class="menu-name">Course</span> What the course is, the five moves, and both formats</li>
        <li><span class="menu-name">Session slides</span> Slides that follow your facilitator, live polls, and a card to keep</li>
        <li><span class="menu-name">Notes and examples</span> Worked examples, sorted by move and by the job they help with</li>
        <li><span class="menu-name">Practice tasks</span> Small, safe tasks to try, using open data only</li>
        <li><span class="menu-name">Journal</span> Private notes on this phone; you choose what to share</li>
        <li><span class="menu-name">Plans</span> Your 30, 60 and 90 day goals, and your progress</li>
        <li><span class="menu-name">Exchange</span> Builds, prompts and questions from your cohort</li>
        <li><span class="menu-name">Showcase</span> Finished builds, tested with someone, and what changed</li>
        <li><span class="menu-name">Sign up</span> Forms for sessions, kept on government systems</li>
      </ul>
    </details>`;
}

function notFound() {
  return `
    <h1>That page is not here</h1>
    <p>The link may be old, or mistyped.</p>
    <p><a class="button" href="#/today">Go to today</a></p>`;
}

function failed() {
  return `
    <h1>We could not load the course</h1>
    <p>Check your connection, then try again.</p>
    <p><button class="button" type="button" data-retry>Try again</button></p>`;
}

// ---------- behaviour after a screen renders ----------

function wire(name) {
  const retry = main.querySelector('[data-retry]');
  if (retry) retry.addEventListener('click', () => location.reload());

  const form = main.querySelector('#group-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const picked = form.querySelector('input[name=group]:checked');
      if (!picked) {
        main.querySelector('#group-error').textContent = 'Pick a group first.';
        form.querySelector('input[name=group]')?.focus();
        return;
      }
      store.set('group', picked.value);
      if (name === 'today' || name === 'schedule') render();
      else location.hash = '#/today';
    });
  }
}

// Only #/ hashes are routes; others (like the skip link's #main) are left to the browser.
window.addEventListener('hashchange', () => { if (!location.hash || location.hash.startsWith('#/')) render(); });
render();
