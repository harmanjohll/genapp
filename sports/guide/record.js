/* Records the "How to use" clips. Captions come from clips.js, so the video and the written steps match.
   Needs Node, Playwright with Chromium, and ffmpeg.
   Run from the repository root:  node sports/guide/record.js            (every clip)
                                  node sports/guide/record.js roster     (one clip, by id)
   Writes sports/guide/<id>.mp4 and <id>.jpg (the poster). */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const HERE = __dirname;
const APP = 'file://' + path.resolve(HERE, '..', 'index.html');
const W = 1280, H = 800;
global.window = {}; require('./clips.js'); const CLIPS = global.window.CLIPS;

/* ---------- overlay drawn on top of the app while recording: pointer, caption, title card ---------- */
function overlay() {
  const css = `
    #g-cur{position:fixed;left:640px;top:420px;width:26px;height:26px;z-index:2147483646;pointer-events:none;transition:left .65s cubic-bezier(.25,.8,.25,1),top .65s cubic-bezier(.25,.8,.25,1);filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
    #g-ring{position:fixed;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:99px;border:3px solid #f2a600;z-index:2147483645;pointer-events:none;opacity:0;transform:scale(.3)}
    #g-ring.on{animation:gring .5s ease-out}
    @keyframes gring{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.4)}}
    #g-cap{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);max-width:1060px;width:max-content;z-index:2147483644;pointer-events:none;display:flex;gap:12px;align-items:center;background:rgba(28,30,22,.9);color:#fbf8ef;font:600 19px/1.4 "DM Sans",system-ui,sans-serif;padding:13px 20px 13px 14px;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);opacity:0;transition:opacity .3s}
    #g-cap.on{opacity:1}
    #g-cap b{flex:none;background:#c3e16a;color:#1b1e12;border-radius:99px;min-width:30px;height:30px;display:grid;place-items:center;font-size:15px}
    #g-title{position:fixed;inset:0;z-index:2147483647;background:#4f5f25;color:#fbf8ef;display:flex;flex-direction:column;justify-content:center;padding:0 120px;transition:opacity .5s}
    #g-title small{font:600 18px "DM Sans",system-ui,sans-serif;opacity:.75;margin-bottom:14px}
    #g-title h1{font:600 54px/1.1 "Fraunces",Georgia,serif;margin:0 0 16px}
    #g-title p{font:400 22px/1.45 "DM Sans",system-ui,sans-serif;max-width:820px;opacity:.9;margin:0}
    #g-title.off{opacity:0;pointer-events:none}`;
  window.__g = {
    ensure() {
      if (document.getElementById('g-cur')) return;
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      document.body.insertAdjacentHTML('beforeend', `<div id="g-title"></div><div id="g-cap"><b></b><span></span></div><div id="g-ring"></div>
        <svg id="g-cur" viewBox="0 0 24 24"><path d="M4 2.5l15 9.2-6.6 1.3 3.9 7.4-2.6 1.3-3.9-7.4L5.3 19z" fill="#141922" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`);
    },
    title(kicker, t, sub) { this.ensure(); const el = document.getElementById('g-title'); el.innerHTML = `<small>${kicker}</small><h1>${t}</h1><p>${sub}</p>`; el.classList.remove('off'); },
    untitle() { document.getElementById('g-title').classList.add('off'); },
    say(n, text) { this.ensure(); const c = document.getElementById('g-cap'); c.querySelector('b').textContent = n; c.querySelector('span').textContent = text; c.classList.add('on'); },
    quiet() { document.getElementById('g-cap').classList.remove('on'); },
    move(x, y) { this.ensure(); const c = document.getElementById('g-cur'); c.style.left = (x - 4) + 'px'; c.style.top = (y - 2) + 'px'; },
    tap(x, y) { const r = document.getElementById('g-ring'); r.style.left = x + 'px'; r.style.top = y + 'px'; r.classList.remove('on'); void r.offsetWidth; r.classList.add('on'); },
  };
  document.addEventListener('DOMContentLoaded', () => window.__g.ensure());
}

