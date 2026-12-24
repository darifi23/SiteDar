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

## Features (v2.1)

- **Auth + multi-tenancy** — scrypt-hashed passwords, httpOnly session
  cookie, server-side tenant isolation (cross-tenant access = 404).
- **7 templates** — travel agency (featured), cafe/restaurant,
  salon/beauty, portfolio/freelancer, clinic/doctor, gym/coach,
  artisan/services (AR/FR names). Arabic RTL / French per site and
  for the builder homepage (FR/AR toggle, compact mobile menu).
- **Editor** — business name, tagline, hero, services with DH prices
  (reorder up/down), phone/WhatsApp, city/address, multi-line opening
  hours, colour, language.
- **Colour themes (v2.1)** — Classic (Phase 2B look), Ocean, Emerald,
  Night; swatch picker in the editor, CSS variables on the public site,
  theme id validated server-side.
- **Links (v2.1)** — Google Maps / Instagram / Facebook buttons on the
  public site; official https links only, host allowlist server-side
  (javascript:/data:/lookalike hosts rejected), shown only when set.
- **Share tools (v2.1)** — copy link, WhatsApp share, and a QR code of
  the public `/s/:slug` URL (zero-dependency in-repo QR encoder, byte
  mode EC-M; SVG/PNG download for print). Owner-only endpoint.
- **SEO/social (v2.1)** — page title (70) + description (160) fields,
  canonical, Open Graph + Twitter card tags; og:image is the real logo
  or first gallery photo when present, never a stock image.
- **View counter (v2.1)** — counts only, no IPs/visitor tracking;
  owner preview excluded. Free sees the total, Pro sees last-7-days
  bars (daily series never sent to Free API responses).
- **Duplicate site (v2.1)** — unpublished copy with `-copie` slug,
  photos copied, views reset; plan site limit applies.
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
- **Admin** — usage totals (users/sites/photos/storage estimate/views/
  orders/payments), users/sites lists, suspend site (paused page) or
  user, photo moderation, one-time password-reset links, billing queue
  + ledger, Pro grants, export/import backup (export contains password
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
npm test              # 233 checks, zero-dependency runner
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
- **No drag-and-drop, multi-page, visitor analytics (only a simple
  view counter), AI text, e-commerce** — Phase 3 or out of scope.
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
- `docs/NEXT-UPDATE-PLAN.md` — Track A launch-ready / B v2.1 / C domains.
- `docs/V21-GATE.md` — v2.1 build/deploy gate report.
- `docs/NEON-SETUP.md` — owner step-by-step Neon + env setup.
- `docs/ENIGMA-CREST-LISTING.md` — store listing prep (not published).
- `docs/ROADMAP.md` — Phase 2 (sellable) and Phase 3 (grow).

## Layout

```
server.js            Node http server, API, renderer, storage adapters,
                     plans/billing/photos/trust pages, QR encoder (default-exports handler)
api/index.js         Vercel serverless entry, delegates to server.js
lib/qr.js            Zero-dependency QR encoder (byte mode, EC-M)
lib/trust-pages.js   Pricing/terms/privacy/contact pages AR/FR
vercel.json          Rewrites all routes to the function (?__path=...)
public/index.html    Landing + auth + dashboard + editor + billing + admin
public/app.js        Vanilla JS frontend (FR/AR i18n, photo compression)
public/styles.css    Responsive styles, bounded photo thumbnails
scripts/restore.js   Restore admin export into a local JSON store
tests/run-tests.js   Zero-dependency automated tests (233 checks)
docs/                Phase plans, gate reports, setup + listing prep
data/                Local JSON DB — git-ignored, never commit
```
