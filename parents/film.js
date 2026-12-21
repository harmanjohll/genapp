/* One film on its own page: film.html?f=day, or film.html?f=howto:absence. With &rec=1 it waits to be started, for recording into a video. */
(async () => {
  const P = new URLSearchParams(location.search), key = P.get('f') || '', box = document.getElementById('f');
  if (P.has('rec')) { document.documentElement.classList.add('rec'); window.FILM_REC = true; }
  try {
    const years = (await (await fetch('content/years.json', { cache: 'no-cache' })).json()).years;
    const C = await (await fetch(`content/${years[years.length - 1]}.json`, { cache: 'no-cache' })).json();
    window.BPS = { content: () => C };
  } catch { box.innerHTML = '<p class="loading">We could not open this film just now.</p>'; return; }
  const F = WG.film(key);
  if (!F) { box.innerHTML = '<p class="loading">There is no such film. <a href="index.html">Go to the Parents\' Space</a></p>'; return; }
  document.getElementById('ft').textContent = F.title; document.title = F.title + ' · Beatty Parents\' Space';
  box.innerHTML = WG.html(key.startsWith('howto:') ? 'howto' : 'film', key.replace(/^howto:/, ''));
  WG.mount(); window.FILM_READY = true;
})();