/* ---------- helpers ---------- */
function helpers(p, clip) {
  const wait = ms => p.waitForTimeout(ms);
  const loc = (s, nth = 0) => typeof s === 'string' ? p.locator(s).nth(nth) : s;
  async function at(s, { nth = 0, pos } = {}) {
    const l = loc(s, nth); await l.scrollIntoViewIfNeeded(); await wait(150);
    const b = await l.boundingBox();
    const x = b.x + (pos ? pos.x : b.width / 2), y = b.y + (pos ? pos.y : b.height / 2);
    await p.evaluate(([x, y]) => window.__g.move(x, y), [x, y]); await wait(750);
    return { l, x, y };
  }
  async function click(s, opts = {}) { const { l, x, y } = await at(s, opts); await p.evaluate(([x, y]) => window.__g.tap(x, y), [x, y]); await l.click(opts.pos ? { position: opts.pos } : {}); await wait(opts.after ?? 650); }
  async function type(s, text, opts = {}) { await click(s, { ...opts, after: 200 }); await loc(s, opts.nth).fill(''); await loc(s, opts.nth).pressSequentially(text, { delay: opts.delay ?? 38 }); await wait(400); }
  async function drag(src, dst) {
    const a = await at(src); await p.evaluate(([x, y]) => window.__g.tap(x, y), [a.x, a.y]); await wait(200);
    const b = (typeof dst === 'string' ? p.locator(dst).first() : dst); const bb = await b.boundingBox();
    await p.evaluate(([x, y]) => window.__g.move(x, y), [bb.x + bb.width / 2, bb.y + 60]); await wait(750);
    await loc(src).dragTo(b, { targetPosition: { x: bb.width / 2, y: 60 } }); await wait(900);
  }
  async function pick(s, value, opts = {}) { await at(s, opts); await loc(s, opts.nth).selectOption(value); await wait(opts.after ?? 900); }
  async function say(i, extra = 0) { await p.evaluate(([n, t]) => window.__g.say(n, t), [i + 1, clip.steps[i]]); await wait(Math.max(1700, clip.steps[i].length * 34) + extra); }
  async function scrollTo(s, block = 'start') { await p.evaluate(([s, block]) => { const el = typeof s === 'number' ? null : document.querySelector(s); if (el) el.scrollIntoView({ behavior: 'smooth', block }); else window.scrollTo({ top: s, behavior: 'smooth' }); }, [s, block]); await wait(1100); }
  async function go(hash) { await p.evaluate(h => { location.hash = h; }, hash); await wait(700); }
  return { wait, at, click, type, pick, say, scrollTo, go, drag };
}

