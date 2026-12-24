# Phase 2B Gate — SiteDar Website Builder SaaS

Date: 2026-12-23 (overnight build, Waha approval 22:24 until tomorrow).
Scope: photos, plans + manual billing, trust pages, push-ready +
listing prep, redeploy free staging. Coordinator handles public GitHub
+ YouCan — **nothing pushed, nothing published** in this phase.
No card/spending/ads/domain purchase, no secrets in code/chat.

## Staging redeploy — done, GET-verified live

- Same Vercel project `sitedar-staging`
  (`prj_bcjHbGv97Rl7GxHxLl43ovKB6uKC`), team plan **hobby/free**
  re-verified before deploying, **no card asked or added**.
- Deployment `dpl_Ga7EejetUvPFRaAc94WwFUCxCznv` → **READY**, target
  production, alias https://sitedar-staging.vercel.app (public).
  Files uploaded individually then referenced by SHA (inline payload
  exceeded the CLI argument limit): `server.js`, `api/index.js`,
  `vercel.json`, `package.json`, `public/*`, `README.md`.
  `data/db.json` NOT deployed.
- Live GET verification: `/health` 200
  `{"phase":2,"stage":"2B","db":"json-local","emailConnected":false,"payment":"manual"}`;
  `/` 200 (menu, pricing link, no stale 2B-locked copy);
  `/pricing`, `/terms`, `/privacy`, `/contact`, `/pricing?lang=ar`
  all 200; `/api/templates` 200 travel-first.
- **Live POST journey NOT completed**: the disposable
  signup→create→photo→publish→billing script hit an approval timeout
  (headers timeout) before the signup step returned, and was not
  retried. Whether that disposable account was created is unknown; it
  would live only in the ephemeral staging store. The same journey is
  proven locally (189/189 tests + local smoke below). Waha's morning
  phone test is the live POST proof — see checklist. Admin confirm on
  staging also remains for Waha (his `ADMIN_EMAIL` account was not
  touched or created by this build).

## What was built

1. **Photo upload** — logo + gallery per site. Client canvas
   compression (max 1200px gallery / 600px logo, JPEG/PNG re-encode),
   server validation by magic bytes (JPEG/PNG/WebP, declared type must
   match content, ≤900 KB stored). Stored as data URLs in the site
   record (JSON + Neon jsonb compatible; object storage later).
   Editor: bounded thumbnails (fixed-height cropped, mobile-safe),
   upload/replace/remove. Public site: logo in header, real gallery,
   gradient fallback, alt text escaped, only validated data URLs
   rendered. Owner-only upload/delete (cross-tenant 404); admin can
   remove any photo (moderation).
2. **Plans enforced server-side** — Free: 1 site, 3 gallery photos, no
   logo, SiteDar badge on public site. Pro: 5 sites, logo, 12 gallery
   photos/site, no badge. Existing users default Free. Expiry + 7-day
   grace: sites stay live with dashboard warning; past grace public
   sites show a polite paused page, nothing deleted, editor/billing/
   export still accessible. Downgrade hides over-limit logo/photos
   publicly, keeps them stored.
3. **Manual billing** — pricing page + in-app billing view (AR/FR):
   Pro 49 DH/month (4900 centimes) / 490 DH/year (49000), done-for-you
   499 DH note, all labelled hypothesis/early access. Order →
   payment-reference submission → admin confirm/reject queue.
   Confirm is idempotent (double-confirm returns same payment, no
   double extension), appends to a payments ledger (amountCentimes,
   method, reference, periodStart/End, recordedBy), renewals extend
   from current expiry. Admin manual grant = zero-amount ledger entry.
   User sees plan status/expiry/orders/payments. No bank details are
   published anywhere; instructions are given after ordering.
4. **Trust pages** — `/pricing`, `/terms`, `/privacy`, `/contact` in
   Arabic (RTL) and French: early-access honesty, manual payment,
   ephemeral-data-until-Neon disclosure, no invented testimonials,
   clients, contact details or numbers.
5. **Push-ready** — `.gitignore` (data/, .env*, node_modules, logs,
   exports), secret scan clean (only documented local demo creds,
   test passwords, and a placeholder example connection string in
   docs), personal email removed from docs, README rewritten for a
   public repo, `docs/ENIGMA-CREST-LISTING.md` prepared (AR/FR/EN
   copy, 49 DH early-access first-month price recommendation with
   reasoning, delivery/activation steps, publish checklist).

## Tests — 189 passed, 0 failed (`node tests/run-tests.js`)

Phase 1 + 2A regression: 124/124 (landing 5, templates 6, demo 2,
auth 11, slug 7, isolation 8, publish 9, editor 8, xss 3, polish 6,
admin 14, reset 12, backup 7, ratelimit 3, production 8, neon 13,
persistence 2). One harness change: the 4-template regression user is
granted Pro first, because Free is now 1 site — assertions unchanged.

New Phase 2B: plans 12, photos 16, billing 18, expiry 9, trust 10
(= 65). Covers magic-byte/mismatch/oversize/GIF rejection, Free/Pro
site+photo+logo limits, badge on/off, order→reference→confirm
idempotency, renewal extension math, reject flow, grant ledger,
exact centime totals, grace/expired pause, downgrade hiding,
tenant isolation on photos/billing, admin queue authz (401/403),
trust pages AR/FR.

Local smoke (real server, temp DB): health stage 2B, pricing/terms
200, signup Free → create travel site → photo upload → publish →
public page with photo + badge → monthly order 4900 → reference →
admin confirm → Pro with expiry → public badge gone. All passed.

## Honest limits / not connected

- **Neon still not connected** — staging DB ephemeral JSON
  (`db:"json-local"`); accounts/sites/photos/orders may reset.
  Connect before real customers/orders (docs/NEON-SETUP.md).
- **Email not connected** — reset links admin-generated.
- **Manual payment only** — instructions channel + exact wording are
  Waha's decision; nothing invented in app or listing copy.
- **Live POST journey + admin confirm on staging not proven** (above);
  proven locally. Waha phone test pending.
- Name SiteDar unchecked (domain/trademark); domains = Phase 2C.
- Photo data URLs grow the DB (~1.2 MB base64 per max-size photo);
  object storage is the later optimization.
- Pricing remains a hypothesis until prospect validation.

## Waha morning checklist

1. Phone-test https://sitedar-staging.vercel.app: sign up with the
   `ADMIN_EMAIL` address (becomes admin), create travel site, upload
   gallery photos, publish, open public link (photo + badge), create
   Pro order + submit reference, confirm it in Admin → Facturation,
   check badge gone + logo upload unlocked.
2. Neon: create free project `sitedar`, paste `DATABASE_URL` into
   Vercel env yourself (never in chat), ask for redeploy, verify
   `/health` `db:"neon"` and data survives a redeploy.
3. Decisions: payment-instructions channel/wording, keep SiteDar name
   or rename, validate 49 DH pricing with prospects, approve
   coordinator's GitHub push + YouCan listing (blockers in
   docs/ENIGMA-CREST-LISTING.md).
