# The server for the Parents' Space

[`api/index.php`](api/index.php) and, for Singpass, [`api/singpass.php`](api/singpass.php). Plain PHP 8.1 with openssl, no database, no libraries. It runs on ordinary shared hosting: upload the `parents/` folder and it works. Without it (GitHub Pages, for example) the space still runs as a static page, with choices kept on each device only.

## What it holds, and what it never holds
| Kept in `api/data/` | Why |
| --- | --- |
| Published content and its last 40 versions | So school leaders publish from the Studio and can bring a version back |
| Updates, with status and author | Leaders publish; PSG and alumni contributors submit for approval |
| Staff accounts: a name, a role, and a keyed hash of their Singpass identifier (or a hashed password where Singpass is not set up) | Sign in for the Studio |
| Parent accounts: a keyed hash of the Singpass identifier, with levels, ticks and saved dates | So a parent's choices follow them between devices |
| Sync codes, each with a parent's levels, ticks and saved dates | Lets a family carry choices between phones. The code is the only key; there is no name, email or phone number |
| Counts: daily opens, ticks per notice, usefulness responses and short comments | Anonymous signals for the leadership team |
| An activity log of Studio actions | Accountability among staff |

Nothing stored can identify a parent or a child. Singpass is asked for the scope `openid` only; the server reads one value from the reply, the opaque identifier, and keeps it only as a keyed hash. It never stores an NRIC, a name or a contact. Comments are free text, so the page asks parents not to include names.

## Putting it on a host
1. Upload the whole `parents/` folder. The host needs PHP 8.1 or later, and HTTPS.
2. Open `studio.html`. On the first visit it asks for a setup key: read it from `api/data/setup-key.txt.php` in the host's file manager (line 2). Create the first school leader. The key file then deletes itself.
3. Add people under People. Give each their first password in person; they change it under Account.
4. Optional, and better: move the data out of the web folder. Create `api/config.php` containing `<?php return ['data' => '/home/youraccount/bps-data'];`
5. Back up `api/data/` on a schedule. It is the only thing that cannot be rebuilt from this repository.

`api/data/` protects itself twice: an `.htaccess` that refuses every request, and every data file is a `.php` file that answers 404 if it is ever reached.

## Access via Singpass
The server speaks the current Singpass login protocol (the FAPI 2.0 Authentication API): a pushed authorisation request, PKCE, DPoP, a signed client assertion, and an ID token that is signed then encrypted. It was built and tested against MockPass, the Government's open source mock of Singpass. It has not yet met the real Singpass, because that needs the school to be registered.

**What only the school can do**
1. Clear it with MOE first. A school site asking parents to log in with Singpass is a data governance decision, not only a technical one, and MOE may already hold the Singpass relationship that a school should use.
2. Register a Login app in the Singpass Developer Portal, under the entity (UEN) that will own it. Access to the portal is granted through Corppass. Give it the two addresses shown in the Studio under Access: the redirect URL (`…/api/callback.php`) and the JWKS URL (`…/api/jwks.php`). Ask for the scope `openid` only.
3. Use Singpass's own "Log in with Singpass" button artwork in place of the plain red button here; their brand rules require it.

**Then, on the host,** create `api/config.php`:

```php
<?php return [
  'singpass' => ['issuer' => 'THE SINGPASS ADDRESS FROM THE PORTAL', 'client_id' => 'THE CLIENT ID FROM THE PORTAL'],
  // 'password_login' => false,  // passwords stay open for any account not yet linked to Singpass; set false to close them outright
  // 'base' => 'https://your.address/parents/api',   // only if the host sits behind a proxy that hides its real address
];
```

Test in the Singpass staging environment before production. Three points to confirm against their documentation, which this build could not read: whether a Login app must send `authentication_context_type` (it is sent by default; set `'context' => ''` inside `singpass` to drop it), what the reply holds when only `openid` is asked for, and the exact address of the staging and production services.

