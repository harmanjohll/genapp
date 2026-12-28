/* ==================================================================
   The Log and its console inside Microsoft Teams (6.5). Shared by both pages, loaded before m365.js.

   The two Teams apps (teams/) open index.html?in=teams and teacher.html?in=teams. Without that mark
   nothing here runs, and Microsoft's Teams library is never loaded.

   With it:
   - Microsoft's library (assets/vendor/teams-js.min.js, MIT licence) says hello to Teams.
   - assets/m365.js signs in through Teams itself, so there is no second sign in page.
   - A link to a Teams chat opens in Teams, not in a new browser page.
   A frame keeps its own storage: the Log inside Teams cannot see a log kept in the browser. So inside
   Teams a log always comes from the person's OneDrive, and never starts as a local one (assets/cloud.js).
   Classic script, no modules, no dependencies.
   ================================================================== */
'use strict';

const InTeams = (() => {
  const asked = new URLSearchParams(location.search).get('in') === 'teams';
  const framed = (() => { try{ return window.self !== window.top; }catch{ return true; } })();
  const base = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
  const WAIT = 12000;
  let on = false, starting = null;
  const lib = () => window.microsoftTeams;
  function load(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  const limit = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('Teams did not answer.')), WAIT))]);
  /* True once Teams has answered. Opened in an ordinary browser tab, the mark means nothing and this is false. */
  function start(){
    if (!asked) return Promise.resolve(false);
    return starting || (starting = (async () => {
      try{
        if (!lib()) await load(base + 'assets/vendor/teams-js.min.js');
        await limit(lib().app.initialize()); on = true;
        try{ Promise.resolve(lib().app.notifySuccess()).catch(() => {}); }catch{}
        document.addEventListener('click', e => {
          const a = e.target.closest && e.target.closest('a[href^="https://teams.microsoft.com/l/"]'); if (!a || e.defaultPrevented) return;
          e.preventDefault(); open(a.href);
        });
      }catch{ on = false; }
      return on;
    })());
  }
  function open(url){ try{ return Promise.resolve(lib().app.openLink(url)).catch(() => { window.open(url, '_blank', 'noopener'); }); }catch{ window.open(url, '_blank', 'noopener'); } }
  if (asked) start();
  return {asked, start, open, get on(){ return on; },
    /* Meant for Teams, in a frame, and Teams did not answer: nothing may be kept here. */
    get lost(){ return asked && framed && !on; },
    /* the same page in an ordinary browser */
    browserUrl:() => base + (/teacher\.html$/.test(location.pathname) ? 'teacher.html' : 'index.html')};
})();
