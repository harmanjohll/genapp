# Portability

What this app depends on, and how each piece moves to Cloudflare or to Spaceship (OGP). Keep this current: every new dependency gets a row before it merges.

## Now: GitHub Pages, no server

| Piece | Today | Move to Cloudflare | Move to Spaceship |
|---|---|---|---|
| Hosting | GitHub Pages serves the files in `201/` from `main` | Copy the folder; serve as static files | Copy the folder; serve as static files |
| Pages and content | Plain HTML, CSS, JavaScript; Markdown read in the browser | No change | No change |
| Saved state | The leader's browser only | No change for private data | No change for private data |
| Start afresh | `store.clearAll()` in `assets/store.js` removes this app's `201:` keys, behind `#/reset` | No change while work stays on the phone; once any of it is kept on a server, Start afresh must say what stays there, and offer to clear it | The same |
| Live sessions | The public MQTT relay `broker.hivemq.com`, reached by `assets/sync.js` over a secure WebSocket | A Durable Object per room, reached over a WebSocket; swap `assets/sync.js`, and the relay host in the security policy | Short polling to a small server; swap `assets/sync.js`, and the relay host in the security policy |
| Security policy | A `<meta>` tag in `index.html`: scripts and styles from this site, connections to this site and the relay | Send it as a header instead, and add `frame-ancestors 'none'`, which a meta tag cannot carry | The same header, from the host's settings |
| Calendar | `assets/ics.js` makes a calendar file on the phone from `content/schedule.md`; the app remembers the dates added and names any change | A subscription feed from a Function, so calendars update by themselves; keep the file for those who prefer it | The same feed from any small server |
| PowerPoint copy | `assets/pptx.js` writes the file in the browser, with the fixed parts in `assets/pptx/` | No change | No change |
| Review list | `assets/review.js` reads `content/review.md` and each page's Status line; Edit it on GitHub opens the address in that file's Edit at line | No change while the content stays on GitHub | Change the Edit at line, if the content moves |
| Home Screen app | `manifest.webmanifest` and the icons in `assets/`, with paths relative to the folder | No change, if the app keeps its own folder | No change, if the app keeps its own folder |
| Checks | `tools/check.mjs` (Node, Playwright, axe, and a local relay from the `aedes` package), run before every merge (GitHub Actions is off for the account, decision 50; `.github/workflows/201.yml` holds the same run) | No change | Run the same command in the new host's pipeline |

No Cloudflare dependency exists yet. The public relay is a third party with no guarantees: see decision 14.

## Later: what needs a server

| Need | Waits for | Cloudflare plan | Plain swap |
|---|---|---|---|
| Cohort board, sharing with Harman | A database | D1, plain SQL behind one data module | Any SQL database behind the same module |
| Login (cohort code, display name) | A server | Pages Functions or Workers | Any small web server |
| Certificates that others can check | A server, and a login | A Function that signs each certificate with a key kept in a Cloudflare environment variable, and a page that checks a certificate's code | Any small server with the same check |
| Facilitator login | A server or an access gate | To be decided with Harman (security) | The host's own sign in |
| Showcase gallery, cards shared by choice, with pictures | A database and a place for pictures | D1 for the cards and R2 for pictures, behind the same data module; allow those pictures in the security policy | Any SQL database and file store |
| A copy of each leader's work kept on the server, by their choice, so a cleared or lost phone loses nothing | A database and login | D1 behind the same data module, with the backup file's format | Any SQL database |
| A private live room, with a facilitator key | A server | A Durable Object per room that accepts slide changes only from the facilitator | The same, on any WebSocket server |

Rule: storage sits behind one module and live sync behind one module. A move changes those modules, not the screens that use them.
