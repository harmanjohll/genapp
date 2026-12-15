// The 30, 60 and 90 day plans: private, kept on this phone (store.js), like the journal.
// The stages, their aims and their prompts come from content/plans.md.
// Screens: #/plans (all three stages), #/plans/<30|60|90> (set or edit one).

import { store } from './store.js';
import { esc, inline, render as renderMd, sections, fields } from './md.js';
import { loadSchedule, formatDate, text, showcaseDates } from './schedule.js';
import { loadShowcase } from './showcase.js';

const KEY = 'plans';
const DAYS = ['30', '60', '90'];
const STEPS = 3;
const STATUS = { none: 'Not started', going: 'Under way', done: 'Done' };
// A plan's actions are saved as steps; a leader reads actions, since a step is one of the five (v0.72).
const ORDINAL = ['First action', 'Second action', 'Third action'];

export async function loadStages() {
  const doc = sections(await text('content/plans.md'));
  const intro = renderMd(doc.intro, '');
  const stages = doc.list.map((sec) => {
    const day = (sec.title.match(/\b(30|60|90)\b/) || [])[1];
    const f = fields(sec.body);
    return day ? { day, title: sec.title, aim: f.aim || '', prompt: f.prompt || 'What is your goal for this stage?' } : null;
  }).filter(Boolean);
  return { intro, stages };
}

// Plans as saved, checked field by field. The journal's restore uses this too.
export function cleanPlans(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const day of DAYS) {
    const p = raw[day];
    if (!p || typeof p !== 'object' || Array.isArray(p)) continue;
    const steps = (Array.isArray(p.steps) ? p.steps : []).slice(0, STEPS)
      .map((s) => ({ text: String((s && s.text) || '').trim().slice(0, 500), done: !!(s && s.done === true) }))
      .filter((s) => s.text);
    const goal = String(p.goal || '').trim().slice(0, 2000);
    if (!goal && !steps.length) continue;
    out[day] = { goal, steps, status: Object.hasOwn(STATUS, p.status) ? p.status : 'none', updated: String(p.updated || '').slice(0, 40) };
  }
  return out;
}

export const savedPlans = () => cleanPlans(store.get(KEY, {}));
const savePlans = (plans) => store.set(KEY, cleanPlans(plans));

// A showcase in the leader's group named "day 30" or "day 90" gives that stage a date.
async function groupShowcaseDates() {
  const data = await loadSchedule().catch(() => null);
  const g = data && data.groups[store.get('group')];
  return showcaseDates(g ? g.sessions : []);
}

const draftTag = (f) => (/provisional/i.test(f.status || '') ? '<p class="tag">Draft</p>' : '');
const stepCount = (p) => `${p.steps.filter((s) => s.done).length} of ${p.steps.length} done`;

export async function plans(rest) {
  const { intro, stages } = await loadStages();
  if (rest) {
    const stage = stages.find((s) => s.day === rest);
    if (!stage) {
      return `
        <h1>That plan is not here</h1>
        <p>We plan for day 30, day 60 and day 90. Let's go back to all three.</p>
        <p><a class="button" href="#/plans">Your plans</a></p>`;
    }
    return editView(stage, savedPlans()[stage.day]);
  }

  const mine = savedPlans();
  const dates = await groupShowcaseDates();
  const cards = new Set((await loadShowcase().catch(() => ({ stages: [] }))).stages.map((st) => st.day));
  const items = stages.map((s) => {
    const p = mine[s.day];
    return `
      <li class="card plan">
        <h2 id="plan-${s.day}">${esc(s.title)}${p ? ` <span class="pill${p.status === 'done' ? ' now' : ''}">${STATUS[p.status]}</span>` : ''}</h2>
        ${dates[s.day] ? `<p class="plan-date">Showcase on ${esc(formatDate(dates[s.day]))}</p>` : ''}
        <p><span class="field">The course aim:</span> ${inline(s.aim)}</p>
        ${p && p.goal ? `<p><span class="field">Your goal:</span> ${esc(p.goal)}</p>` : '<p>You have not set a goal for this stage yet.</p>'}
        ${p && p.steps.length ? `
          <fieldset class="steps">
            <legend class="field">Your actions, <span data-count="${s.day}">${stepCount(p)}</span></legend>
            ${p.steps.map((st, i) => `
              <label class="choice">
                <input type="checkbox" data-step="${s.day}/${i}"${st.done ? ' checked' : ''}>
                <span class="choice-name">${esc(st.text)}</span>
              </label>`).join('')}
          </fieldset>` : ''}
        <p class="actions"><a class="button quiet" href="#/plans/${s.day}">${p ? 'Edit this plan' : 'Set your goal'}<span class="visually-hidden">, ${esc(s.title.toLowerCase())}</span></a></p>
        ${cards.has(s.day) ? `<p><a href="#/showcase/${s.day}">Get your showcase card ready for day ${s.day}</a></p>` : ''}
      </li>`;
  }).join('');

  return `
    ${draftTag(intro.fields)}
    <h1>${inline(intro.title || 'Your plans')}</h1>
    <div class="prose">${intro.html}</div>
    <p class="private">Private, and saved on this phone only. A backup of your journal keeps your plans too.</p>
    <ol class="plans">${items}</ol>
    <p class="status" role="status" id="plans-status"></p>
    <p class="actions"><a class="button" href="#/today">Back to today</a> <a class="button quiet" href="#/journal">Back up from your journal</a></p>`;
}