/* ---------- the clips: actions only; words live in clips.js ---------- */
const SCRIPTS = {
  async 'getting-around'(p, h) {
    await h.say(0); for (let i = 0; i < 4; i++) await h.at('.tile', { nth: i });
    await h.say(1); await h.at('.card .li', { nth: 0 }); await h.at('.card .li', { nth: 1 }); await h.wait(600);
    await h.say(2); await h.click('span.ev[data-act=session]', { nth: 0 }); await h.wait(2200); await h.click('#drawer .x');
    await h.say(3); await h.scrollTo('.grid.g3.mt'); await h.wait(1500); await h.scrollTo(99999); await h.wait(1500); await h.scrollTo(0);
    await h.say(4); await h.pick('[data-change=role]', { index: 1 }, { after: 2600 }); await h.go('#/calendar'); await h.wait(1600); await h.pick('[data-change=role]', 'admin', { after: 900 }); await h.go('#/dashboard');
    await h.say(5); for (const i of [1, 2, 3, 4, 5]) await h.at('.nav a', { nth: i });
    await h.wait(800);
  },
  async roster(p, h) {
    await h.go('#/roster');
    await h.say(0); await h.pick('[data-change=roster-f][data-k=sport]', 'wp'); await h.pick('[data-change=roster-f][data-k=school]', 'ags', { after: 1400 });
    await h.pick('[data-change=roster-f][data-k=school]', ''); await h.pick('[data-change=roster-f][data-k=sport]', '', { after: 500 });
    await h.say(1); await h.click('tr.click', { nth: 2 }); await h.wait(1200); await p.evaluate(() => document.querySelector('.drawer-b').scrollTo({ top: 400, behavior: 'smooth' })); await h.wait(1600);
    await h.say(2); await h.click('[data-act=student-edit]'); await h.pick('#drawer [name=status]', 'probation'); await h.type('#drawer [name=statusNote]', 'Attendance below 75% in Term 1'); await h.click('[data-act=student-save]', { after: 1500 }); await h.click('#drawer .x');
    await h.say(3); await h.click('[data-act=intake]'); await h.pick('#drawer [name=team]', 'wp-c');
    await h.type('#intake-list', 'Tan Jia Le, Ashgrove, 1, M\nNur Aqilah binte Yusof, Kallang Vale, 1, F\nRohan Menon, Tampines Crest, 1, M', { delay: 22 });
    await h.say(4); await h.at('#intake-preview tr', { nth: 2 }); await h.click('#intake-go', { after: 1200 }); await h.type('#roster-q', 'Rohan'); await h.wait(1800);
  },
  async calendar(p, h) {
    await h.go('#/calendar');
    await h.say(0); await h.at('.wk-group', { nth: 0 }); await h.at('.wk-group', { nth: 2 });
    await h.say(1); await h.pick('[data-change=cal-team]', 'wp-b', { after: 1500 }); await h.pick('[data-change=cal-team]', 'wp-c', { after: 1500 }); await h.pick('[data-change=cal-team]', 'wp-b', { after: 700 });
    await h.say(2); await h.click('.wk-ev', { nth: 0 }); await h.type('#drawer [name=reason]', 'Pool closed for maintenance'); await h.click('[data-act=session-cancel]', { after: 1400 }); await h.click('#drawer .x');
    const wk = await p.evaluate(() => ({ H0: WK.H0, PX: WK.PX }));
    await h.say(3); await h.click('.wk-col', { nth: 1, pos: { x: 70, y: (15 - wk.H0) * wk.PX + 8 } });
    await h.type('#drawer [name=note]', 'Extra pool session before NSG'); await h.click('[data-act=session-save]', { after: 1200 });
    await h.say(4); await h.click('[data-act=special-new]'); await h.type('#drawer [name=title]', 'Team breakfast before NSG');
    await p.locator('#drawer [name=date]').fill('2027-03-28'); await p.locator('#drawer [name=start]').fill('08:00'); await p.locator('#drawer [name=end]').fill('10:00');
    await h.type('#drawer [name=venue]', 'Our Tampines Hub', { delay: 25 }); await h.click('[data-act=session-save]', { after: 1400 });
    await h.say(5); await h.click('[data-act=cal-view][data-v=month]', { after: 1800 }); await h.click('[data-act=ics]', { after: 1500 });
  },
  async attendance(p, h) {
    await h.say(0); await h.pick('[data-change=role]', { label: 'Coach: Harpreet Singh (Hockey)' }, { after: 1200 }); await h.click('.nav a[href="#/attendance"]', { after: 1000 });
    await h.say(1); await h.click(p.locator('.sess-list .li:has(.pill.crit)').first(), { after: 900 });
    await h.say(2); await h.click('[data-act=att-all]'); await h.click(p.locator('.mark-row').nth(2).locator('button[data-v=L]'), { after: 300 }); await h.click(p.locator('.mark-row').nth(5).locator('button[data-v=E]'), { after: 300 }); await h.click(p.locator('.mark-row').nth(8).locator('button[data-v=A]'), { after: 300 });
    await h.say(3); await h.click('[data-act=att-save]', { after: 1600 }); await h.scrollTo(0);
    await h.say(4); await h.click('[data-act=att-tab][data-v=summary]', { after: 1500 }); await h.click('[data-change=att-low]', { after: 2200 });
  },
  async competitions(p, h) {
    await h.go('#/competitions');
    await h.say(0); await h.at('.bcol[data-col=plan] .bcard'); await h.at('.bcol[data-col=paper] .bcard'); await h.at('.bcol[data-col=squad] .bcard');
    await h.say(1); await h.drag('.bcard[data-card="c-wpc-nsg"]', '.bcol[data-col=squad]'); await h.click('.bcard[data-card="c-hkb-nsg"]', { after: 900 }); await h.click('#drawer [data-k=clearance]', { after: 1300 }); await h.click('#drawer .x');
    await h.say(2); await h.click('[data-act=view][data-k=comp][data-v=calendar]', { after: 1800 }); await h.click('[data-act=mcal-move][data-k=comp][data-n="1"]', { after: 1600 }); await h.click('[data-act=view][data-k=comp][data-v=list]', { after: 1500 });
    await h.say(3); await h.click('.comp-card', { nth: 0, after: 1200 });
    await h.say(4); await h.click('[data-change=squad]:not(:checked)', { after: 1200 }); await h.click(p.locator('[data-change=squad]').nth(0), { after: 700 }); await h.click(p.locator('[data-change=squad]').nth(0), { after: 600 });
    await h.say(5); await h.type('[data-k=us]', '9', { nth: 0 }); await h.type('[data-k=them]', '6', { nth: 0 }); await p.keyboard.press('Tab'); await h.wait(1400);
    await h.say(6); await h.scrollTo('.excusal'); await h.wait(900); await h.click('[data-act=letter]', { nth: 0, after: 1200 }); await p.evaluate(() => document.querySelector('#letter-text').scrollTo({ top: 300, behavior: 'smooth' })); await h.wait(1600); await h.click('[data-act=copy-letter]', { after: 1500 });
  },
  async results(p, h) {
    await h.go('#/results');
    await h.say(0); await h.pick('[data-change=res-f][data-k=type]', 'Colours', { after: 1600 }); await h.pick('[data-change=res-f][data-k=type]', '', { after: 600 });
    const name = await p.evaluate(() => db.students.find(s => s.team === 'hk-b' && s.status === 'active' && !s.role).name);
    await h.say(1); await h.click('[data-act=award-new]'); await h.type('#drawer [name=student]', name, { delay: 30 }); await h.pick('#drawer [name=level]', 'Zonal', { after: 400 });
    await h.type('#drawer [name=title]', 'Player of the Match'); await h.type('#drawer [name=event]', 'Pre season friendly', { delay: 25 }); await h.click('[data-act=award-save]', { after: 1500 });
    await h.say(2); await h.click('[data-act=res-tab][data-v=comps]', { after: 1800 });
    await h.say(3); await h.click('[data-act=res-tab][data-v=reports]', { after: 1200 }); await h.scrollTo(520); await h.wait(1600);
  },
  async admin(p, h) {
    await h.go('#/deadlines');
    await h.say(0); await h.at('.bcol[data-col=doing] .bcard'); await h.at('.bcol[data-col=todo] .bcard');
    await h.say(1); await h.drag(p.locator('.bcol[data-col=doing] .bcard').first(), '.bcol[data-col=done]'); await h.click('[data-act=view][data-k=dl][data-v=calendar]', { after: 1800 }); await h.click('[data-act=view][data-k=dl][data-v=flow]', { after: 500 });
    const name = await p.evaluate(() => db.students.find(s => s.team === 'wp-b' && s.status === 'active' && s.school === 'tcs').name);
    await h.say(2); await h.click('.nav a[href="#/contacts"]'); await h.type('#con-who', name, { delay: 30 }); await h.wait(1600);
    await h.say(3); await h.click('.nav a[href="#/budget"]', { after: 900 }); await h.at('.stack', { nth: 1 }); await h.at('.stack', { nth: 2 });
    await h.say(4); await h.scrollTo('.board[data-board=proc]', 'center'); await h.drag('.bcard[data-board=proc][data-card]', '.bcol[data-board=proc][data-col=quote]'); await h.click(p.locator('.bcard[data-board=proc]').nth(2), { after: 900 }); await h.click('#drawer [name=done3]', { after: 600 }); await h.click('[data-act=proc-save]', { after: 1500 });
  },
  async settings(p, h) {
    await h.click('.nav a[href="#/settings"]', { after: 900 });
    await h.say(0); for (const t of ['clay', 'pool', 'night', 'olive']) await h.click(`[data-act=theme][data-v=${t}]`, { after: 1300 });
    await h.say(1); await h.click('[data-act=team-new]'); await h.type('#drawer [name=sportName]', 'Table Tennis'); await h.type('#drawer [name=venue]', 'Ashgrove Secondary School, sports hall', { delay: 20 }); await h.click('[data-act=team-save]', { after: 1400 });
    await h.say(2); await h.click('[data-act=activity]', { after: 2600 }); await h.click('#drawer .x');
    await h.say(3); await h.click('[data-act=export]', { after: 1800 });
  },
};

