# Hara Workshop API (Express + Prisma + Neon)

Replacement for the Django backend. Same `/api` URLs and JSON shapes, so the React frontend only needs a new `VITE_API_URL`.

## Status

| Area | State |
|---|---|
| Neon schema (28 tables, names identical to Django) | Done |
| `GET /api/products/` (+ filters, search, ordering, pagination), `/products/{id\|sku\|slug}`, `/products/subcategories`, `/products/categories[/{id}]` | Done, tested on PostgreSQL 16 |
| `GET /api/services/`, `/services/{id\|slug}`, `/services/categories` | Done, tested |
| `GET /api/settings/` and `/api/core/public-settings/` (public) | Done, tested |
| `POST /api/contact/` (validation, saved first, then Telegram) | Done, tested (Telegram path needs a bot token) |
| `POST /api/quotations/` (validation, file checks, Cloudinary, numbering, price baseline, Telegram link) | Done, tested without files; file upload needs Cloudinary keys |
| Data copy Django → Neon (`npm run db:copy`) | Done, tested between two local databases |
| Media copy to Cloudinary (`npm run media:upload`) | Written, not tested (needs your keys) |
| Frontend images → Cloudinary + `site_images` table (`npm run images:migrate`, `GET /api/site-images/`) | Done; endpoint and loader tested, upload step needs your Cloudinary keys |
| Telegram bot: customer tracking + staff commander (`src/bot`, webhook `POST /api/telegram/webhook`) | Done; 40 scripted checks pass (`npm test`), not yet tried against real Telegram |
| Web admin API + login (`/api/auth/*`, `/api/admin/*`): dashboard, quotes, orders | Code done and the guards return 401 correctly. **No automated tests** — `test/admin.e2e.ts` was referenced by `npm test` but never written |
| JWT login, staff write endpoints, orders, production, inventory, messaging, notifications, reports, Telegram bot webhook | Not started |

## First run

```bash
cp .env.example .env            # fill DATABASE_URL (Neon), CORS_ORIGINS, Cloudinary, Telegram
npm install                     # also runs `prisma generate`
npm run db:deploy               # creates/updates the tables from prisma/migrations
SOURCE_DATABASE_URL=postgres://...django-db... npm run db:copy -- --dry   # row counts only
SOURCE_DATABASE_URL=postgres://...django-db... npm run db:copy            # copy the data
npm run media:upload -- /path/to/django/media   # Django uploads -> Cloudinary (same relative paths)
npm run images:migrate -- ../frontend/public --dry   # frontend images: list what will move
npm run images:migrate -- ../frontend/public         # upload them + write the site_images rows
npm run dev                     # http://localhost:8000
```

`db:copy` is safe to re-run (existing ids are skipped). Run it once against a Neon **branch** first.

## Migrations

The schema is versioned in `prisma/migrations`, not pushed ad hoc. `20261110000000_init` is a
**baseline**: it was generated from the already-live database, so it describes the 30 tables that
existed at cutover and must never be run against that database. Every change after it is a normal
migration (`20261218140000_admin_sessions` is the first).

```bash
npm run db:status                      # which migrations are applied
npm run db:migrate -- --name add_x     # local: edit schema.prisma, then generate + apply a migration
npm run db:deploy                      # staging/production: apply pending migrations, never generate
```

On a database that predates this setup, mark the baseline as already applied **once**, then deploy
the rest — otherwise Prisma tries to create tables that are already there:

```bash
npm run db:baseline                     # records 20261110000000_init without executing it
npm run db:deploy                       # applies everything after the baseline
```

Use `npm run db:push` only on throwaway databases (the scratch branch the tests use). It applies the
schema without recording a migration, which is what put `admin_sessions` in `schema.prisma` with no
matching table in Neon.

> **Deploy note:** the runtime Docker stage copies only `dist/` and installs with `--omit=dev`, so
> neither the Prisma CLI nor `prisma/migrations` is present in the container — `npm run db:deploy`
> cannot run there yet. Run it from your machine against the production `DATABASE_URL` before
> promoting a deploy, or ask me to wire it into the image as a Railway pre-deploy command.

## Backup and restore (Neon branches)

Neon keeps a write-ahead history (24 h on Free, longer on paid plans), so any moment inside the
retention window can be recovered. **The window is the whole safety net — a mistake older than it is
unrecoverable.**

**Before anything risky** (a migration, `db:copy`, a bulk edit) take a zero-cost snapshot. A branch
is copy-on-write, so it costs nothing until it diverges:

```bash
neonctl branches create --name pre-migration-$(date +%Y%m%d) --parent main
```

**To undo a mistake** — Console → project → **Branches** → pick the branch the API uses → **Restore**
→ *Restore from time* → enter a UTC timestamp a minute before the damage. Neon preserves the
pre-restore state as a `*_old_*` branch, so the restore is itself reversible, and the connection
string does not change.