function editView(stage, p) {
  const status = p ? p.status : 'none';
  return `
    <p class="eyebrow">Your plan</p>
    <h1>${esc(stage.title)}</h1>
    <p><span class="field">The course aim:</span> ${inline(stage.aim)}</p>
    <form id="plan-form" data-day="${stage.day}" novalidate>
      <label class="field-label" for="p-goal">${esc(stage.prompt)}</label>
      <textarea id="p-goal" name="goal" rows="3">${esc(p ? p.goal : '')}</textarea>
      <fieldset>
        <legend class="field-label">Up to three actions to get there</legend>
        ${ORDINAL.map((label, i) => `
          <label class="field-label" for="p-s${i}">${label}</label>
          <input type="text" id="p-s${i}" name="s${i}" value="${esc(p && p.steps[i] ? p.steps[i].text : '')}">`).join('')}
      </fieldset>
      <fieldset>
        <legend class="field-label">How is it going?</legend>
        ${Object.entries(STATUS).map(([code, label]) => `
          <label class="choice">
            <input type="radio" name="status" value="${code}"${code === status ? ' checked' : ''}>
            <span class="choice-name">${label}</span>
          </label>`).join('')}
      </fieldset>
      <p class="private">Keep it about your own work. No student or staff names.</p>
      <p id="plan-error" class="error" role="alert"></p>
      <p class="actions"><button class="button" type="submit">Save this plan</button> <a class="button quiet" href="#/plans">Back to your plans</a></p>
    </form>`;
}

export function wirePlans(main) {
  const form = main.querySelector('#plan-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const day = form.dataset.day;
      const all = savedPlans();
      const before = all[day];
      const goal = form.elements.goal.value.trim();
      const steps = [0, 1, 2].map((i) => {
        const t = form.elements[`s${i}`].value.trim();
        const was = before && before.steps.find((s) => s.text === t);
        return { text: t, done: !!(was && was.done) };
      }).filter((s) => s.text);
      if (!goal && !steps.length) {
        if (before) {
          delete all[day];
          savePlans(all);
          location.hash = '#/plans';
          return;
        }
        main.querySelector('#plan-error').textContent = 'Write your goal first; a line will do.';
        form.elements.goal.focus();
        return;
      }
      const status = (form.querySelector('input[name=status]:checked') || {}).value || 'none';
      all[day] = { goal, steps, status, updated: new Date().toISOString() };
      savePlans(all);
      location.hash = '#/plans';
    });
  }

  for (const box of main.querySelectorAll('[data-step]')) {
    box.addEventListener('change', () => {
      const [day, i] = box.dataset.step.split('/');
      const all = savedPlans();
      const p = all[day];
      if (!p || !p.steps[i]) return;
      p.steps[i].done = box.checked;
      p.updated = new Date().toISOString();
      savePlans(all);
      const count = main.querySelector(`[data-count="${day}"]`);
      if (count) count.textContent = stepCount(p);
      const st = main.querySelector('#plans-status');
      if (st) st.textContent = box.checked ? 'Well done. Saved on this phone.' : 'Saved on this phone.';
    });
  }
}
