# Portability

What this app depends on, and how each piece moves to Cloudflare or to Spaceship (OGP). Keep this current: every new dependency gets a row before it merges.

## Now: GitHub Pages, no server

| Piece | Today | Move to Cloudflare | Move to Spaceship |
|---|---|---|---|
| Hosting | GitHub Pages serves the files in `201/` from `main` | Copy the folder; serve as static files | Copy the folder; serve as static files |
| Pages and content | Plain HTML, CSS, JavaScript; Markdown read in the browser | No change | No change |
| Saved state | The leader's browser only | No change for private data | No change for private data |
| Checks | `tools/check.mjs` (Node, Playwright, axe) | No change | No change |

No Cloudflare dependency exists yet.

## Later: what needs a server

| Need | Waits for | Cloudflare plan | Plain swap |
|---|---|---|---|
| Cohort board, sharing with Harman | A database | D1, plain SQL behind one data module | Any SQL database behind the same module |
| Login (cohort code, display name) | A server | Pages Functions or Workers | Any small web server |
| Facilitator login | A server or an access gate | To be decided with Harman (security) | The host's own sign in |
| Slide following and live polls | A relay or a server | Short polling to the database, or the public relay kept | Short polling to the database |

Rule: storage sits behind one module and live sync behind one module. A move changes those modules, not the screens that use them.
