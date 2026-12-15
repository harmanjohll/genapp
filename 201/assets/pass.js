// Pass a task on (v0.91, audit 88, F87). Step 5 asks us to help a colleague, so a practice task and a toy problem
// each end with a button that opens the phone's share sheet, or copies the link where there is no sheet. It carries
// the screen's address only: no preview date, no group, and nothing we wrote or scored. The address is the site's
// own, so a colleague opens the same public page, and picks their own group.

import { esc } from './md.js';
import { store } from './store.js';

// The other end (v0.92): a colleague who opens a passed on link has no group, so the screen says where it comes
// from, and Today's group question offers a way to try things without one.
export const newHere = (what) => (store.get('group') ? '' : `<p class="new-here">New here? This ${what} comes from our course for school leaders on AI, and anyone is welcome to try it. <a href="#/course">About the course</a></p>`);

export const passOn = (what, hash) => `
    <p class="pass-on" data-pass="${esc(hash)}">Know a colleague who would like to try this? <button class="button quiet" type="button">Pass this ${what} on</button></p>
    <p class="pass-note status" role="status"></p>`;

export function wirePass(main) {
  const row = main.querySelector('[data-pass]');
  const b = row?.querySelector('button');
  if (!b) return;
  const box = row.nextElementSibling;
  b.addEventListener('click', async () => {
    const url = `${location.origin}${location.pathname}${row.dataset.pass}`;
    const title = main.querySelector('h1')?.textContent.trim() || document.title;
    const data = { title, text: title, url };
    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        box.textContent = 'Passed on, and thank you.';
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;   // the sheet was closed; nothing to say
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      b.textContent = 'Link copied';
      box.textContent = 'Copied the link. Paste it in a message to a colleague.';
    } catch {
      box.textContent = `This browser would not let us copy. The link is ${url}`;
    }
  });
}
