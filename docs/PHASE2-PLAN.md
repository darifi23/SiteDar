# Phase 2 Plan — SiteDar (working name) Website Builder SaaS

Status: plan requested by Waha 2026-12-23 ("Start Phase 2 plan"); defaults
approved; **Phase 2A built + redeployed 2026-12-23** (see
`docs/PHASE2A-GATE.md`), then **Phase 2B built + redeployed overnight
2026-12-23** under Waha's overnight approval (see `docs/PHASE2B-GATE.md`:
photos, plans, manual billing, trust pages, tests 189/189, staging
stage 2B GET-verified live, live POST journey pending Waha's phone
test). Live Neon still not connected (Waha's secret step). 2C not
started. Each sub-phase stops at its gate.

Phase 1 state entering Phase 2: MVP built locally (tests 61/61), free staging
live at https://sitedar-staging.vercel.app (Vercel Hobby, no card), Waha
phone-tested 2026-12-23 — logged in on his phone, homepage clean, verdict:
"good for the beginning, new versions and updates after."

## Phase 2 goal

Turn the demo into something a real pilot customer can use and pay for
manually, without breaking Waha's rules: **free / no-card hosting, secrets
never in chat, no spending without explicit approval.**

A Phase 2 customer can: sign up, build a site with their real photos,
publish it at a shareable address, keep their data permanently (no resets),
recover their password, and upgrade to Pro by manual payment recorded by
Waha as admin.

## Explicitly NOT in Phase 2

- Drag-and-drop / free-form canvas editor (Phase 3, guarded sections only).
- E-commerce checkout, inventory, COD orders (YouCan/COD territory).
- Online card payment gateway (manual payment first; MAD gateway unverified).
- Buying a domain, ads, or any paid plan — separate explicit decision.
- Unofficial WhatsApp automation. The WhatsApp button stays click-to-chat.
- Multi-page sites, analytics, AI text (Phase 3).

## Split into three gated sub-phases

Phase 2 is too big for one build. It is split so Waha gets a working,
phone-testable version at each gate and can stop or redirect cheaply.

### Phase 2A — Solid foundation (local build, then same free staging)

Goal: data stops resetting and the product feels finished on a phone.

1. **v1.1 polish from Waha's screenshot**
   - Compact mobile menu (top nav currently wraps into 2 rows on phone).
   - Fix outdated labels: "démo locale / Phase 1 locale" → staging wording.
   - Arabic (RTL) option for the builder homepage, not only customer sites.
   - Nicer template preview cards.
2. **Real database** — replace ephemeral JSON with a permanent free database.
   - Recommended default: **Neon Postgres free** (Waha already has a Neon
     account from TRAVELOS; permanent free tier, no card; works with Vercel
     serverless). Alternative: his existing MongoDB Atlas cluster.
   - Keep a storage-adapter layer so local tests still run without cloud
     credentials; local JSON remains the dev/test store.
   - Connection string is entered by Waha himself in Vercel environment
     settings — never in chat, never committed.
   - Tables/collections: users, sessions, sites, (later) payments, uploads.
   - Backup/export: admin export of all data as JSON; restore tested locally.
3. **Password reset + email verification (if a free email route verifies)**
   - Candidate: a free-tier transactional email provider — free limits,
     sender-domain requirements and card gate **must be verified at build
     time** before promising it. Sending from a real domain may need the
     domain decision in 2C; until then, fallback is admin-assisted reset
     (Waha resets a pilot customer manually from the admin panel).
4. **Admin basics** — Waha-only admin view: list users/sites, suspend a
   site, reset a password, export data. Admin account created by Waha;
   demo account removed/disabled before any real pilot.
5. **Abuse basics** — rate limits on signup/publish, reserved-slug list
   (exists), suspend-site switch, report contact on public sites.

Exit gate 2A: tests pass (Phase 1 suite + new DB/admin/reset tests), staging
redeployed free/no-card, Waha signs up on his phone, creates + publishes a
site, and it is still there after a redeploy/cold start (data persistence
proven, not claimed).

### Phase 2B — Sellable (local build, then staging)

Goal: a pilot can pay manually and get Pro value.

1. **Photo upload** — logo + gallery photos per site.
   - Limits: file type/size caps, client-side compression before upload,
     placeholder fallback, delete/replace.
   - Storage candidate must be verified free/no-card at build time
     (e.g. Vercel Blob free allowance or Cloudinary free tier — limits and
     card gate checked then, not assumed now). If no free route verifies,
     report honestly; do not add a card.
   - Moderation: admin can remove a photo / suspend the site.
2. **Plans + manual payment**
   - Free: 1 site, platform address `/s/:slug`, 4 templates, WhatsApp
     button, SiteDar badge.
   - Pro (hypothesis to validate): 49 DH/month or 490 DH/year — photo
     uploads, more templates when they exist, badge removal, custom domain
     when 2C lands.
   - Done-for-you service (hypothesis): 499 DH one-time, Waha builds the
     site; then Pro renewal. This may be the real money at the start.
   - Manual payment record: amount, method (transfer/cash/agency), date,
     period covered, recorded by admin; expiry + grace period; on
     non-payment the site pauses with a polite page — never deleted.
   - Every amount stored as integer centimes; payment state is explicit
     (paid period vs pending), never inferred.
3. **More templates only if a segment asks** — clinic, gym, artisan are
   candidates; each new template needs a real prospect reason.
4. **Trust pages** — terms, privacy note, contact, pricing page in
   Arabic/French. No invented testimonials, client logos or numbers.

Exit gate 2B: one pilot (can be Waha's own test business) live with real
photos, one manual Pro payment recorded end-to-end in admin, expiry/grace
behaviour tested, Waha phone-verified.

### Phase 2C — Real addresses (only after Waha's domain decision)

Goal: `slug.<platform-domain>` and customer custom domains.

- Requires a domain Waha controls. **Domain purchase is spending** — needs
  his explicit approval, chosen name, and budget first. Name/domain/
  trademark availability for SiteDar (or the chosen name) checked before
  any purchase; nothing is bought by this plan.
- Wildcard subdomain + wildcard TLS support on the free host must be
  verified at that time (free tiers often restrict wildcards/custom
  domains). If the free route cannot do it, options are reported honestly:
  keep `/s/:slug`, use per-site subdomains within free limits, or Waha
  decides on a paid step — never a silent card.
- Custom domain (Pro): DNS instructions in Arabic/French, ownership
  verification, HTTPS, domain→site resolution, renewal/expiry handling.
- `/s/:slug` keeps working as fallback/redirect forever.

Exit gate 2C: one pilot live on a real subdomain with HTTPS, one custom
domain connected end-to-end (can be a domain Waha already owns), old
`/s/:slug` links still work.

## Data model changes (2A/2B)

- `users`: + `role` (user/admin), `emailVerifiedAt`, `plan`,
  `planExpiresAt`, `suspendedAt`.
- `sites`: + `logoUrl`, `gallery[]` (photo refs), `suspendedAt`,
  `customDomain` (2C, nullable, unique), badge visibility by plan.
- `payments` (2B): id, userId, amountCentimes, method, paidAt,
  periodStart, periodEnd, recordedBy, note. Append-only; corrections are
  new records, not edits.
- `uploads` (2B): id, siteId, ownerId, storageKey, sizeBytes, createdAt.
- Sessions stay server-side, httpOnly, Secure on HTTPS, SameSite=Lax
  (same-origin staging already proves this shape).

## Security rules carried through Phase 2

- Tenant isolation on every site/photo/payment query (ownerId checked
  server-side; cross-tenant = 404, as Phase 1 tests already prove).
- Passwords scrypt-hashed (exists); reset tokens hashed, single-use,
  short expiry; rate limits on auth endpoints.
- Uploads: type/size validation server-side, random storage keys, no
  executable content served from the app origin.
- Secrets (DB URL, email/storage keys) entered by Waha in hosting settings
  only; never in chat, code, or this repo.
- Demo account and placeholder number removed before real pilots.

## Validation before building billing (cheap, do in parallel)

Pricing is still a hypothesis. Before 2B billing work, Waha talks to
5–10 cafe/salon/travel-agency owners with the staging link:
Would you pay 49 DH/month? 490 DH/year? Or only one-time done-for-you?
Their answers can flip the model — that is a feature of the plan, not a
delay. Muse can prepare the Darija/French pitch + questions on request.

## Decisions for Waha (recommended defaults in bold)

1. **Name:** **keep SiteDar as working name** until the 2C domain check,
   or choose another now (SiteSouk, DarSite, Mawqi3i, SiteBladi — all
   unchecked).
2. **First segment:** **travel agencies first** (Waha's contacts/experience,
   ADRAR/Loqman world), salons second — or all four equally.
3. **Database:** **Neon Postgres free (new project for SiteDar)** or his
   existing MongoDB Atlas cluster.
4. **Pricing to validate:** **Free / Pro 49 DH-month or 490 DH-year /
   done-for-you 499 DH**, manual payment first.
5. **Build order:** **approve 2A local build now** (polish + real DB +
   admin), redeploy same free staging, phone test — then decide 2B.

## Risks specific to Phase 2

- Free-tier limits (DB storage/compute, photo storage, email sends) can
  cap pilots; measure usage in admin from day one.
- Email sending without an owned domain may land in spam or be blocked;
  admin-assisted reset is the honest fallback until 2C.
- Manual payment chasing eats time; annual pricing + grace + pause page
  are the mitigations, priced into done-for-you.
- Support burden from non-technical pilots; keep the editor narrow.
- Name/domain/trademark conflict discovered late; check before branding.