**How people get in**
- The first school leader: setup key plus Singpass.
- Every other staff member: a leader adds them under People and sends the one time invitation link (7 days). They log in with Singpass once and the account is linked. No list of NRICs is needed.
- Parents: under Access, a leader chooses. "Anyone with the address": parents read at once, and may log in so their choices follow them. "Beatty parents only": Singpass, then the parents' code once. Singpass proves who a person is, not whose parent they are; the code, sent through Parents Gateway, supplies that. Renew it each year.
- With "Beatty parents only", the server moves `content/2026.json` out of the web folder into the data folder, on any kind of host, and puts it back if the space reopens. The same file in a public repository or on GitHub Pages stays readable: host only on the PHP server if the content must be private.

**Checking it yourself**
```bash
npm i @opengovsg/mockpass playwright
FAPI_CLIENT_JWKS_ENDPOINT=http://localhost:8802/api/jwks.php npx mockpass &
PHP_CLI_SERVER_WORKERS=4 BPS_DATA=/tmp/bps BPS_SP_ISSUER=http://localhost:5156/singpass/v3/fapi BPS_SP_CLIENT=bps-test php -S localhost:8802 -t parents &
BPS_DATA=/tmp/bps node parents/tools/singpass-test.mjs
```

## Routes
All are `api/?r=<route>`, JSON in and out. Errors come back as `{ "error": "a sentence a person can read" }`.

| Route | Who | What |
| --- | --- | --- |
| `state` GET | anyone | Content, live updates, version. The one call the parents' page makes |
| `sync.new` POST, `sync` GET, `sync.save` POST | anyone | Create a code, read by code, save by code |
| `noted` POST, `pulse` POST | anyone | Anonymous tick count; usefulness response |
| `sp.begin` POST, then `callback.php` | anyone | Start a Singpass login as a parent, staff member, first leader or invited person; Singpass returns the browser to the callback |
| `jwks.php` GET | anyone | This site's public keys, for Singpass |
| `parent.save`, `parent.join`, `parent.out`, `parent.forget` POST | a signed in parent | Save choices, enter the parents' code, sign out, delete what the server holds |
| `settings.save` POST | leader | Who may read; change the parents' code; ask everyone to enter it again |
| `me` GET, `setup`, `login`, `logout`, `password` POST | staff | Session; first run, sign in and password change where passwords are in use |
| `staff` GET | staff | Everything the Studio shows, by role |
| `content.publish` POST, `content.version` GET | leader | Publish (refused if someone published since you loaded), read an old version |
| `update.save`, `update.delete` POST | staff | Contributors draft and submit their own; leaders publish, return, pin, mark urgent |
| `user.save` POST | leader | Add or change a person; at least one leader always remains |

## Safeguards
- Passwords: `password_hash`, minimum 10 characters. Eight wrong tries for one email from one address pause sign in for 15 minutes; correct sign ins are never counted. Switching Singpass on never locks out an account that still depends on a password.
- A changed password, role or Singpass link ends that person's open sessions. No session lasts beyond 12 hours.
- If the host sits behind a proxy or CDN, every visitor appears to share one address; the limits are set generously for that, but tell the host to pass the real visitor address.
- Sessions: cookie is HttpOnly, SameSite Lax (Singpass must be able to return the browser), Secure on HTTPS; ends after 8 hours idle. Every staff change needs the session's own token in an `X-CSRF` header.
- Every public route is rate limited. Visitors are told apart by a salted hash of their address, kept for a day at most.
- Writes take a file lock, so two people saving at once cannot lose work.
- All text is stored as plain text and escaped when shown.

## What it does not do yet
- No "forgot my password" by email. A school leader sets a new one under People. If every leader is locked out, delete `api/data/users.php` on the host and run setup again.
- No push notifications. Parents Gateway remains the channel that notifies; this space is where parents come to find.
- The site's Singpass keys are made once and kept in `api/data/spkeys.php`. Rotating them is manual: delete that file, then tell Singpass to read the JWKS again.
- A staff member who changes their Singpass account, or a leader who loses access, needs a new invitation link from another leader.

## Moving to another platform
The page talks to the server only through the routes above. Any backend that answers them the same way can replace this file without touching the page.
