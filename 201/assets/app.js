// The app: a small router and one function per screen.
// Screens: today (home), schedule, group, menu, course, moves, read (any page under content/),
// examples, journal, slides, plans, practice, calendar, showcase (and show), map (the course at a glance), minds (mind maps), and live sessions (live for leaders, screen for the projector, host for the facilitator).
// Routes are hashes: #/today, #/schedule, #/read/course/overview ...

import { store } from './store.js';
import { esc, inline, render as renderMd, sections, safePath } from './md.js';
import { loadSchedule, todayISO, formatDate, daysBetween, inDays, standing, moveLabel, text, showcaseStage, decksFor, BUILD, slideWords } from './schedule.js';
import { practice, wirePractice, loadPractice, furtherOpened } from './practice.js';
import { calendar as calendarScreen, wireCalendar, calendarState, changeLine } from './calendar.js';
import { keep, wireKeep, backupLine } from './keep.js';
import { checks, wireChecks, loadChecks, tries, best, passMark } from './checks.js';
import { toyKept } from './tries.js';

// Screens a leader opens now and then load when first opened, so Today stays light (v0.41, v0.42, v0.48). The slides
// load on a session day too, for Today's links to the decks. A failed load is not kept, so the next visit tries again.
// Every such screen loads the same way (v0.52, audit 49, F54). started() gives the load in hand without starting one.
const lazy = (load) => {
  let p = null;
  const get = () => (p ||= load().catch((e) => { p = null; throw e; }));
  get.started = () => p;
  return get;
};
// Their styles load the same way (v0.60, audit 56, F57): a screen opened now and then draws once its own sheet has
// loaded, so Today carries none of it. A sheet that fails to load is not kept either, and Try again loads it afresh.
const sheets = new Map();
const sheet = (name) => {
  if (!sheets.has(name)) {
    sheets.set(name, new Promise((done, failed) => {
      const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `assets/${name}.css` });
      link.addEventListener('load', () => done());
      link.addEventListener('error', () => { link.remove(); sheets.delete(name); failed(new Error(`assets/${name}.css did not load`)); });
      document.head.append(link);
    }));
  }
  return sheets.get(name);
};
const styled = (name, view) => async (rest, c) => (await Promise.all([view(rest, c), sheet(name)]))[0];
const toysModule = lazy(() => import('./toys.js'));
const toys = styled('scored', (rest, c) => toysModule().then((m) => m.toys(rest, c)));
const diagramsModule = lazy(() => import('./diagrams.js'));
const diagrams = styled('pictures', (rest) => diagramsModule().then((m) => m.diagrams(rest)));
const slidesModule = lazy(() => import('./slides.js'));
const journalModule = lazy(() => import('./journal.js'));
const reviewModule = lazy(() => import('./review.js'));
const examplesModule = lazy(() => import('./examples.js'));
// What has changed lately (v0.164, decision 123), dated news on each step, loads only where it shows.
const updatesModule = lazy(() => import('./updates.js'));
const updates = async (rest, c) => (await updatesModule()).updates(rest, c);
const runsheetModule = lazy(() => import('./runsheet.js'));
const recordModule = lazy(() => import('./record.js'));
// The plans and the showcase cards load when opened (v0.143). Today needs only what they saved, from written.js.
const plansModule = lazy(() => import('./plans.js'));
const showcaseModule = lazy(() => import('./showcase.js'));
const plans = async (rest, c) => (await plansModule()).plans(rest, c);
const showcase = async (rest, c) => (await showcaseModule()).showcase(rest, c);
const show = async (rest, c) => (await showcaseModule()).show(rest, c);
// A plain meaning beside each special word, on the screens of course content (v0.83). Never on a leader's own
// writing (journal, plans, showcase cards), the live room, or Words we use itself.
const termsModule = lazy(() => import('./terms.js'));
const TERMS = new Set(['course', 'moves', 'read', 'examples', 'updates', 'practice', 'checks', 'toys', 'diagrams']);
const resetModule = lazy(() => import('./reset.js'));
// The map and the mind maps need each other's modules, so they ask for them all at once, not one after another (v0.75, F72).
const MAP_KIN = () => [import('./slides.js'), import('./toys.js'), import('./diagrams.js'), import('./checks.js'), import('./practice.js'), import('./runsheet.js')];
const mapModule = lazy(() => Promise.all([import('./map.js'), import('./minds.js'), ...MAP_KIN()]).then(([m]) => m));
const mindsModule = lazy(() => Promise.all([import('./minds.js'), import('./map.js'), ...MAP_KIN()]).then(([m]) => m));
const slides = styled('pictures', async (rest, c) => (await slidesModule()).slides(rest, c));
const journal = async (rest, c) => (await journalModule()).journal(rest, c);
const review = styled('review', async (rest, c) => (await reviewModule()).review(rest, c));
const runsheet = async (part, c) => (await runsheetModule()).runsheet(part, c);
const record = styled('record', async (rest, c) => (await recordModule()).record(rest, c));
const checksScreen = styled('scored', checks);
// The course at a glance (v0.66) is drawn like the pictures, and takes its place among the course pages.
const map = styled('pictures', async (rest, c) => (await Promise.all([mapModule().then((m) => m.map(rest, c)), hubNav('#/map')])).join(''));
// The mind maps (v0.67): the course, and each move around its question.
const minds = styled('pictures', async (rest, c) => (await mindsModule()).minds(rest, c));
const reset = async (rest) => (await resetModule()).reset(rest);

