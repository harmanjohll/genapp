/* Movement: a parent's own choice in My settings comes first, then the phone's setting. Read before anything is drawn. */
(() => {
  let own = null; try { own = JSON.parse(localStorage.getItem('bps.motion')); } catch {}
  window.STILL = own === 'off' || own !== 'on' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.STILL_OWN = own === 'off';
  document.documentElement.classList.toggle('still', window.STILL);
})();
