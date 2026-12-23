/* The walkthrough: four stops on the real page. The page is dimmed but for the part being shown, and that part still works.
   Started from the Now page on a first visit, or from My settings at any time. */
window.WALK = (() => {
  const STOPS = [
    { hash: 'term', at: '.levelbar .levels', h: 'Start with your child\'s level', p: 'Tap it now, and the dates and letters you see will be the ones for your child. You can choose more than one.' },
    { hash: 'term', at: '[data-dates] .ev', h: 'See what is next', p: 'The dates coming up are always here on Now. Tap one to open it.' },
    { hash: 'year', at: '.mcard', h: 'Find any date', p: 'Move from month to month. A dot marks a day with something on, and a tap shows you what it is.' },
    { hash: 'find', at: '.search', h: 'Search for anything else', p: 'One word is enough, such as absence or uniform. When we need your reply or your consent, that is still on Parents Gateway.' }
  ];
  let i = -1, box = null, hooks = {}, raf = 0;
  const $ = (s, r = document) => r.querySelector(s), still = () => window.STILL;
  const view = () => (location.hash.slice(1) || 'term').split('/')[0];
  function end(done) {
    if (!box) return; box.remove(); box = null; i = -1; document.body.classList.remove('touring');
    removeEventListener('scroll', place); removeEventListener('resize', place); document.removeEventListener('keydown', key);
    if (hooks.end) hooks.end(done);
  }
  const key = e => { if (e.key === 'Escape') end(false); };
  function draw() {
    const s = STOPS[i], last = i === STOPS.length - 1;
    $('.wkcard', box).innerHTML = `<button type="button" class="x" data-w="x" aria-label="Close the walkthrough">×</button><h2 id="wkh" tabindex="-1">${s.h}</h2><p>${s.p}</p>
      <div class="wkfoot"><span class="wkdots" role="img" aria-label="Stop ${i + 1} of ${STOPS.length}">${STOPS.map((_, n) => `<i class="${n === i ? 'on' : ''}"></i>`).join('')}</span>${i ? '<button type="button" class="btn" data-w="-1">Back</button>' : ''}<button type="button" class="btn solid" data-w="1">${last ? 'Done' : 'Next'}</button></div>`;
  }
  /* The page has been drawn again: by a choice made in the part being shown, or by moving to another page. */
  function drawn() {
    if (!box) return; if (view() !== STOPS[i].hash) return end(false);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(place);
  }
  function place() {
    if (!box) return; const t = $(STOPS[i].at), card = $('.wkcard', box), W = document.documentElement.clientWidth, H = innerHeight;
    let r = t ? t.getBoundingClientRect() : { left: W / 2, right: W / 2, top: 80, bottom: 80 };
    const l = Math.max(6, r.left - 8), rt = Math.min(W - 6, r.right + 8), tp = r.top - 8, b = r.bottom + 8, w = rt - l, h = b - tp, q = Math.min(16, h / 2);
    const hole = t ? `M${l + q} ${tp}h${w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${h - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${2 * q - w}a${q} ${q} 0 0 1 ${-q} ${-q}v${2 * q - h}a${q} ${q} 0 0 1 ${q} ${-q}z` : '';
    $('.wkshade', box).style.clipPath = `path(evenodd,"M0 0H${W + 40}V${H + 200}H0z${hole}")`;
    Object.assign($('.wkring', box).style, { left: l + 'px', top: tp + 'px', width: w + 'px', height: h + 'px', borderRadius: q + 'px', display: t ? '' : 'none' });
    const ch = card.offsetHeight, cw = card.offsetWidth, below = b + 14, above = tp - ch - 14;
    const y = below + ch < H - 12 ? below : above > 8 ? above : H - ch - 12;
    card.style.top = y + 'px'; card.style.left = Math.min(W - cw - 12, Math.max(12, l)) + 'px';
  }
  function go(n) {
    if (n >= STOPS.length) return end(true); i = Math.max(0, n); draw();
    const s = STOPS[i], arrive = () => { if (!box) return; const t = $(s.at);
      if (t) scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + scrollY - 92), behavior: 'instant' });
      place(); box.classList.add('in'); $('#wkh').focus({ preventScroll: true }); };
    box.classList.remove('in'); if (hooks.stop) hooks.stop(s.hash);
    if (view() !== s.hash) { location.hash = s.hash; addEventListener('hashchange', () => setTimeout(arrive, still() ? 60 : 420), { once: true }); }
    else setTimeout(arrive, 40);
  }
  function start(h) {
    if (box) return; hooks = h || {}; box = document.createElement('div'); box.className = 'walk'; document.body.classList.add('touring');
    box.innerHTML = '<div class="wkshade"></div><div class="wkring"></div><div class="wkcard" role="dialog" aria-labelledby="wkh"></div>'; document.body.append(box);
    box.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) b.dataset.w === 'x' ? end(false) : go(i + +b.dataset.w); });
    addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); document.addEventListener('keydown', key); go(0);
  }
  return { start, drawn, on: () => !!box, stops: STOPS };
})();