const main = document.getElementById('main');
// A screen that takes more than half a second says so, in words a screen reader reads out (v0.74, audit 73, F71).
const opening = document.getElementById('opening');
const OPENING = { map: 'the course at a glance', minds: 'the mind map', diagrams: 'the picture', toys: 'the toy problem', checks: 'the knowledge check', slides: 'the slides', record: 'your record', review: 'the review list', practice: 'the practice task', examples: 'the example', schedule: 'every session', read: 'the page', moves: 'the five steps', runsheet: 'the run sheet' };
const SLOW_MS = 500;
// A link alone on its line is a tap target, so it is 48 pixels tall, as a button is (v0.76, audit 73, F70).
// Whatever a screen draws, now or later, its holder gets .solo; a link inside a sentence keeps its line.
const SOLO = 'p, li, h2, h3, th, figcaption';
function markSolo() {
  for (const a of main.querySelectorAll('a[href]')) {
    const h = a.parentElement;
    if (h && h.matches(SOLO) && !h.classList.contains('solo') && h.textContent.trim() === a.textContent.trim()) h.classList.add('solo');
  }
}
new MutationObserver(markSolo).observe(main, { childList: true, subtree: true });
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

const TITLES = { today: 'Today', schedule: 'Every session', group: 'Your group', menu: 'Menu', examples: 'Examples', journal: 'Journal', plans: 'Your plans', calendar: 'Your calendar', showcase: 'Your showcase', keep: 'Keep your work safe', review: 'Review', reset: 'Start afresh', checks: 'Knowledge checks', record: 'Your record', toys: 'Toy problems', diagrams: 'How it fits together', map: 'The course at a glance', minds: 'Mind maps' };
// Slides take their title from the slide itself.

// What screens may need beyond the route: the preview date, and a way to redraw with a message.
const ctx = {
  previewDate: PREVIEW_DATE,
  async rerender(message) {
    await render();
    const el = main.querySelector('[role=status]');
    if (el && message) el.textContent = message;
  },
};

const calendar = (rest, c) => calendarScreen(rest, c, pickGroup);

// The live room loads only when one of its screens opens (v0.32, audit 28, F28), so Today does not wait for it.
const liveModule = lazy(() => import('./live.js'));
// Slides in the live room can carry a picture, so its screens load the pictures' styles too.
// The live room's own styles load with its screens too (v0.134), so Today carries none of them.
const live = styled('pictures', styled('live', async (rest, c) => (await liveModule()).live(rest, c)));
const screen = styled('pictures', styled('live', async (rest, c) => (await liveModule()).screen(rest, c)));
const host = styled('pictures', styled('live', async (rest, c) => (await liveModule()).host(rest, c)));
const routes = { today, schedule, group, menu, course, moves, read, examples, updates, journal, slides, live, screen, host, plans, practice, calendar, showcase, show, keep, review, reset, checks: checksScreen, record, toys, diagrams, map, minds };
const LIVE = new Set(['live', 'screen', 'host']);

// A toy problem or a slide opened from a link waited on four or five rounds of files, one after another: its module,
// then its pages, then the words module and its file (v0.146, audit 143, F128). Now the screen asks for those at once,
// beside its module. Each goes through the same shared fetch the screen uses, so none comes twice.
// A slide's deck is asked for once the list of decks names it, so an address with no such deck asks for nothing missing.
const PICTURED = ['content/schedule.md', 'content/moves.md', 'content/minds.md', 'content/toys.md', 'content/checks.md', 'content/diagrams.md'];
const AHEAD = {
  toys: () => ['content/toys.md', 'content/moves.md', 'content/schedule.md'],
  slides: () => ['content/sessions/index.md'],
  minds: () => PICTURED,
  map: () => [...PICTURED, 'content/map.md', 'content/runsheet.md', 'content/practice.md', 'content/sessions/index.md'],
};
// The mind maps and the course at a glance read every step's deck: asked for once the list of decks is in.
const STEP_DECKS = new Set(['minds', 'map']);
function ahead(name, rest) {
  for (const path of AHEAD[name]?.() || []) text(path).catch(() => {});
  if (STEP_DECKS.has(name)) text('content/sessions/index.md').then((src) => { for (const [, c] of src.matchAll(/\((move\d+)\.md\)/g)) text(`content/sessions/${c}.md`).catch(() => {}); }, () => {});
  const code = name === 'slides' && safePath((rest || '').split('/')[0] || '');
  if (code) text('content/sessions/index.md').then((src) => { if (src.includes(`(${code}.md)`)) text(`content/sessions/${code}.md`).catch(() => {}); }, () => {});
  if (TERMS.has(name)) {
    termsModule().catch(() => {});
    text('content/words.md').catch(() => {});
  }
}

