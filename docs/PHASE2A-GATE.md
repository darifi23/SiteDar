# Phase 2A Gate — SiteDar Website Builder SaaS

Date: 2026-12-23. Scope approved by Waha: defaults (SiteDar working name,
travel agencies first, Neon free database, Pro 49 DH/month hypothesis),
**build Phase 2A local**, then **redeploy free staging** for his phone test
(approved same day). No GitHub push, no card/spending, no account creation,
no real secrets. 2B/2C not started.

## Staging redeploy — 2026-12-23 (done, verified live)

- Same Vercel project `sitedar-staging`
  (`prj_bcjHbGv97Rl7GxHxLl43ovKB6uKC`, team plan **hobby/free** verified,
  **no card asked or added**), inline file deployment, target production,
  deployment `dpl_F7jrxzz7Un2xxKLdPmUjX5GjVWy5` → **READY**, alias
  https://sitedar-staging.vercel.app (public, no Vercel login).
- Files deployed: `server.js`, `api/index.js`, `vercel.json`,
  `package.json`, `public/*`, `README.md` (pre-redeploy README copy;
  local README is newer — cosmetic only). `data/db.json` NOT deployed.
- `ADMIN_EMAIL` (owner address) set in Vercel env (plain, production +
  preview) before redeploy, so Waha's signup becomes admin.
- Local tests re-run before deploy: **124/124**.
- Live GET verification: `/` 200 (single-row topbar, hamburger
  `menu-toggle`, FR/AR `lang-toggle`, 3× "version de test", 0×
  "démo locale", 0× "Phase 1 locale"); `/health` 200
  `{"phase":2,"db":"json-local","emailConnected":false}`;
  `/app.js` 200, `/styles.css` 200; `/api/templates` 200
  (travel, cafe, salon, portfolio — travel first);
  `/api/me` unauthenticated 401; `/s/demo-cafe` **404 as expected**
  (production mode seeds no demo accounts/site).
- Live POST verification (disposable account): signup 201 → `/api/me`
  200 → create travel site 201 → unpublished public 404 → publish 200 →
  public page 200 with business name → delete site 200 → public 404.
  Disposable user remains in the ephemeral staging store (no account
  deletion endpoint; data resets with the instance anyway).
- **Neon still NOT connected**: staging DB is ephemeral JSON in `/tmp`;
  accounts/sites may reset on cold start. Phone test only.

## What was built

1. **v1.1 polish**
   - Compact single-row topbar at 390px: logo + FR/AR toggle + hamburger;
     nav becomes a dropdown panel (fixes Waha's screenshot wrap into 2 rows).
   - Stale labels replaced: "version de test / نسخة تجريبية" everywhere;
     Phase references corrected (photos/plans = 2B, domains = 2C).
   - Arabic RTL builder homepage: FR/AR toggle, persisted in
     `localStorage` (`sitedar-lang`), `dir`/`lang` switch, full landing +
     auth/dashboard/editor strings in Arabic.
   - Nicer template preview cards (browser mock bar, skeleton lines);
     **travel template featured first**, all 4 kept.
2. **Database adapter (async interface)**
   - `JsonStore`: local/test default, existing behavior preserved.
   - `NeonStore`: when `DATABASE_URL` is present, Neon Postgres via the
     serverless HTTP SQL endpoint (global fetch, zero dependencies).
     Tables `sitedar_users/sessions/sites/reset_tokens`
     (`id` text PK, `uniq` text + unique index, `data` jsonb), created
     idempotently on init. Unique keys: lower(email), slug, tokenHash.
   - `/health` reports `db: "json-local" | "neon"`, `phase: 2`,
     `emailConnected: false` — never any secret.
   - **Live Neon is NOT connected.** Adapter is mock-tested only (below).
     Connection steps for Waha: `docs/NEON-SETUP.md`.
3. **Admin basics**
   - `user.role` (user/admin). Local JSON mode seeds demo user +
     `admin@sitedar.local / admin1234` (local only).
   - Production mode (`DATABASE_URL` set or `NODE_ENV=production`):
     **no demo seeding**; signup/login with `ADMIN_EMAIL` env email gets
     role admin.
   - Admin API + UI (`#/admin`): list users (no hashes) / sites,
     suspend/unsuspend site (public polite paused page, content hidden),
     suspend/unsuspend user (login 403, sessions killed), generate
     one-time reset link, export JSON, import/restore with
     `confirm="RESTORE"` guard. Non-admin 403, unauthenticated 401.
4. **Password reset + email verification plumbing**
   - Hashed, single-use, 1-hour reset tokens; reset invalidates sessions.
   - Email provider **NOT connected** (labelled in UI/docs/health):
     local mode returns the link for testing; production request-reset
     returns a generic message (no email-existence leak, no token) and
     the admin generates the link to send manually.
   - `emailVerifiedAt` + verify token endpoint; login never blocked.
5. **Rate limits** — in-memory per-IP: login 20, signup 10, reset 5,
   publish 60 per 15 min; 429 + `Retry-After`, clear message.
6. **Backup/restore** — admin export JSON (contains password hashes:
   keep secret), admin import with confirmation, plus
   `scripts/restore.js <export.json> [target-db.json]` for local JSON.
   Round-trip tested into a fresh store (login + sites reproduced).

## Tests — 124 passed, 0 failed (`node tests/run-tests.js`)

Phase 1 areas unchanged and passing: landing 5, templates 6, demo 2,
auth 11, slug 7, isolation 8, publish 9, editor 8, xss 3, persistence 2
(= 61). New Phase 2A areas: polish 6, admin 14, reset 12, backup 7,
ratelimit 3, production 8, neon 13 (= 63). Total **124/124**.

Neon tests run against a local mock of the Neon HTTP SQL endpoint:
init DDL (4 tables + unique indexes), connection-string header sent,
insert/select/update/delete round-trip through the real API
(signup → create → publish → public page → edit → delete), duplicate
slug 409, unique violation 23505 surfaced as `UNIQUE_CONFLICT`,
session persistence, no demo seeding in DATABASE_URL mode.

Local server smoke (curl, real server): see gate report in chat —
home, health, demo login, admin login, create+publish, admin suspend,
public paused page.

## Mock / not connected (honest)

- **Live Neon: not connected.** No credentials exist; mock-tested only.
  Staging runs the Phase 2A build with ephemeral JSON until Waha does
  `docs/NEON-SETUP.md`.
- **Email: not connected.** Reset/verify links are admin/local only.
- Photos, plans, payments: Phase 2B, not built. Domains/subdomains:
  Phase 2C, not built. Pricing remains a hypothesis.
- Rate limiter is in-memory per instance (best-effort on serverless).
- Name SiteDar still unchecked (domain/trademark).

## Exact next steps for Waha

1. **Phone-test staging** (redeployed 2026-12-23): open
   https://sitedar-staging.vercel.app, sign up with the `ADMIN_EMAIL` address
   (becomes admin via `ADMIN_EMAIL`), check menu + Arabic toggle,
   create a travel site, publish, open its public link, check admin.
2. **Neon setup** per `docs/NEON-SETUP.md`: create free project
   `sitedar`, paste `DATABASE_URL` into Vercel env yourself (never in
   chat; `ADMIN_EMAIL` is already set), then redeploy and verify
   `/health` shows `"db":"neon"` and data survives a redeploy.
3. Then decide Phase 2B (photos + manual-payment plans) — separate
   approval, after pricing validation with prospects.
