# v2.1 Gate — SiteDar Website Builder SaaS (Track B)

Date: 2026-12-24. Waha approved "Build v2.1 product update first"
(Track B of docs/NEXT-UPDATE-PLAN.md, ahead of Track A Neon).
Scope: exactly Track B. **Nothing pushed to GitHub, nothing published
on YouCan, no card/spending/ads/domain.** Push waits for Waha's phone
verdict + separate approval. Neon/email remain not connected; pricing
labels remain hypothesis/early-access/manual-payment.

Plain sentence: SiteDar lets a Moroccan small business publish a
one-page Arabic/French site with WhatsApp contact in minutes; owners
would pay Pro 49 DH/month (hypothesis); permanent data (Neon) and real
payment are still not connected.

## Staging redeploy — done, GET-verified live

- Same Vercel project `sitedar-staging`
  (`prj_bcjHbGv97Rl7GxHxLl43ovKB6uKC`), team plan **hobby/free**
  re-verified before deploying, **no card asked or added**.
- Deployment `dpl_8mp1NwZ96xNBHv44AXfGsYQLWgFc` → **READY**, target
  production, aliases include https://sitedar-staging.vercel.app.
  Files uploaded individually by SHA: `server.js`, `lib/qr.js`,
  `lib/trust-pages.js`, `api/index.js`, `vercel.json`, `package.json`,
  `public/*`, `README.md`. `data/db.json` NOT deployed.
- Live GET verification: `/health` 200
  `{"phase":2,"stage":"2.1","db":"json-local","emailConnected":false,"payment":"manual"}`;
  `/` 200 (7 templates copy + v2.1 editor fields); `/api/templates`
  200 — 7 templates travel-first (travel, cafe, salon, portfolio,
  clinic, gym, artisan) + 4 themes; `/pricing` 200 (49 DH hypothesis,
  manual payment, 7 modèles).
- **Live POST journey NOT completed**: the disposable
  signup→clinic→theme/links/SEO→publish→public→QR→views→delete script
  hit an approval timeout (headers timeout) at the signup step and was
  not retried, per approval rules. Whether that disposable account was
  created is unknown; it would live only in the ephemeral staging
  store. The same journey is proven locally (233/233 tests + local
  smoke below). Waha's phone test is the live POST proof.
- Live mobile screenshot could not be captured (headless Chrome in
  this environment cannot reach the external staging URL); local
  mobile-width screenshots (390px) of landing + a Night-theme public
  site were visually proofed instead — clean single-row topbar, no
  overflow, bounded cards/thumbnails.

## What was built

1. **Templates (7)** — added clinic/doctor 🩺, gym/coach 🏋️,
   artisan/services 🔧 with AR/FR names and sensible DH-priced default
   services. Travel stays featured first; existing sites unaffected
   (new fields default on read).
2. **Colour themes (4)** — Classic (exact Phase 2B look: template hero
   + site primaryColor), Ocean, Emerald, Night. Editor swatch picker
   (radio group), public site via CSS variables + `data-theme`, theme
   id validated server-side (invalid → 400).
3. **Hours + links** — opening hours is now multi-line free text
   (500 chars, rendered line-by-line escaped). Google Maps /
   Instagram / Facebook URL fields: https only, no URL credentials,
   host allowlist (google.com/maps, maps.google.com,
   maps.app.goo.gl, goo.gl/maps; instagram.com; facebook.com/fb.com).
   javascript:/data:/http/lookalike hosts rejected 400. Buttons render
   on the public site only when set, re-validated at render.
4. **Share tools + QR** — dashboard per site: copy link, WhatsApp
   share (wa.me/?text=), QR panel with SVG/PNG download. QR encoder
   written in-repo (`lib/qr.js`, zero deps): byte mode, EC level M,
   versions 1–10, mask chosen by penalty scoring. Owner-only
   `GET /api/sites/:id/qr` (+ `?format=svg` download).
   QR correctness proof: (a) independent re-extraction script —
   format BCH valid, unmask + zigzag extraction + de-interleave
   reproduces the exact payload and every block's Reed-Solomon
   syndrome is zero, versions 1–10 incl. UTF-8; (b) a real decoder
   (zxing-cpp) read the rendered QR PNG back as the exact public URL.
   Camera scan with Waha's phone is still the final proof.