**To inspect before committing**, branch at the timestamp instead of restoring, point a scratch
`DATABASE_URL` at it, confirm the rows are there, then restore for real.

Check retention under **Settings → Storage**; raise it if 24 h is too tight for a workshop that may
not notice a bad edit until the next morning.

## Checks before cutover

1. `npx prisma db pull` against the live Django database in a scratch folder and diff it with `prisma/schema.prisma`. The schema was generated from `models.py`, not from the live database, so migrations applied by hand would show up here.
2. Compare row counts printed by `db:copy`.
3. Point the frontend at the new API in a Vercel preview (`VITE_API_URL=https://<new-host>/api`) and try: catalog, a product page, a service page, the contact form and a quote with attachments.

## Notes

- **Prisma 7**: the datasource URL lives in `prisma.config.ts`; the client is generated into `src/generated/prisma` and uses the `pg` driver adapter.
- **Images**: rows copied from Django hold relative paths such as `products/gate.jpg`; the API turns them into Cloudinary URLs. New uploads store the full Cloudinary URL.
- **Passwords**: copied users keep Django's `pbkdf2_sha256$...` hashes. The login phase will verify those and re-hash to bcrypt on first sign-in.
- **Visibility**: until login is built, every caller is treated as a visitor (only `is_active` rows).
- **Hosting**: plain Node server (`npm run build && npm start`); works on Railway, Fly, Render, a VPS, or Vercel with a small `api/index.ts` wrapper exporting `app`.

## Deploy on Railway

The repo includes a `Dockerfile` and `railway.json` (health check on `/health`, restart on failure).

1. **Prepare Neon first (from your computer):** `npm run db:push`, then `npm run db:copy` (see First run). Use the **pooled** Neon connection string for the API.
2. **Push this folder to GitHub** (e.g. as `backend-express/` in the `hara-workshop` repo).
3. **Railway → New Project → Deploy from GitHub repo.** If the API is in a sub-folder, open the service **Settings → Root Directory** and set that folder. Railway picks up `railway.json` and builds the Dockerfile.
4. **Variables** (service → Variables):

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon pooled connection string |
| `NODE_ENV` | `production` |
| `CORS_ORIGINS` | `https://hara-workshop.vercel.app` (comma-separate extra origins; `hara-workshop*.vercel.app` previews are allowed automatically) |
| `PUBLIC_API_URL` | your Railway public URL, no trailing slash |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from Cloudinary |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_GROUP_CHAT_ID`, `TELEGRAM_MANAGER_CHAT_ID` | from your bot |
| `JWT_ACCESS_SECRET` | random string, **32+ characters** (the server refuses to start in production without it) |

   Railway sets `PORT` itself; do not add it.
5. **Settings → Networking → Generate Domain**, then copy it into `PUBLIC_API_URL` and redeploy.
6. Check `https://<domain>/health` and `https://<domain>/api/products/`.
7. **Vercel (frontend):** set `VITE_API_URL=https://<domain>/api` and redeploy.
8. Keep the old Render service running until the new one has served real traffic for a few days, then remove it.

## Moving the frontend's own images into the database

Logos, background photos, category covers, service heroes and the 90 SKU-named product photos (about 47 MB) used to ship inside `frontend/public`.

1. `npm run images:migrate -- ../frontend/public` uploads each file to Cloudinary (max 1600 px wide, automatic format and quality) and stores `original path -> Cloudinary URL` in `site_images`. Product photos named after a SKU are also added to that product's gallery when it has none.
2. The frontend calls `GET /api/site-images/` once at start-up and swaps its built-in paths for those URLs (`src/utils/siteImages.ts`). The map is cached in the browser, so repeat visits do not wait for the API. A path with no row, or an unreachable API, falls back to the original file, so nothing breaks half-way.
3. After checking a Vercel preview, delete `frontend/public/images` (keep the favicons and the two logos if you want an offline fallback) and redeploy.

## Telegram bot (customer tracking + staff commander)

One bot serves two audiences. **Customers** link their website request with the button/link shown after submitting, then use `/myorders` and `/status`, and get a message in English + Amharic on every change. They answer a price offer with **Accept / Decline** buttons. **Staff** (an allow-list) run the workshop from chat.

### Set it up
1. In Telegram, talk to **@BotFather** → `/newbot` → copy the token.
2. Set these variables (`.env` locally, Railway → Variables in production):
   `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` (without @), `TELEGRAM_WEBHOOK_SECRET` (a long random string),
   `TELEGRAM_GROUP_CHAT_ID` (the management group; add the bot to it, then send `/whoami` there to read the id),
   `TELEGRAM_ADMIN_IDS` (your own Telegram id, from `/whoami`; comma-separate several).