async function render() {
  const drawing = location.hash;
  const [, routeName, rest] = drawing.match(/^#\/(\w+)(?:\/(.*))?$/) || [];
  const name = routeName || 'today';
  const view = routes[name] || notFound;
  ahead(name, rest);
  const room = liveModule.started();
  if (!LIVE.has(name) && room) await room.then((m) => m.leaveLive(), () => {});   // a live room stays open only on its own screens
  document.documentElement.dataset.view = name;   // the screen view sets its own size of type

  main.setAttribute('aria-busy', 'true');
  const slow = setTimeout(() => { if (location.hash === drawing) opening.textContent = `Opening ${OPENING[name] || 'the next screen'}. On slow wifi, this can take a few seconds.`; }, SLOW_MS);
  try {
    main.innerHTML = await view(rest, ctx);
  } catch (err) {
    console.warn(err);
    main.innerHTML = failed();
  }
  clearTimeout(slow);
  if (location.hash === drawing) opening.textContent = '';
  main.removeAttribute('aria-busy');
  wire(name);
  if (name === 'journal') await journalModule().then((m) => m.wireJournal(main, ctx));
  if (name === 'slides') await slidesModule().then((m) => m.wireSlides(main, ctx));
  if (name === 'plans') await plansModule().then((m) => m.wirePlans(main));
  if (name === 'practice') wirePractice(main);
  if (name === 'calendar') await wireCalendar(main, ctx);
  if (name === 'showcase' || name === 'show') await showcaseModule().then((m) => m.wireShowcase(main));
  if (name === 'keep') wireKeep(main, ctx);
  if (name === 'reset') await resetModule().then((m) => m.wireReset(main));
  if (name === 'checks') await wireChecks(main, ctx);
  if (name === 'record') await recordModule().then((m) => m.wireRecord(main));
  if (name === 'toys') await toysModule().then((m) => m.wireToys(main, ctx));
  if (name === 'review') await reviewModule().then((m) => m.wireReview(main));
  if (name === 'read' && /^runsheet\b/.test(rest || '')) runsheetModule().then((m) => m.wireRunsheet(main)).catch((e) => console.warn(e));   // not awaited (v0.134)
  if (name === 'diagrams') await diagramsModule().then((m) => m.wireDiagrams(main));
  if (LIVE.has(name)) await liveModule().then((m) => m.wireLive(main, ctx, name, rest), () => {});
  if (TERMS.has(name) && !(name === 'read' && /^words\b/.test(rest || '')) && location.hash === drawing) {
    await termsModule().then((m) => { m.wireTerms(main); return m.markTerms(main); }).catch((e) => console.warn(e));
  }

  const heading = main.querySelector('h1')?.textContent.trim();
  const title = name === 'record' && rest === 'certificate' ? 'Your certificate' : TITLES[name];
  document.title = `${title || heading || 'Not found'}: AI and Leadership 201`;
  const onMenu = name === 'menu';
  menuLink.textContent = onMenu ? 'Close' : 'Menu';
  menuLink.href = onMenu ? '#/today' : '#/menu';
  menuLink.setAttribute('aria-label', onMenu ? 'Close the menu' : 'Open the menu');

  // An address can name a part of its screen, such as a task's Go further part (v0.90) or its tick (v0.154): the
  // screen marks it, and we arrive there, with the focus on its first control, in place of the top.
  const arrive = main.querySelector('[data-arrive]');
  const h1 = main.querySelector('h1');
  if (h1) {
    h1.tabIndex = -1;
    if (!firstRender && !arrive) h1.focus();
  }
  if (arrive) {
    (arrive.querySelector('summary, input') || arrive).focus({ preventScroll: true });
    arrive.scrollIntoView({ block: 'start' });
  } else if (!firstRender) window.scrollTo(0, 0);
  firstRender = false;
  // Marks main with the address it has drawn and wired, so the checks know the new screen is ready (v0.52, audit 49, F53).
  main.dataset.drawn = drawing;
}

// ---------- screens ----------

// On a slow connection Today waited in turns (v0.122, audit 118, F109): the schedule, then the practice tasks, then
// the toy problems' code, then their file. Now it asks for the practice tasks with the schedule, and for the toy
// problems as soon as it knows it will show one: on the screen where we pick a group, and before the first session.
// On other days a toy problem waits until a leader has got that far. text() shares each fetch with the screen that
// reads it later.
const toysSoon = () => { text('content/toys.md').catch(() => {}); toysModule().catch(() => {}); };
async function today() {
  loadPractice().catch(() => {});
  if (!store.get('group')) toysSoon();
  // With a group, the list of decks comes beside the schedule, for the slides of a session day or of the one just held.
  else text('content/sessions/index.md').catch(() => {});
  const data = await loadSchedule();
  const g = data.groups[store.get('group')];
  if (!g) return pickGroup(data, true, await weeksAsk());

  const day = todayISO(PREVIEW_DATE);
  if (!g.sessions.some((x) => x.date && x.date <= day)) toysSoon();
  const s = standing(g.sessions, day);
  const tag = data.provisional ? '<p class="tag">Dates to be confirmed</p>' : '';

  if (s.state === 'after') {
    return `
      ${tag}
      <p class="eyebrow">${esc(g.name)}</p>
      <h1>We have finished every session</h1>
      <section class="card next" aria-labelledby="now">
        <h2 id="now">What to do now</h2>
        <p>Keep building at school. Test what you built with one colleague, and ask whether it helped them.</p>
        ${backupLine()}
        <p><a href="#/plans">Look in on your 30, 60 and 90 day plans</a></p>
        ${await followThrough(g, day, s)}
      </section>
      <section class="card" aria-labelledby="then">
        <h2 id="then">What comes next</h2>
        <p>Whatever you keep in this app stays on this phone, and nowhere else, so a backup now and then keeps it safe. <a href="#/keep">Keep your work safe</a></p>
      </section>
      <p><a class="button quiet" href="#/schedule">See every session</a></p>
      ${afreshLine}
      ${howToday()}`;
  }

  const c = s.current;
  const n = daysBetween(day, c.date);
  const when = [formatDate(c.date), c.time, c.place && c.place !== 'To be confirmed' ? c.place : ''].filter(Boolean).join(', ');
  const focus = c.moves.length
    ? `<ul class="focus" aria-label="What this session works on">${c.moves.map((m) => `<li><span class="move">${esc(moveLabel(m))}</span> ${esc(m.question)}</li>`).join('')}</ul>`
    : '';

  const held = catchUp(g, day, s);   // asked for now, beside the rest, so it adds no wait of its own
  const todaysDecks = s.state === 'today' ? await decksFor(c) : [];
  const practiceLinks = await followThrough(g, day, s);
  const heldLine = await held;
  const stage = showcaseStage(c);
  const hasCard = stage && (await showcaseModule().then((m) => m.loadShowcase()).catch(() => ({ stages: [] }))).stages.some((x) => x.day === stage);
  const cardLink = !hasCard ? ''
    : s.state === 'today' ? `<p><a href="#/show/${stage}">Show your showcase card</a></p>` : `<p><a href="#/showcase/${stage}">Get your showcase card ready</a></p>`;
  const cal = calendarState(g);
  const calNow = cal.added && !cal.current
    ? `<p>${esc(changeLine(cal))} <a href="#/calendar">Update your calendar</a></p>` : '';
  // The calendar helps most in the week before a session, so it moves up then; on a session day it waits (audit 14, F21).
  const weekBefore = s.state === 'before' && n <= 7;
  const calLink = cal.added || s.state === 'today' ? '' : '<p><a href="#/calendar">Put every session in your calendar, with a reminder</a></p>';
  const backup = backupLine();
  // Between sessions, a Before line that asks us to try something at school gets the learning log beside it, which asks
  // what we tried and what happened, so it is ready to bring (v0.142, a walk through the weeks between chats).
  // On the day itself, what the session asked us to bring stays under the buttons, for a leader who opens the app at
  // lunch before a 2.30pm chat (v0.138); the day before, it is the whole of What to do now.
  const doNow = s.state === 'today'
    ? 'When we start, join the live session using the room code on the screen. If there is no code, open the slides and follow along.'
    : c.before || 'Nothing to prepare; come as you are.';

  const then = s.state === 'today'
    ? (s.next ? `Before ${esc(s.next.name)} on ${esc(formatDate(s.next.date))}: ${esc(s.next.before || 'nothing to prepare.')}` : 'This is our last session. Keep building at school.')
    : (s.next ? `Then ${esc(s.next.name)}, on ${esc(formatDate(s.next.date))}.` : 'That is the last session.');

  return `
    ${tag}
    <p class="eyebrow">${s.state === 'today' ? 'Today' : `Your next session, ${esc(inDays(n))}`}</p>
    <h1>${esc(c.name)}</h1>
    <p class="when">${esc(when)}</p>
    ${focus}
    <section class="card next" aria-labelledby="now">
      <h2 id="now">What to do now</h2>
      <p>${esc(doNow)}</p>
      ${s.state === 'today' ? `<p class="actions"><a class="button" href="#/live">Join the live session</a> ${todaysDecks.map((d) => `<a class="button quiet" href="#/slides/${esc(d.code)}/1">Open the slides${todaysDecks.length > 1 ? `: ${esc(d.meta || d.title)}` : ''}</a>`).join(' ')}</p>` : ''}
      ${s.state === 'today' && c.before ? `<p class="before-today">Before we start today: ${esc(c.before)}</p>` : ''}
      ${s.state === 'today' ? '<p class="after-actions"><a href="#/journal/log">After the session, take two minutes for a learning log</a></p>' : ''}
      ${cardLink}
      ${calNow}
      ${s.state === 'before' && /\bat school\b/i.test(c.before || '') ? '<p class="log-between"><a href="#/journal/log">When you try it, take two minutes for a learning log</a>, so what happened is ready to bring.</p>' : ''}
      ${weekBefore ? calLink : ''}
      ${s.state === 'today' ? '' : backup}
    </section>
    <section class="card" aria-labelledby="then">
      <h2 id="then">What comes next</h2>
      ${heldLine}
      ${practiceLinks}
      <p>${then}</p>
      ${s.state === 'today' ? backup : ''}
      ${weekBefore ? '' : calLink}
      ${s.state === 'today' ? '' : '<p><a href="#/plans">Look in on your 30, 60 and 90 day plans</a></p>'}
    </section>
    <p class="actions"><a class="button quiet" href="#/schedule">See every session</a> <a class="button quiet" href="#/course">About the course</a></p>
    ${afreshLine}
    ${howToday()}`;
}

// Between sessions, the slides of the session just held, with their reading time, for a leader called away from it
// or wanting another look (v0.155, audit 153, F135). Today used to move straight on to the next session, and offer
// a practice task on a step we never heard taught. Build time is left out, since its slides are the same each time.
async function catchUp(g, day, s) {
  if (s.state !== 'before') return '';
  const held = g.sessions.filter((x) => x.date && x.date < day).sort((a, b) => a.date.localeCompare(b.date)).pop();
  if (!held) return '';
  const decks = (await decksFor(held)).filter((d) => d.code !== BUILD);
  const words = (await Promise.all(decks.map((d) => text(`content/sessions/${d.code}.md`).then(slideWords).catch(() => 0)))).reduce((a, b) => a + b, 0);
  if (!decks.length || !words) return '';
  const mins = Math.max(1, Math.round(words / 200));
  const links = decks.map((d) => `<a href="#/slides/${esc(d.code)}/1">${esc(d.meta || d.title)}</a>`);
  const list = links.length > 1 ? `${links.slice(0, -1).join(', ')} and ${links[links.length - 1]}` : links[0];
  return `<p class="catch-up">Missed ${esc(held.name.split(':')[0])}, or want another look? Its slides take about ${NUMBER[mins] || mins} minute${mins === 1 ? '' : 's'} to read: ${list}.</p>`;
}

// One line for a step, and the next thing on it (v0.43, audit 42, F47): the practice task, then once it is tried
// the knowledge check, then once that is passed a toy problem, then Go further until it is opened (v0.90), then
// nothing. The line changes in place, so Today never grows. The checks and the toys load only when a leader has got
// that far, or, for the toys, where Today shows one from the start (v0.122). open: the step still needs its practice
// task or its check, as the certificate asks.
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const triedOn = (n) => /^\d{4}-\d{2}-\d{2}$/.test((store.get('practice', {}) || {})[n] || '');
// Every offer names its time, from the content files, so a leader with ten minutes can choose (v0.85, audit 83, F80).
const lower = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const toyLine = (toy) => `<p><a href="#/toys/${toy.id}">${esc(toy.label ? `${toy.label} ${toy.title}` : toy.title)}</a> A toy problem on step ${toy.move}, ${esc(lower(toy.time || 'About 5 minutes'))}.</p>`;
async function nextFor(m) {
  if (!triedOn(m.n)) {
    const task = (await loadPractice().catch(() => ({ tasks: [] }))).tasks.find((t) => t.move === m.n);
    // Done it elsewhere, or over days while a colleague tests it? The tick is one tap away (v0.154, audit 153, F134).
    return { open: true, line: `<p><a href="#/practice/move${m.n}">Try the practice task for step ${m.n}</a>, ${esc(lower((task && task.time) || 'About 15 minutes'))}. It needs a free AI account. Done it already? <a href="#/practice/move${m.n}/done">Tick it off<span class="visually-hidden"> for step ${m.n}</span></a>.</p>` };
  }
  const { checks: list, share } = await loadChecks().catch(() => ({ checks: [], share: 0.8 }));
  const check = list.find((x) => x.move === m.n);
  const mine = Array.isArray(tries()[`move${m.n}`]) ? tries()[`move${m.n}`] : [];
  const b = best(mine);
  if (check && !(b && b.score >= passMark(share, b.of))) {
    const label = `step ${m.n}`;
    return { open: true, line: `<p><a href="#/checks/move${m.n}">${mine.length ? `Try the knowledge check on ${label} again` : `Check yourself on ${label}`}, in ${NUMBER[check.questions.length] || check.questions.length} questions</a></p>` };
  }
  const { toys: play } = await toysModule().then((x) => x.loadToys()).catch(() => ({ toys: [] }));
  const toy = play.find((t) => t.move === m.n && !toyKept.of(t.id).some((x) => x.score >= passMark(share, x.of)));
  if (toy) return { open: false, line: toyLine(toy) };
  // Go further is the last thing on a step, and opens the task at that part (v0.90, audit 88, F84).
  const task = (await loadPractice().catch(() => ({ tasks: [] }))).tasks.find((t) => t.move === m.n);
  return { open: false, line: task && task.further && !furtherOpened(m.n) ? `<p><a href="#/practice/move${m.n}/further">Go further on step ${m.n}</a>, ${esc(lower(task.furtherTime || 'About 10 minutes'))}. It needs a free AI account.</p>` : '' };
}

// Before the first session, a first thing to try that needs no account: the first toy problem not yet passed
// (v0.85, audit 83, F81). It used to offer nothing, on the first look most leaders get, weeks before we meet.
// The toy problems not yet passed, in the order of the steps. The first is the warm up; the rest fill a place
// Today has left, for a leader who is ahead (v0.93).
async function toysLeft() {
  const { toys: play, share } = await toysModule().then((x) => x.loadToys()).catch(() => ({ toys: [], share: 0.8 }));
  return play.filter((t) => !toyKept.of(t.id).some((x) => x.score >= passMark(share, x.of))).map((t) => ({ n: t.move, open: false, line: toyLine(t) }));
}

// What Today offers to try (v0.84, audit 83, F79). The steps our sessions have met come first, the last session's
// before older ones, each with its next thing, until its practice task is tried and its check passed. Only then
// does Today offer the coming session's steps, and then the rest in the order of the steps (v0.90, F85). A step a
// leader started on their own comes before all of those (v0.93). Before the first session, a toy problem leads as a
// warm up, on a phone with nothing tried yet (v0.90, F83). Two lines at
// most, for a leader with ten minutes between meetings; the rest wait on the certificate screen, which lists what
// is left on every step.
const OFFERS = 2;
// With every step done and nothing left to offer, Today used to end at the certificate (v0.125, audit 123, F111).
// Now it offers ways to keep going: a toy problem to pass to a colleague, which is step 5 at work, and a case to
// read. The course overview already asks a leader further along to help at their table; this is the same help.
// The optional courses, the deepest material we point to, came third (v0.161, audit 158, F139); before, they sat
// four taps away under About the course.
const ONWARD = `<p class="follow">Would you like more? Here are three ways to keep going.</p>
  <p><a href="#/toys">Pass a toy problem to a colleague</a> who has not started, which is step 5 at work. Each one has a Pass it on button, and takes a minute to send.</p>
  <p><a href="#/examples">Read a case of AI at work</a>, and where a person checked it. Each takes a few minutes.</p>
  <p><a href="#/read/course/further">Take an optional course</a>, free and a few hours each, on the four habits behind step 3's checks, or on writing a skill.</p>`;
const stepsWords = (ms) => (ms.length === 1 ? `step ${ms[0].n}` : `steps ${ms.slice(0, -1).map((m) => m.n).join(', ')} and ${ms[ms.length - 1].n}`);
async function followThrough(g, day, s) {
  const tasks = new Set((await loadPractice().catch(() => ({ tasks: [] }))).tasks.map((t) => t.move));
  const met = [];
  for (const x of g.sessions.filter((y) => y.date && y.date <= day).reverse()) {
    for (const m of x.moves) if (tasks.has(m.n) && !met.some((y) => y.n === m.n)) met.push(m);
  }
  if (s.state === 'after') met.sort((a, b) => a.n - b.n);   // once every session is past, in the order of the steps
  const now = await Promise.all(met.map(nextFor));
  const open = met.filter((m, i) => now[i].open);
  if (open.length) {
    const shown = open.slice(0, OFFERS).sort((a, b) => a.n - b.n);
    const lead = `${s.state === 'today' ? 'After the session, let' : 'Let'}'s follow through on ${stepsWords(shown)}.`;
    const lines = shown.map((m) => now[met.indexOf(m)].line).join('');
    const more = open.length > OFFERS ? '<p><a href="#/record/certificate">See what is left on all five steps</a></p>' : '';
    return `<p class="follow">${lead}</p>${lines}${more}`;
  }
  const coming = s.state === 'before' ? s.current.moves.filter((m) => tasks.has(m.n) && !met.some((y) => y.n === m.n)) : [];
  const first = s.state === 'before' && !g.sessions.some((y) => y.date && y.date <= day);
  const busy = [...tasks].some(triedOn) || Object.values(tries()).some((x) => Array.isArray(x) && x.length);
  const fresh = first && !busy;
  const left = await toysLeft();
  const warm = first ? left[0] : null;
  // A step a leader started on their own, ahead of our sessions, comes first until it is done: before Chat 1, which
  // teaches no step, a leader who tried the step 1 task was never offered its check (v0.93).
  const started = [...tasks].filter((n) => triedOn(n) && !met.some((y) => y.n === n) && !coming.some((y) => y.n === n)).sort((a, b) => a - b);
  const own = (await Promise.all(started.map(async (n) => ({ n, ...(await nextFor({ n })) })))).filter((x) => x.open);
  const items = [...(await Promise.all(coming.map(async (m) => ({ n: m.n, ...(await nextFor(m)) })))), ...met.map((m, i) => ({ n: m.n, ...now[i] }))];
  const order = fresh ? [warm, ...items] : [...own, ...items.sort((a, b) => b.open - a.open || a.n - b.n)];
  // Before the first session, a leader who has started gets both places: the first toy problem left on each step
  // not offered yet, so each step still has one line (v0.93).
  const shown = new Set(order.filter((x) => x && x.line).map((x) => x.n));
  const spare = first && busy ? left.filter((t, i) => !shown.has(t.n) && left.findIndex((u) => u.n === t.n) === i) : [];
  const lines = [...new Set([...order, ...spare].filter(Boolean).map((x) => x.line).filter(Boolean))].slice(0, OFFERS).join('');
  const all = tasks.size && [...tasks].every(triedOn) && (await Promise.all([...tasks].map((n) => nextFor({ n })))).every((x) => !x.open);
  const lead = fresh && warm ? "<p class=\"follow\">Before we meet, let's warm up with a toy problem. It needs no account.</p>"
    : own.length ? `<p class="follow">Let's finish what we started on ${stepsWords(own.slice(0, OFFERS))}.</p>` : '';
  return `${all ? '<p>Every step is done, and thank you. <a href="#/record/certificate">Make your certificate</a></p>' : ''}${lead}${lines}${all && !lines ? ONWARD : ''}`;
}

// Start afresh, a tap from Today (v0.34), for trying the course again from the start. It asks twice before it clears anything.
const afreshLine = '<p class="aside afresh">Trying the course again from the start, or passing this phone to someone else? <a href="#/reset">Start afresh on this phone</a></p>';

function howToday() {
  return `
    <details class="how">
      <summary>How this screen works</summary>
      <p>The dates come from a text file on GitHub, which your facilitator can edit, even from a phone. When the file changes, this screen changes with it.</p>
      <p>Your group is saved in this browser; we call that saved state. Nothing about you leaves this phone.</p>
    </details>`;
}

// What the weeks between sessions ask, added up from the content's own times (v0.119, audit 118, F106), so the line
// stays true when Harman changes a time. The practice tasks and checks earn the certificate; the toy problems and Go
// further are offers. A check counts as its screen says, a minute a question and three at least. Every time is an
// about, so the sums round to five minutes. A leader deciding whether to sign up sees it where they pick a group.
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const minutesIn = (t, or) => Number((String(t || '').match(/(\d+)\s*minutes?/i) || [])[1] || or);
async function weeksAsk() {
  const [{ tasks }, { checks: list }, { toys: play }] = await Promise.all([
    loadPractice().catch(() => ({ tasks: [] })),
    loadChecks().catch(() => ({ checks: [] })),
    toysModule().then((m) => m.loadToys()).catch(() => ({ toys: [] })),
  ]);
  if (!tasks.length || !list.length) return '';
  const near = (n) => Math.round(n / 5) * 5;
  const core = near(tasks.reduce((a, t) => a + minutesIn(t.time, 15), 0) + list.reduce((a, c) => a + Math.max(3, c.questions.length), 0));
  const more = near(play.reduce((a, t) => a + minutesIn(t.time, 5), 0) + tasks.reduce((a, t) => a + (t.further ? minutesIn(t.furtherTime, 10) : 0), 0));
  const n = (k) => COUNT[k] || String(k);
  return `<p class="weeks-ask">Between sessions, the ${n(tasks.length)} practice tasks and ${n(list.length)} knowledge checks take about ${core} minutes in all, and they earn the certificate.${more ? ` The toy problems and Go further add about ${more} more, if we want them.` : ''}</p>`;
}

async function schedule() {
  const data = await loadSchedule();
  const g = data.groups[store.get('group')];
  if (!g) return pickGroup(data, true, await weeksAsk());
  const day = todayISO(PREVIEW_DATE);

  const deckLinks = await Promise.all(g.sessions.map((x) => decksFor(x)));
  const items = g.sessions.map((x, idx) => {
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
        ${deckLinks[idx].length ? `<p>Slides: ${deckLinks[idx].map((d) => `<a href="#/slides/${esc(d.code)}/1">${esc(d.meta || d.title)}</a>`).join(', ')}</p>` : ''}
        ${x.before && !past ? `<p>Before it: ${esc(x.before)}</p>` : ''}
      </li>`;
  }).join('');

  const cal = calendarState(g);
  const calCard = !cal.now.length ? '' : !cal.added
    ? `<p class="actions"><a class="button quiet" href="#/calendar">Add every session to my calendar</a></p>`
    : cal.current
      ? `<p>You added our sessions to your calendar${cal.on ? ` on ${esc(formatDate(cal.on))}` : ''}. <a href="#/calendar">Add them again, or to another calendar</a></p>`
      : `<p>${esc(changeLine(cal))} <a href="#/calendar">Update your calendar</a></p>`;

  return `
    ${data.provisional ? '<p class="tag">Dates to be confirmed</p>' : ''}
    <p class="eyebrow">${esc(g.name)}</p>
    <h1>Every session</h1>
    <p>${esc(g.format)}</p>
    ${await weeksAsk()}
    ${calCard}
    <ol class="sessions">${items}</ol>
    <p><a class="button quiet" href="#/group">Change your group</a></p>
    <p><a class="button" href="#/today">Back to today</a></p>`;
}

async function group() {
  return pickGroup(await loadSchedule(), false, await weeksAsk());
}

function pickGroup(data, first, asks = '') {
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

  // Someone who is not on the course, such as a colleague a leader passed a task to, gets a way in (v0.92).
  return `
    <h1>${first ? 'Which group are you in?' : 'Change your group'}</h1>
    <p>Your facilitator will let you know, and you can change it later from the menu.</p>
    ${asks}
    <form id="group-form" novalidate>
      <fieldset>
        <legend class="visually-hidden">Groups</legend>
        ${options}
      </fieldset>
      <p id="group-error" class="error" role="alert"></p>
      <button class="button" type="submit">Save my group</button>
    </form>
    ${first ? `
      <p class="aside">Not on the course? You are welcome to try our practice tasks and toy problems all the same.</p>
      <p class="actions"><a class="button quiet" href="#/practice">Practice tasks</a> <a class="button quiet" href="#/toys">Toy problems</a></p>` : ''}
    <details class="how">
      <summary>How this screen works</summary>
      <p>Your choice is saved in this phone's browser rather than on a server. We call this saved state: the page remembers your group without knowing who you are, and if you clear the browser, it forgets.</p>
    </details>`;
}

async function menu() {
  const data = await loadSchedule().catch(() => null);
  const g = data && data.groups[store.get('group')];
  return `
    <h1>Find what you need</h1>
    <nav aria-label="Course">
      <h2 class="menu-group">Our sessions</h2>
      <ul class="menu">
        <li><a href="#/today"><span class="menu-name">Today</span><span class="menu-meta">What to do now, and next</span></a></li>
        <li><a href="#/schedule"><span class="menu-name">Every session</span><span class="menu-meta">All the dates, and a calendar file</span></a></li>
        <li><a href="#/live"><span class="menu-name">Live session</span><span class="menu-meta">Join with the code on the screen</span></a></li>
        <li><a href="#/slides"><span class="menu-name">Session slides</span><span class="menu-meta">Follow along at your own pace</span></a></li>
        <li><a href="#/practice"><span class="menu-name">Practice tasks</span><span class="menu-meta">A 15 minute task for each step</span></a></li>
        <li><a href="#/checks"><span class="menu-name">Knowledge checks</span><span class="menu-meta">Five questions for each step, and every score</span></a></li>
        <li><a href="#/toys"><span class="menu-name">Toy problems</span><span class="menu-meta">Sort, spot and score, on made up material</span></a></li>
        <li><a href="#/group"><span class="menu-name">Your group</span><span class="menu-meta">${g ? `You are in the ${esc(g.name.toLowerCase())}` : 'Pick the group you are in'}</span></a></li>
      </ul>
      <h2 class="menu-group">Yours, on this phone</h2>
      <p class="menu-note">These stay on this phone, and only you see them.</p>
      <ul class="menu">
        <li><a href="#/journal"><span class="menu-name">Journal</span><span class="menu-meta">Private notes and learning logs</span></a></li>
        <li><a href="#/plans"><span class="menu-name">Your plans</span><span class="menu-meta">Your 30, 60 and 90 day goals</span></a></li>
        <li><a href="#/showcase"><span class="menu-name">Your showcase</span><span class="menu-meta">Your card for day 30 and day 90</span></a></li>
        <li><a href="#/record"><span class="menu-name">Your record</span><span class="menu-meta">Everything you have done, with dates</span></a></li>
        <li><a href="#/keep"><span class="menu-name">Keep your work safe</span><span class="menu-meta">A backup, or a switch to a new phone</span></a></li>
        <li><a href="#/reset"><span class="menu-name">Start afresh</span><span class="menu-meta">Clear this phone and begin again</span></a></li>
      </ul>
      <h2 class="menu-group">About the course</h2>
      <ul class="menu">
        <li><a href="#/course"><span class="menu-name">Course</span><span class="menu-meta">What it is, and where your data goes</span></a></li>
        <li><a href="#/map"><span class="menu-name">The course at a glance</span><span class="menu-meta">Every session, day and step, drawn on one page</span></a></li>
        <li><a href="#/minds"><span class="menu-name">Mind maps</span><span class="menu-meta">Each step's ideas, drawn around its question</span></a></li>
        <li><a href="#/examples"><span class="menu-name">Examples</span><span class="menu-meta">AI at work, and who checks it</span></a></li>
        <li><a href="#/updates"><span class="menu-name">What has changed lately</span><span class="menu-meta">News from MOE and the AI companies, dated</span></a></li>
        <li><a href="#/diagrams"><span class="menu-name">How it fits together</span><span class="menu-meta">Pictures we tap through, a part at a time</span></a></li>
      </ul>
    </nav>
    <details class="how">
      <summary>Coming to this app</summary>
      <ul class="soon">
        <li><span class="menu-name">Notes</span> Worked examples from school, sorted by step and by the job they help with</li>
        <li><span class="menu-name">Exchange</span> Builds, prompts and questions from your cohort</li>
        <li><span class="menu-name">Showcase gallery</span> Finished builds from across the cohort, once we can share them</li>
        <li><span class="menu-name">Sign up</span> Forms for sessions, kept on government systems</li>
      </ul>
    </details>`;
}

// ---------- content screens ----------

const draftTag = (fields) => (/provisional/i.test(fields.status || '') ? '<p class="tag">Draft</p>' : '');

async function course() {
  const page = renderMd(await text('content/course/index.md'), 'course');
  return `
    ${draftTag(page.fields)}
    <h1>${inline(page.title || 'The course')}</h1>
    <div class="prose">${page.html}</div>
    <p><a class="button" href="#/today">Back to today</a></p>`;
}

async function moves() {
  const [src, data, ex, play, pics, news] = await Promise.all([text('content/moves.md'), loadSchedule(), loadExamples().catch(() => ({ list: [] })), toysModule().then((m) => m.loadToys()).catch(() => ({ toys: [] })), diagramsModule().then((m) => m.loadDiagrams()).catch(() => ({ list: [] })), updatesModule().then((m) => m.loadUpdates()).catch(() => ({ list: [] }))]);
  const intro = renderMd(sections(src).intro, '');
  const exCount = (n) => ex.list.filter((x) => x.move === n).length;
  const upCount = (n) => news.list.filter((x) => x.move === n).length;
  const cards = Object.values(data.moves).sort((a, b) => a.n - b.n).map((m) => `
    <li class="move-card">
      <p class="move-label"><span class="move">${esc(moveLabel(m))}</span>${m.byDay ? ` <span class="by-day">Goal by day ${esc(m.byDay)}</span>` : ''}</p>
      <h2>${esc(m.question)}</h2>
      ${m.covers ? `<p>${inline(m.covers)}</p>` : ''}
      ${exCount(m.n) ? `<p><a href="#/examples/move${m.n}">See ${exCount(m.n)} example${exCount(m.n) > 1 ? 's' : ''} for this step</a></p>` : ''}
      ${upCount(m.n) ? `<p><a href="#/updates/move${m.n}">See ${upCount(m.n)} recent change${upCount(m.n) > 1 ? 's' : ''} for this step</a></p>` : ''}
      <p><a href="#/checks/move${m.n}">Check yourself on this step<span class="visually-hidden">, step ${m.n}</span></a></p>
      <p><a href="#/minds/move${m.n}">See this step as a mind map<span class="visually-hidden">, step ${m.n}</span></a></p>
      ${play.toys.filter((t) => t.move === m.n).map((t) => `<p><a href="#/toys/${t.id}">${esc(t.label ? `${t.label} ${t.title}` : t.title)}</a> A toy problem, about five minutes.</p>`).join('')}
      ${pics.list.filter((d) => d.move === m.n).map((d) => `<p><a href="#/diagrams/${d.id}">${esc(d.title)}</a> A picture, a part at a time.</p>`).join('')}
    </li>`).join('');
  return `
    ${draftTag(intro.fields)}
    <h1>${inline(intro.title || 'The five steps')}</h1>
    <div class="prose">${intro.html}</div>
    <ol class="moves">${cards}</ol>
    ${await hubNav('#/moves')}`;
}

async function read(rest, c) {
  const path = safePath(rest || '');
  if (!path) return notFound();
  const sheet = path.match(/^runsheet(?:\/([a-z0-9]+))?$/);   // the run sheet opens at the session in hand (v0.38)
  if (sheet) return `${await runsheet(sheet[1], c)}${await hubNav('#/read/runsheet')}`;
  const dir = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
  const page = renderMd(await text(`content/${path}.md`), dir);
  return `
    ${draftTag(page.fields)}
    <h1>${inline(page.title || 'Untitled')}</h1>
    <div class="prose">${page.html}</div>
    ${await hubNav(`#/read/${path}`)}`;
}

// content/examples.md, read in examples.js (v0.124), which loads only on the screens that show the cases.
const loadExamples = () => examplesModule().then((m) => m.loadExamples());

async function examples(rest) {
  const [{ intro, list }, data] = await Promise.all([loadExamples(), loadSchedule()]);
  const only = Number((rest || '').match(/^move(\d)$/)?.[1]) || 0;
  const shown = list.filter((x) => !only || x.move === only).sort((a, b) => a.move - b.move);
  const m = only && data.moves[only];

  const filters = [0, ...Object.keys(data.moves).map(Number)].map((n) => {
    const label = n ? moveLabel(data.moves[n]) : 'All';
    const count = n ? list.filter((x) => x.move === n).length : list.length;
    const href = n ? `#/examples/move${n}` : '#/examples';
    return `<li><a class="chip" href="${href}"${n === only ? ' aria-current="page"' : ''}>${esc(label)} <span class="count">${count}</span></a></li>`;
  }).join('');

  const cards = shown.map((x) => {
    const mv = data.moves[x.move];
    const line = (label, value) => (value ? `<p><span class="field">${label}</span> ${inline(value)}</p>` : '');
    return `
      <li class="example">
        <p class="example-tags">${mv ? `<span class="move">${esc(moveLabel(mv))}</span>` : ''} ${esc([x.kind, x.sector].filter(Boolean).join(', '))}</p>
        <h2>${inline(x.title)}</h2>
        ${x.organisation ? `<p class="example-org">${inline(x.organisation)}</p>` : ''}
        ${line('Where the human checks:', x['human checks'])}
        <details>
          <summary>The whole case</summary>
          ${line('What the agent does:', x['agent does'])}
          ${line('What went wrong:', x['went wrong'])}
          ${line('Like school work because:', x['like school work'])}
          ${line('Sources:', x.sources)}
          ${x.checked ? `<p class="checked">Checked ${esc(x.checked)}</p>` : ''}
        </details>
      </li>`;
  }).join('');

  return `
    ${draftTag(intro.fields)}
    <h1>${only && m ? `Examples for ${esc(moveLabel(m))}` : inline(intro.title || 'Examples')}</h1>
    ${only && m ? `<p class="lede">${esc(m.question)}</p>` : `<div class="prose">${intro.html}</div>`}
    <nav aria-label="Filter by step"><ul class="chips">${filters}</ul></nav>
    ${shown.length ? `<ol class="examples">${cards}</ol>` : '<p>We have no examples for this step yet. Try another step, or see them all.</p>'}
    <p class="actions"><a class="button quiet" href="#/moves">The five steps</a> <a class="button" href="#/today">Back to today</a></p>`;
}

// The next page in the course list, and the way back: every page ends on a next step.
async function hubNav(here) {
  const hub = await text('content/course/index.md').catch(() => '');
  const items = [...hub.matchAll(/^\s*[-*]\s+\[([^\]]+)\]\(([^)\s]+)\)/gm)].map(([, label, url]) => {
    const html = inline(`[x](${url})`, 'course');
    return { label, href: (html.match(/href="([^"]+)"/) || [])[1] || '' };
  });
  const i = items.findIndex((it) => it.href === here);
  const next = i >= 0 ? items[i + 1] : null;
  return `
    <p class="actions">
      ${next ? `<a class="button" href="${next.href}">Next: ${esc(next.label)}</a>` : ''}
      <a class="button ${next ? 'quiet' : ''}" href="#/course">Back to the course</a>
    </p>`;
}

function notFound() {
  return `
    <h1>That page is not here</h1>
    <p>The link may be old, or mistyped. Let's start again from today.</p>
    <p><a class="button" href="#/today">Go to today</a></p>`;
}

function failed() {
  return `
    <h1>We could not load the course</h1>
    <p>Please check your connection, then try again.</p>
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
      if (name === 'today' || name === 'schedule' || name === 'calendar') render();
      else location.hash = '#/today';
    });
  }
}

// Only #/ hashes are routes; others (like the skip link's #main) are left to the browser.
window.addEventListener('hashchange', () => { if (!location.hash || location.hash.startsWith('#/')) render(); });
render();
