// The page's security policy blocks what it should.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, pass, fail } from '../lib.mjs';
import { newContext, openScreen } from '../env.mjs';

// ---------- the security policy ----------

export async function policyCheck() {
  const problems = [];
  const html = readFileSync(join(APP, 'index.html'), 'utf8');
  const policy = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  const { RELAY } = await import(pathToFileURL(join(APP, 'assets/sync.js')).href);
  const want = ["script-src 'self'", "style-src 'self'", "object-src 'none'", new URL(RELAY).origin];
  for (const w of want) if (!policy.includes(w)) problems.push(`the policy lacks ${w}`);
  if (/unsafe/.test(policy)) problems.push('the policy allows something unsafe');

  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  try {
    const p = await ctx.newPage();
    await openScreen(p, `#/today`);
    const got = await p.evaluate(async () => {
      const seen = [];
      window.addEventListener('securitypolicyviolation', (e) => seen.push(e.effectiveDirective || e.violatedDirective), true);
      const s = document.createElement('script');
      s.textContent = 'window.__ran = 1';
      document.body.append(s);
      const d = document.createElement('div');
      d.setAttribute('style', 'color: red');
      document.body.append(d);
      try { new WebSocket('wss://example.com/'); } catch { seen.push('connect-src'); }
      await new Promise((r) => setTimeout(r, 400));
      return { ran: Boolean(window.__ran), seen };
    });
    if (got.ran) problems.push('an inline script ran');
    for (const d of ['script-src', 'style-src', 'connect-src']) {
      if (!got.seen.some((x) => x.startsWith(d))) problems.push(`nothing was blocked under ${d}; saw ${got.seen.join(', ') || 'nothing'}`);
    }
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('policy   inline scripts, inline styles and unknown hosts are blocked', problems);
  else pass('policy   inline scripts, inline styles and unknown hosts are blocked');
}