/* ---------- run ---------- */
(async () => {
  const only = process.argv.slice(2);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clips-'));
  const browser = await chromium.launch();
  for (const clip of CLIPS) {
    if (only.length && !only.includes(clip.id)) continue;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: tmp, size: { width: W, height: H } } });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await ctx.addInitScript(overlay);
    const p = await ctx.newPage();
    await p.goto(APP + '#/dashboard');
    await p.evaluate(() => { localStorage.clear(); });
    await p.goto(APP + '#/dashboard'); await p.reload();
    const n = CLIPS.indexOf(clip) + 1;
    await p.evaluate(([k, t, s]) => window.__g.title(k, t, s), [`Sports Desk, clip ${n} of ${CLIPS.length}`, clip.title, clip.summary]);
    await p.waitForTimeout(2600);
    await p.evaluate(() => window.__g.untitle()); await p.waitForTimeout(600);
    const h = helpers(p, clip);
    await SCRIPTS[clip.id](p, h);
    await p.evaluate(() => window.__g.quiet()); await p.waitForTimeout(700);
    const video = p.video();
    await ctx.close();
    const raw = await video.path();
    const mp4 = path.join(HERE, clip.id + '.mp4'), jpg = path.join(HERE, clip.id + '.jpg');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '0.6', '-i', raw, '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '1.2', '-i', mp4, '-frames:v', '1', '-q:v', '4', jpg]);
    console.log(`${clip.id}: ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB`);
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
})().catch(e => { console.error(e); process.exit(1); });
