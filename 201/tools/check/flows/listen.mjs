// The screen reader guide in docs/screen_reader.md (v0.78, audit 73, F12): every screen it names opens at the
// heading it says we hear first, and every line it says we hear next is one the app says, word for word.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP, pass, fail, walk } from '../lib.mjs';
import { newContext, openScreen } from '../env.mjs';

export async function listenFlow() {
  const problems = [];
  const src = readFileSync(join(APP, 'docs/screen_reader.md'), 'utf8').replace(/\r/g, '');
  const screens = src.split(/^### /m).slice(1).map((sec) => ({
    title: sec.split('\n')[0].trim(),
    open: sec.match(/^Open: `(#\/[^`]*)`(.*)$/m),
    first: (sec.match(/^You hear first: "([^"]+)"$/m) || [])[1],
    then: [...sec.matchAll(/^Then you hear: "([^"]+)"$/gm)].map((m) => m[1]),
  }));
  if (screens.length < 10) problems.push(`the guide names ${screens.length} screens under ### headings; it should name ten or more`);
  // What the app can say: its code and its content, with quotes written the way the code writes them.
  const said = [...walk(join(APP, 'assets'), '.js'), ...walk(join(APP, 'content'), '.md')].map((f) => readFileSync(f, 'utf8')).join('\n').replace(/\\'/g, "'");
  for (const s of screens) {
    if (!s.open) problems.push(`${s.title}: no line that starts Open: with an address in backticks`);
    for (const t of s.then) if (!said.includes(t)) problems.push(`${s.title}: the guide says we hear "${t}", and the app never says it`);
  }
  // A screen reader starts where the app puts the focus: on the heading, once we move from one screen to the next,
  // or on the part an address names, such as a task's Go further (v0.96), whose summary then names the task.
  let heard = 0;
  for (const s of screens.filter((x) => x.open && x.first)) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    if (!/new to the app/.test(s.open[2])) await ctx.addInitScript(() => { if (!localStorage.getItem('201:group')) localStorage.setItem('201:group', JSON.stringify('chats')); });
    const p = await ctx.newPage();
    try {
      await openScreen(p, '#/course');   // the first screen keeps the focus at the top; the next one moves it
      await openScreen(p, s.open[1]);
      const got = await p.evaluate(() => {
        const a = document.activeElement;
        return a && (a.tagName === 'H1' || a.tagName === 'SUMMARY') ? a.textContent.replace(/\s+/g, ' ').trim() : `the focus on ${a ? a.tagName.toLowerCase() : 'nothing'}`;
      });
      if (got !== s.first) problems.push(`${s.title}: ${s.open[1]} opens at "${got}"; the guide says we hear "${s.first}" first`);
      else heard++;
    } catch (e) {
      problems.push(`${s.title}: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  if (problems.length) fail('flow     the screen reader guide says what we hear', problems);
  else pass(`flow     the screen reader guide says what we hear: ${heard} screens open where the guide says we start`);
}
