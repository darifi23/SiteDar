# Phase 1 — MVP plan and build record

Approved by Waha 2026-12-23. Local only in `~/workspace/website-builder-saas/`.
Zero-dependency Node.js (Node ≥ 18, built/tested on Node 24): vanilla
HTML/CSS/JS frontend + Node `http` server + JSON file DB under `data/`.
No deploy, no GitHub push, no spending/card, no real credentials.

## Scope IN

- Landing page: hero, 4 templates, Free/Pro pricing (manual, not connected), FAQ.
- Auth: signup / login / logout. Passwords scrypt-hashed (node `crypto`,
  per-user salt, timing-safe compare). httpOnly session cookie
  (`SameSite=Lax`, 7 days); only the SHA-256 hash of the session token is stored.
- Demo account seeded: `demo@sitedar.local` / `demo1234` (local demo only),
  with one published demo site `/s/demo-cafe`, placeholder number `212600000000`.
- Multi-tenant sites: every site has `ownerId`.
- Create site: 1 of 4 templates (Cafe/Restaurant, Salon/Beauty, Travel Agency,
  Portfolio/Freelancer), business name, unique slug, language ar/fr.
  Template defaults pre-fill tagline, hero, color and example services.
- Slug rules: 3–40 chars, lowercase letters/numbers/hyphens, no leading/trailing
  hyphen, reserved words rejected (`api`, `s`, `admin`, `login`, …),
  conflict with an existing slug rejected with 409.
- Editor (authenticated owner only): business name, tagline, hero title/text,
  phone/WhatsApp (digits, 8–15, international format), city/address, opening
  hours, primary color (hex), language ar (RTL) / fr (LTR), services list
  (name, description, price DH; add/remove, max 20), publish/unpublish toggle,
  preview link, delete. Save persists to the JSON DB.
- Public site `GET /s/:slug` only when published; unpublished or missing = 404.
  Renders hero / about / services / gallery (CSS gradients, no external images) /
  contact, WhatsApp `wa.me` button using the site's entered number, sticky
  header + floating WhatsApp button, mobile-responsive, all user content
  HTML-escaped (XSS-tested).
- `plan` field (`free`/`pro`) on user and site. Pro-only custom domain shown
  as a locked Phase 2 note in the editor and pricing — not faked.

## Scope OUT (later phases, not faked)

- Real wildcard subdomains and custom domains (Phase 2).
- Payments / plan enforcement (Phase 2, manual first).
- Image upload (Phase 2) — gradient placeholders only in MVP.
- Email verification, password reset (Phase 2).
- Production database/hosting (Phase 2 decision; JSON DB is local only).
- Drag-and-drop sections, multi-page sites, analytics, SEO tools, AI text
  generation (Phase 3).

## Data model (JSON DB, `data/db.json`)

- `users[]`: `id`, `name`, `email` (unique, lowercase), `salt`,
  `passwordHash` (scrypt), `plan` (`free`|`pro`), `createdAt`.
- `sessions[]`: `tokenHash` (SHA-256 of cookie token), `userId`,
  `createdAt`, `expiresAt`.
- `sites[]`: `id`, `ownerId`, `templateId`, `slug` (unique), `businessName`,
  `tagline`, `heroTitle`, `heroText`, `phone`, `whatsapp`, `city`, `address`,
  `openingHours`, `primaryColor`, `language` (`ar`|`fr`),
  `services[]` (`name`, `description`, `price`), `published`, `plan`,
  `createdAt`, `updatedAt`.

Writes are atomic (write temp file, then rename). This is a local-MVP store,
not a production database: no concurrency guarantees beyond a single process.

## Routes

| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/` , `/app.js`, `/styles.css` | – | Landing + app shell |
| GET | `/health` | – | `{ok:true}` smoke check |
| GET | `/s/:slug` | – | Public site if published, else 404 |
| GET | `/api/templates` | – | 4 template definitions (public fields) |
| POST | `/api/auth/signup` | – | Create account, set session cookie |
| POST | `/api/auth/login` | – | Login, set session cookie |
| POST | `/api/auth/logout` | cookie | Destroy session |
| GET | `/api/me` | yes | Current user |
| GET | `/api/sites` | yes | Own sites only |
| POST | `/api/sites` | yes | Create site (template, name, slug, language) |
| GET | `/api/sites/:id` | owner | Read own site |
| PUT | `/api/sites/:id` | owner | Update editor fields |
| POST | `/api/sites/:id/publish` | owner | Publish/unpublish |
| DELETE | `/api/sites/:id` | owner | Delete own site |

## Tenant isolation rules

1. Every site carries `ownerId`; there is no global/admin read in the MVP.
2. List endpoints filter by `ownerId === currentUser.id` server-side.
3. Read/update/publish/delete resolve the site by `id AND ownerId`; a site
   owned by another tenant returns **404** (same as missing) so existence and
   content never leak. The spec allowed 403/404; 404 is the safer choice.
4. Slugs are globally unique (public namespace) — creating a slug another
   tenant owns returns 409 without exposing their site data.
5. Public `/s/:slug` exposes only published sites and only presentation
   fields; owner email/id are never rendered.
6. All user content is HTML-escaped on the public page and in the dashboard.

These rules are covered by automated tests (cross-tenant GET/PUT/publish/
DELETE, list isolation).

## Exit-gate checklist

- [x] Docs: README, PHASE0, PHASE1-MVP-PLAN, ROADMAP
- [x] Landing with hero, 4 templates, Free/Pro pricing, FAQ
- [x] Signup/login/logout, scrypt passwords, httpOnly cookie, demo seeded
- [x] Tenant isolation enforced + tested
- [x] 4 templates creatable; slug validation + conflict tested
- [x] Editor saves all specified fields; services add/remove
- [x] Published site 200 / unpublished 404; edit reflects publicly
- [x] XSS escaping tested on public page
- [x] Automated tests pass (`npm test`) — exact counts in the delivery report
- [x] Live local smoke check with curl (landing, login, create+publish, public)
- [x] Responsive CSS inspected (viewport meta, 820px/520px breakpoints)
- [ ] **Waha's phone check — pending after delivery, not claimed done**
- [ ] Phase 2 approval — Waha's decision, not started
