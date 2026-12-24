# SiteDar — Website Builder SaaS (working name)

> **Early access / version de test.** SiteDar is a working name only —
> not registered, trademark/domain availability not yet checked.
> Pricing below is a hypothesis being validated. Payment is manual;
> there is no online card payment.

A multi-tenant website builder for Moroccan small businesses — travel
agencies first, then cafes, salons and freelancers. A customer signs up,
picks a template, edits simple fields and photos (no code), publishes,
and gets a one-page website in Arabic (RTL) or French with a WhatsApp
contact button. Deliberately narrow: this is not a Wix clone and not an
e-commerce store.

**Live test staging:** https://sitedar-staging.vercel.app
(Vercel Hobby/free. Test data there is ephemeral until the permanent
database is connected — never put real customer data on staging yet.)

## Features (Phase 2B)

- **Auth + multi-tenancy** — scrypt-hashed passwords, httpOnly session
  cookie, server-side tenant isolation (cross-tenant access = 404).
- **4 templates** — travel agency (featured), cafe/restaurant,
  salon/beauty, portfolio/freelancer. Arabic RTL / French per site and
  for the builder homepage (FR/AR toggle, compact mobile menu).
- **Editor** — business name, tagline, hero, services with DH prices,
  phone/WhatsApp, city/address, hours, colour, language.
- **Photos** — logo + gallery upload with client-side compression
  (canvas, max 1200px, JPEG/PNG) and server-side validation by magic
  bytes (JPEG/PNG/WebP, ≤900 KB stored). Photos are stored as data URLs
  in the site record (works in JSON + Neon jsonb); object storage is a
  later optimization. Bounded thumbnails in the editor, gradient
  fallback when a site has no photos.
- **Plans, enforced server-side**
  - Free (0 DH): 1 site, 3 gallery photos, "Créé avec SiteDar" badge.
  - Pro (49 DH/month or 490 DH/year, hypothesis): up to 5 sites, logo,
    12 gallery photos/site, no badge.
  - Expiry: 7-day grace (sites stay live), then public sites pause
    politely — nothing is deleted; editor/billing/export stay open.
    Downgrade hides over-limit photos/logo, never deletes them.
- **Manual billing** — user creates an order, gets payment instructions
  after ordering (no bank details are published in the app), submits a
  payment reference; an admin confirms or rejects from the queue.
  Confirmation is idempotent and appends to a payments ledger in
  integer centimes (4900 / 49000). Renewals extend from current expiry.
  Admin manual grants are recorded as zero-amount ledger entries.
  Done-for-you setup (499 DH one-time, hypothesis) is a service note.
- **Admin** — users/sites lists, suspend site (paused page) or user,
  photo moderation, one-time password-reset links, billing queue +
  ledger, Pro grants, export/import backup (export contains password
  hashes — keep it secret).
- **Trust pages** — `/pricing`, `/terms`, `/privacy`, `/contact` in
  Arabic and French, honest early-access wording.
- **Abuse basics** — per-IP rate limits (signup/login/reset/publish),
  reserved slugs, escaped content everywhere (XSS-tested).

## Run locally

No dependencies, no `npm install` needed (Node.js ≥ 18; tested on 24).

```bash
node server.js        # or: npm start
# open http://localhost:4173
npm test              # 189 checks, zero-dependency runner
```

### Demo accounts — LOCAL ONLY ⚠️

Seeded only in local JSON mode:

- Demo user: `demo@sitedar.local` / `demo1234`
- Demo admin: `admin@sitedar.local` / `admin1234`
- Demo site: http://localhost:4173/s/demo-cafe
  (placeholder phone `212600000000` — not a real number)

In production mode (`DATABASE_URL` set or `NODE_ENV=production`) demo
accounts/site are **never seeded**. The owner becomes admin by signing
up with the email configured in `ADMIN_EMAIL`.

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string. When set, storage switches from local JSON to Neon (tables auto-created). Enter it only in hosting env settings — never commit it, never share it in chat. |
| `ADMIN_EMAIL` | Email that becomes admin on signup/login. |
| `PORT` | Local port override (default 4173). |

## Database modes

- **JSON local (default):** `data/db.json` locally (git-ignored,
  contains password hashes); ephemeral `/tmp` on serverless staging
  without `DATABASE_URL` — data may reset. Dev/test only.
- **Neon Postgres:** serverless HTTP SQL endpoint, zero dependencies.
  Adapter is mock-tested; live connection is pending the owner creating
  a free Neon project and setting `DATABASE_URL` (see
  `docs/NEON-SETUP.md`). Until then, staging data is ephemeral.

## Deploy notes

- Staging runs on Vercel Hobby (free) as a single Node function:
  `server.js` default-exports the request handler, `api/index.js`
  delegates to it, `vercel.json` rewrites all routes to the function.
- Set `ADMIN_EMAIL` (and later `DATABASE_URL`) in the host's env
  settings. Verify `/health` after deploy: it reports `stage`,
  `db` mode and `emailConnected` — never any secret.

## Honest limits / roadmap

- **Neon not connected yet** (mock-tested adapter only) — staging data
  resets; connect before real customers/orders.
- **Email not connected** — password reset is admin-assisted.
- **Manual payment only** — no gateway; payment instructions are given
  after ordering, activation by admin.
- **Address is `/s/:slug`** — real subdomains + custom domains are
  Phase 2C (needs a domain decision/purchase).
- **No drag-and-drop, multi-page, analytics/SEO tools, AI text,
  e-commerce** — Phase 3 or explicitly out of scope.
- Photo storage as data URLs is simple and portable but grows the DB;
  move to object storage when volume justifies it.
- Rate limiter is in-memory per instance (best-effort on serverless).
- Name/trademark/domain for "SiteDar" still to check before launch.

## Docs

- `docs/PHASE0.md` — positioning, buyers, pricing hypothesis, risks.
- `docs/PHASE1-MVP-PLAN.md` — Phase 1 scope and exit gate.
- `docs/PHASE2-PLAN.md` — Phase 2 split 2A/2B/2C, decisions, risks.
- `docs/PHASE2A-GATE.md` — Phase 2A build/deploy gate report.
- `docs/PHASE2B-GATE.md` — Phase 2B build/deploy gate report.
- `docs/NEON-SETUP.md` — owner step-by-step Neon + env setup.
- `docs/ENIGMA-CREST-LISTING.md` — store listing prep (not published).
- `docs/ROADMAP.md` — Phase 2 (sellable) and Phase 3 (grow).

## Layout

```
server.js            Node http server, API, renderer, storage adapters,
                     plans/billing/photos/trust pages (default-exports handler)
api/index.js         Vercel serverless entry, delegates to server.js
vercel.json          Rewrites all routes to the function (?__path=...)
public/index.html    Landing + auth + dashboard + editor + billing + admin
public/app.js        Vanilla JS frontend (FR/AR i18n, photo compression)
public/styles.css    Responsive styles, bounded photo thumbnails
scripts/restore.js   Restore admin export into a local JSON store
tests/run-tests.js   Zero-dependency automated tests (189 checks)
docs/                Phase plans, gate reports, setup + listing prep
data/                Local JSON DB — git-ignored, never commit
```
