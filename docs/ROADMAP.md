# Roadmap — Website Builder SaaS

Phase 1 (local MVP) is built. **Phase 2 and 3 do not start without Waha's
approval.** No deploy/push/spending/card is authorized by this document.

## Phase 2 — Sellable

Goal: a real customer can pay (manually) and share a real address.

1. **Real wildcard subdomains** — `slug.<platform-domain>` replaces the
   simulated `/s/:slug` (keep `/s/:slug` as a fallback/redirect). Requires a
   domain Waha controls, wildcard DNS + wildcard TLS. Domain purchase is
   spending — needs Waha's explicit approval and budget first.
2. **Custom domains (Pro)** — customer connects `theirbusiness.ma`:
   DNS instructions (CNAME/A), ownership verification, automatic HTTPS,
   domain-to-site resolution, renewal/expiry handling.
3. **Manual payment + plans** — Free/Pro enforcement, manual payment record
   (transfer/cash), activation by admin, expiry + grace period, site pauses
   instead of deleting on non-payment. Pricing hypothesis from PHASE0.md
   (Pro 49 DH/month) must be validated with prospects first.
4. **Image upload** — logo + gallery photos with size/type limits, compression,
   storage decision (object storage vs disk), placeholder fallback. Needs an
   abuse/moderation basics pass (report + suspend site).
5. **Email verification + password reset** — requires an email provider
   (free tier to verify; secrets entered by Waha in secure settings, never chat).
6. **Production DB + host (free / no-card rule)** — migrate JSON DB to a real
   database (e.g. Postgres) with backups. Hosting options must be **verified
   at deploy time**: free tier, no card demanded at deploy step, wildcard
   subdomain + custom domain + TLS support. Past lesson: some "free" hosts
   demand a card only at deploy, and trial deployments expire — a trial is a
   bridge, never the resting place. If no free host supports custom domains,
   report honestly and let Waha decide; do not add a card.
7. **Admin basics** — list users/sites, activate Pro, suspend abusive sites.
8. **Legal/trust basics** — terms, privacy note, contact page; name/domain/
   trademark check for the final brand name before public launch.

Exit gate: one real pilot business live on a real subdomain, one manual Pro
payment recorded end-to-end, Waha phone-verified, backup/restore proven.

## Phase 3 — Grow

Only after Phase 2 has paying/pilot users and Waha approves:

1. **Drag-and-drop section editor** — reorder/add/remove sections (testimonials,
   menu, team, FAQ, map embed) with guardrails so sites stay beautiful.
2. **Multi-page sites** — services page, gallery page, contact page, simple nav.
3. **Analytics** — visits, WhatsApp clicks, top pages (privacy-light, own
   counters first; no heavy third-party trackers by default).
4. **SEO tools** — titles/descriptions per site, sitemap, Open Graph image,
   Google Business Profile guidance for local search.
5. **AI text help** — generate tagline/services descriptions in Arabic/French
   from a short prompt; customer edits before publishing. Provider key is
   Waha's, entered securely, cost per generation tracked — never unlimited.
6. **More templates** — clinic/dentist, gym, real estate, school, artisan,
   each validated by a real prospect segment first.
7. **Booking / order forms** — appointment request or order form delivered to
   WhatsApp/email. Only if pilots ask; e-commerce checkout stays out
   (that is YouCan/COD territory, not this product).

## Explicitly not planned

- Full Wix-style free-form canvas editing.
- E-commerce checkout, inventory, COD order management.
- Unofficial WhatsApp automation libraries (official platform only, if ever).
- Anything requiring a payment card without Waha's explicit decision.