5. **SEO/social** — seoTitle (70) / seoDescription (160) fields with
   server caps, `<title>`, meta description, canonical `/s/:slug`
   (absolute when origin known), Open Graph + Twitter card tags,
   og:locale ar_MA/fr_MA. og:image = real logo (Pro) or first gallery
   photo when present, otherwise omitted — never a stock image.
   Everything escaped (script/quote payloads tested).
6. **View counter** — counts only: no IPs, no visitor IDs, no counting
   cookies. Increments on published public page loads; the owner's
   logged-in preview is excluded; suspended/expired-paused pages do
   not count. Total + daily buckets (30 days, UTC) on the site record.
   Free dashboard/API: total only (daily series never included in a
   Free response). Pro: total + last-7-days mini bars. Owner edits
   cannot forge counts (server restores stored values on PUT).
7. **Duplicate site** — owner-only, plan site limit enforced (Free
   blocked 403 PLAN_LIMIT), slug auto-suffixed `-copie`, `-copie-2`…,
   unpublished copy, photos deep-copied with new ids, views reset,
   suspension cleared. **Service reorder** up/down in the editor,
   persisted in saved order.
8. **Admin usage** — `GET /api/admin/usage` (admin-only) + Admin UI
   card: users/admins/Pro users, sites/published/suspended, photos,
   estimated storage bytes, total views, orders by status, payments
   count + total centimes, DB mode.
9. Health stage marker → `2.1` (phase stays 2). Landing/pricing copy
   updated 4 → 7 templates. QR + trust pages extracted to `lib/`
   (also keeps each deploy file under the CLI argument limit).

## Tests — 233 passed, 0 failed (`node tests/run-tests.js`)

Regression 189/189 kept (two expectation updates: 7 templates, health
stage 2.1). New v2.1: 44 checks —
v21-templates 5, v21-themes 4, v21-links 10, v21-seo 4, v21-qr 5,
v21-views 5, v21-duplicate 5, v21-reorder 2, v21-admin 4.
Covers new templates listed/creatable (clinic/gym/artisan, AR+FR
names), theme validation + public CSS vars, good/bad Maps/Instagram/
Facebook URLs (javascript:, data:, http, lookalike hosts, credential
URLs), hours multiline escaping, SEO/OG/Twitter escaping + caps +
canonical + og:image absent/present, QR owner-only/cross-tenant 404/
unauth 401/SVG download/encoder structure, view increments + owner
exclusion + Free/Pro daily gating, duplicate slug/unpublished/limit/
isolation, service reorder persistence, admin usage authz + totals
matched against the store.

Local smoke (real server, temp DB): health 2.1 → signup → create gym
→ Night theme + hours + Instagram/Maps + SEO → publish → public page
(theme/hours/social/OG) → QR SVG → views counted. All passed.
Mobile screenshots (390×844, headless Chrome, local): landing with 7
template cards and Night-theme public site visually proofed.

Secret scan: clean — only documented local demo creds, test passwords,
mock Neon URL in tests, placeholder example in docs; no real phone
numbers (placeholder 212600000000 only).

## Honest limits / not connected

- **Neon still not connected** — staging DB ephemeral JSON
  (`db:"json-local"`); accounts/sites/photos/views may reset.
  Connect before real customers/orders (docs/NEON-SETUP.md) — Track A.
- **Email not connected** — reset links admin-generated.
- **Manual payment only** — instructions wording still Waha's decision.
- **Live POST journey + admin confirm on staging not proven** (above);
  proven locally. Waha phone test pending (incl. QR camera scan).
- Name SiteDar unchecked (domain/trademark); domains = Phase 2C.
- og:image is a data URL (photos stored in the site record); some
  social scrapers may not fetch data-URL images — real hosted image
  URLs come with object storage later.
- View counter is a simple counter (reloads count, bots count) — not
  analytics. Daily buckets use UTC dates.
- Pricing remains a hypothesis until prospect validation.

## Waha phone checklist

1. Open https://sitedar-staging.vercel.app — check 7 templates,
   sign up (admin email = admin), create a clinic/gym/artisan site.
2. Editor: pick a theme (try Night), write multi-line hours, add
   Maps/Instagram/Facebook links, SEO title/description, reorder
   services with ↑/↓, save, publish, open the public link.
3. Dashboard: copy link, WhatsApp share, open QR and **scan it with
   your camera**, download SVG/PNG. Check the view counter goes up
   when someone else opens the site (your own preview doesn't count).
4. Duplicate a site (Pro) and check the copy is a draft; Admin →
   usage totals at the top.
5. Send screenshot/verdict. Then decide: push v2.1 to GitHub, fixes
   first, or Track A Neon next.
