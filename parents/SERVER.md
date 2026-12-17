# The server for the Parents' Space

One file, [`api/index.php`](api/index.php). Plain PHP 8, no database, no libraries. It runs on ordinary shared hosting: upload the `parents/` folder and it works. Without it (GitHub Pages, for example) the space still runs as a static page, with choices kept on each device only.

## What it holds, and what it never holds
| Kept in `api/data/` | Why |
| --- | --- |
| Published content and its last 40 versions | So school leaders publish from the Studio and can bring a version back |
| Updates, with status and author | Leaders publish; PSG and alumni contributors submit for approval |
| Staff accounts, passwords hashed | Sign in for the Studio |
| Sync codes, each with a parent's levels, ticks and saved dates | Lets a family carry choices between phones. The code is the only key; there is no name, email or phone number |
| Counts: daily opens, ticks per notice, usefulness responses and short comments | Anonymous signals for the leadership team |
| An activity log of Studio actions | Accountability among staff |

Parents never sign in. Nothing stored can identify a parent or a child. Comments are free text, so the page asks parents not to include names.

## Putting it on a host
1. Upload the whole `parents/` folder. The host needs PHP 8.1 or later, and HTTPS.
2. Open `studio.html`. On the first visit it asks for a setup key: read it from `api/data/setup-key.txt.php` in the host's file manager (line 2). Create the first school leader. The key file then deletes itself.
3. Add people under People. Give each their first password in person; they change it under Account.
4. Optional, and better: move the data out of the web folder. Create `api/config.php` containing `<?php return ['data' => '/home/youraccount/bps-data'];`
5. Back up `api/data/` on a schedule. It is the only thing that cannot be rebuilt from this repository.

`api/data/` protects itself twice: an `.htaccess` that refuses every request, and every data file is a `.php` file that answers 404 if it is ever reached.

## Routes
All are `api/?r=<route>`, JSON in and out. Errors come back as `{ "error": "a sentence a person can read" }`.

| Route | Who | What |
| --- | --- | --- |
| `state` GET | anyone | Content, live updates, version. The one call the parents' page makes |
| `sync.new` POST, `sync` GET, `sync.save` POST | anyone | Create a code, read by code, save by code |
| `noted` POST, `pulse` POST | anyone | Anonymous tick count; usefulness response |
| `me` GET, `setup`, `login`, `logout`, `password` POST | staff | Session, first run, sign in and out |
| `staff` GET | staff | Everything the Studio shows, by role |
| `content.publish` POST, `content.version` GET | leader | Publish (refused if someone published since you loaded), read an old version |
| `update.save`, `update.delete` POST | staff | Contributors draft and submit their own; leaders publish, return, pin, mark urgent |
| `user.save` POST | leader | Add or change a person; at least one leader always remains |

## Safeguards
- Passwords: `password_hash`, minimum 10 characters. Sign in is limited to 8 tries in 15 minutes for each visitor.
- Sessions: cookie is HttpOnly, SameSite Strict, Secure on HTTPS; ends after 8 hours idle. Every staff change needs the session's own token in an `X-CSRF` header.
- Every public route is rate limited. Visitors are told apart by a salted hash of their address, kept for a day at most.
- Writes take a file lock, so two people saving at once cannot lose work.
- All text is stored as plain text and escaped when shown.

## What it does not do yet
- No "forgot my password" by email. A school leader sets a new one under People. If every leader is locked out, delete `api/data/users.php` on the host and run setup again.
- No push notifications. Parents Gateway remains the channel that notifies; this space is where parents come to find.
- Sign in is by password only. If the school wants staff to sign in with their MOE accounts, that is a different piece of work and a conversation with whoever governs school IT.

## Moving to another platform
The page talks to the server only through the routes above. Any backend that answers them the same way can replace this file without touching the page.
