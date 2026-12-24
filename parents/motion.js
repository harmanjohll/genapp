/* Read before anything is drawn. Movement: a parent's own choice in My settings comes first, then the phone's setting. */
(() => {
  let own = null; try { own = JSON.parse(localStorage.getItem('bps.motion')); } catch {}
  window.STILL = own === 'off' || own !== 'on' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.STILL_OWN = own === 'off';
  document.documentElement.classList.toggle('still', window.STILL);
  /* Light, dark, or as the phone is. Everyone starts on light. Only a page that asks for it (data-look) follows. */
  const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
  window.LOOK = () => { let l = null; try { l = JSON.parse(localStorage.getItem('bps.look')); } catch {} l = ['dark', 'auto'].includes(l) ? l : 'light'; root.classList.toggle('dark', 'look' in root.dataset && (l === 'dark' || l === 'auto' && night.matches)); return l; };
  LOOK(); if (night.addEventListener) night.addEventListener('change', LOOK);
})();
