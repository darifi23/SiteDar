# Next Update Plan — SiteDar (after Phase 2B push)

Status: plan requested by Waha 2026-12-24 ("Plan the next update").
**Update 2026-12-24: Waha chose "Build v2.1 product update first" —
Track B built ahead of Track A (see docs/V21-GATE.md). Track A (Neon +
phone proof) and Track C (domains) still pending, each needing his
approval. v2.1 push waits for his phone verdict + separate approval.

Where we are: Phase 2B live at https://sitedar-staging.vercel.app
(photos, Free/Pro plans, manual billing, trust pages), pushed to public
github.com/darifi23/SiteDar (main, dd09c82, tests 189/189).
Honest limits: Neon not connected (data can reset), email not connected,
manual payment instructions undecided, SiteDar name/domain unchecked,
49 DH/month pricing is a hypothesis, Phase 2B phone test pending.

Plain sentence: SiteDar lets a Moroccan small business publish a one-page
Arabic/French site with WhatsApp contact in minutes; owners would pay
Pro 49 DH/month (hypothesis); data permanence and real payment are the
parts not connected yet.

## Recommended order: A → B → C

### Track A — Launch-ready (do first, mostly Waha's taps + small fixes)

Goal: safe to show real prospects and take a first manual order.

1. Neon connect (Waha's secret step, Muse guides tap by tap):
   free project `sitedar`, paste DATABASE_URL in Vercel himself
   (never chat), stop if a card is asked. Muse redeploys and verifies
   health db:"neon", signup/admin, create/publish, and data surviving
   a redeploy before calling it permanent.
2. Waha Phase 2B phone proof: admin signup, travel site, photo upload,
   publish (photo + badge), Pro order + reference, admin confirm,
   badge gone + logo unlocked. Screenshot/verdict; bugs fixed same track.
3. Payment-instructions wording (Waha decision): which channel buyers
   use (bank transfer / cash agency / WhatsApp contact first) and exact
   text shown after ordering. No bank details invented; Waha supplies
   the real wording/details through app settings, not chat secrets.
4. Pricing validation pack: Darija/French pitch + 6 questions for
   5-10 travel/cafe/salon owners (49/mo? 490/yr? 499 done-for-you?
   199 early-access on Enigma Crest?). Muse prepares; Waha talks.
5. YouCan listing decision: SiteDar 199 DH early-access was presented
   2026-12-24 (12 months, manual activation); publish only after
   Neon + phone proof, with honest limits on the listing.

Exit gate A: data permanent and proven, phone journey proven by Waha,
payment wording live, validation conversations started. No real order
taken before this gate.

### Track B — Product update v2.1 (approved 2026-12-24, built first)

Goal: sites look richer and owners share them easily. All local-first,
tests, redeploy free staging, phone test, then push with approval.

1. More templates: clinic/doctor, gym/coach, artisan/services
   (travel stays featured first).
2. Colour themes per site (3-4 palettes, preview in editor).
3. Opening hours + Google Maps link + Instagram/Facebook links fields.
4. Share tools: QR code for the public site link (download/print),
   copy-link + WhatsApp share buttons in dashboard.
5. SEO/social: page title/description fields, Open Graph tags so the
   link previews nicely on WhatsApp/Facebook.
6. Simple view counter per site (counts only, no visitor tracking),
   shown in dashboard; Free total, Pro last-7-days.
7. Duplicate site + reorder services (up/down), editor polish from
   Waha's phone feedback.
8. Admin: usage totals (users, sites, photos, storage estimate) to
   watch free-tier limits.

Out of scope for v2.1: drag-and-drop, multi-page, e-commerce,
online card gateway, AI text, unofficial WhatsApp automation.

Exit gate B: tests green (189 + new), live staging verified,
Waha phone verdict, push approved separately.

### Track C — Phase 2C real addresses (Waha domain decision)

Goal: slug.<platform-domain> and customer custom domains (Pro).

- Needs: final name decision, domain/trademark availability check,
  explicit domain budget + purchase approval (spending), verification
  that the free host supports wildcard subdomains + TLS/custom domains.
- If free route cannot do it: report options honestly (keep /s/:slug,
  per-site subdomains in free limits, or paid step) — never silent card.
- /s/:slug keeps working as fallback forever.
- Email sending also lands here (owned domain = fewer spam problems);
  until then admin reset links stay the honest fallback.

Exit gate C: one pilot on a real subdomain with HTTPS, one custom
domain connected end to end, old links still work.

## Decisions for Waha (recommended defaults in bold)

1. Order: **A launch-ready first**, then B v2.1, then C domains.
2. Name: **keep SiteDar working name** until Track C check, or rename now.
3. Payment channel wording: Waha supplies (Track A step 3).
4. Enigma Crest price: **199 DH early-access 12 months** after gate A,
   or change price / wait.

## Rules carried through

Free hosting only, no card; stop if a card is asked. Secrets entered
by Waha in provider settings only, never chat/code/repo. No spending,
domain purchase, push or publish without explicit approval for that
step. Honest labels: hypothesis pricing, manual payment, mock/not
connected named plainly. Demo data placeholder number only.