3. `npm run db:push` (creates the `bot_staff` table).
4. Try it on your computer without a public URL: `npm run bot:dev` (long polling), then message the bot.
5. In production: deploy, then `npm run bot:setup -- https://<your-railway-domain>` (registers the webhook with the secret and the command menus). Re-run it if the URL changes or you add staff.

### Commands
| Who | Command | What it does |
|---|---|---|
| Anyone | `/start`, `/myorders`, `/status QT-…`, `/help`, `/whoami` | Link a request, list own requests, check status, show own Telegram id |
| Staff | `/quotes`, `/quote 3`, `/orders`, `/order HW-…`, `/find text`, `/today`, `/product SKU` | Look things up; order **➡ next step** button updates the order, the production job and tells the customer |
| Admin | `/price QT-… 28000`, `/convert`, `/reject`, `/product SKU price|stock|hide|show`, photo + SKU caption, `/staff add|remove` | Price a quote (customer gets Accept/Decline), turn it into an order, edit products, manage the team |

Every new website quote also appears in the management group with an **Open in bot** button. Staff actions are written to `audit_log`.

### Security
* The webhook rejects any call without `X-Telegram-Bot-Api-Secret-Token` (401). In production it refuses to run without `TELEGRAM_WEBHOOK_SECRET`.
* Staff access is checked on every command **and** every button press; strangers see only their own Telegram id. Admins from `TELEGRAM_ADMIN_IDS` cannot be removed from chat.
* Money and delete actions (convert, reject, cancel) ask for confirmation first.

### Tests

`npm test` plays full conversations (stranger, customer, manager, staff) against a recorder instead
of Telegram.

**These suites are destructive.** `test/bot.e2e.ts` empties `orders_order`, `orders_orderitem`,
`production_productionjob` and `bot_staff` with unfiltered `deleteMany()` calls, creates quotes, and
overwrites a product's price. On 2026-12-18 they were run against the live database and destroyed
two orders, the staff allow-list and a product price.

So they no longer read `DATABASE_URL`. `test/guard.ts` runs first and requires
`SCRATCH_DATABASE_URL`, rejecting it when it resolves to the same database as `DATABASE_URL`
(pooled and direct Neon hosts are treated as one). Without it the suites exit 1 before opening a
connection.

```bash
neonctl branches create --name test-scratch --parent main   # or branch from the Console
export SCRATCH_DATABASE_URL="postgresql://...test-scratch..."   # or set it in .env

# db:deploy and db:seed read DATABASE_URL, NOT the scratch variable — point them at the
# branch explicitly or they will hit production.
DATABASE_URL="$SCRATCH_DATABASE_URL" npm run db:deploy
DATABASE_URL="$SCRATCH_DATABASE_URL" npm run db:seed

npm test     # the guard redirects the suites to SCRATCH_DATABASE_URL by itself
```

## Web admin (`/admin`)

Sign in at `https://<your-site>/admin`. Stage 1 covers the **dashboard, quotes and orders**: send a price, accept a quote into an order, move an order through production, record payments, keep internal notes. Customers on Telegram are notified automatically, and every action is written to `audit_log` with the admin's e-mail.

### First admin
```bash
DATABASE_URL=<neon url> npm run admin:create -- you@example.com "Your Name"          # prints a password once
DATABASE_URL=<neon url> npm run admin:create -- samuel@example.com "Samuel" 'LongPass123'
npm run admin:create -- you@example.com "Your Name" --reset                          # new password for an existing account
```
Accounts copied from Django with role `ADMIN` can already sign in with their **old password** (the hash format is compatible). If one cannot, run the command above for that e-mail: it promotes the account to an active ADMIN.

### How sign-in is protected
* Passwords are PBKDF2-SHA256 (same format as Django). Wrong e-mail and wrong password give the same message and the same response time.
* After 8 failed attempts from one address for one e-mail, sign-in is blocked for 15 minutes. Successful sign-ins do not count.
* A sign-in returns a 15-minute access token and a 7-day refresh token. The refresh token is **single-use**: each refresh issues a new one, and presenting an old one revokes all sessions of that user (it means a copy leaked).
* Every request re-checks that the account is still an active ADMIN, so demoting or deactivating someone cuts them off immediately.
* Changing a password signs out every device. Sign out revokes the session on the server.
* The admin code is a separate download, loaded only at `/admin`, and the pages are marked `noindex`.

### Known trade-off
The site (Vercel) and the API (Railway) are on different domains, so the refresh token is kept in the browser's local storage instead of an HTTP-only cookie (cross-site cookies are blocked by Safari and Brave). If you later put both under one domain (for example `hara.com` and `api.hara.com`), switching to an HTTP-only cookie is the stronger option and I can do it.
