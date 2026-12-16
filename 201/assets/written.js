// 201: what a leader writes in their 30, 60 and 90 day plans and their showcase cards, as saved on this phone, and
// checked field by field (v0.143). Today's backup line, Keep your work safe and Your record read these, so Today
// loads this small file, and the plans and showcase screens load only when they are opened.

import { store } from './store.js';

const DAYS = ['30', '60', '90'];

// ---------- the 30, 60 and 90 day plans ----------

const PLANS = 'plans';
const STEPS = 3;
export const PLAN_STATUS = { none: 'Not started', going: 'Under way', done: 'Done' };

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
    out[day] = { goal, steps, status: Object.hasOwn(PLAN_STATUS, p.status) ? p.status : 'none', updated: String(p.updated || '').slice(0, 40) };
  }
  return out;
}

export const savedPlans = () => cleanPlans(store.get(PLANS, {}));
export const savePlans = (plans) => store.set(PLANS, cleanPlans(plans));

// ---------- the showcase cards ----------

const CARDS = 'showcase';
export const MAX_TEXT = 4000;

// A link we will show and put in a QR code: http or https only, nothing that could run as script.
export function goodLink(u) {
  const s = String(u || '').trim();
  if (!s || s.length > 500 || !/^https?:\/\/[^\s<>"'`]+$/i.test(s)) return false;
  try {
    const x = new URL(s);
    return x.protocol === 'https:' || x.protocol === 'http:';
  } catch {
    return false;
  }
}

// Cards as saved, checked field by field. The journal's backup and restore use this too.
export function cleanShowcase(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const day of DAYS) {
    const c = raw[day];
    if (!c || typeof c !== 'object' || Array.isArray(c)) continue;
    const answers = (Array.isArray(c.answers) ? c.answers : []).slice(0, 12)
      .map((a) => ({ prompt: String((a && a.prompt) || '').trim().slice(0, 400), text: String((a && a.text) || '').trim().slice(0, MAX_TEXT) }));
    const link = goodLink(c.link) ? String(c.link).trim() : '';
    if (!answers.some((a) => a.text) && !link) continue;
    out[day] = { answers, link, updated: String(c.updated || '').slice(0, 40) };
  }
  return out;
}

export const savedShowcase = () => cleanShowcase(store.get(CARDS, {}));
export const saveShowcase = (all) => store.set(CARDS, cleanShowcase(all));
