# Phase 0 — Website Builder SaaS

Status: approved by Waha 2026-12-23 ("Yes, start Phase 0 + Phase 1 MVP plan").
Local only. No deploy, no push, no spending/card, no real credentials.

## Working name

**SiteDar** — *dar* = house/home; "a home for your site". This is a **working name
only: unregistered, and domain/trademark availability has not been checked.**
Waha must choose/approve the final name before anything public. Alternatives to
consider later (also unchecked): SiteSouk, DarSite, Mawqi3i, SiteBladi.

## What it is

A multi-tenant website builder SaaS, rebuilt as Waha's own version of his old
hidden Enigma Crest product "Multi-Tenancy Multipurpose Website Builder (Saas)".
A customer signs up, picks a template, edits simple fields (no code), publishes,
and gets a one-page website with a WhatsApp contact button.

This is the biggest of the 9 old products. A full Wix clone is not the goal.
The MVP is deliberately narrow: **one-page sites for Moroccan small businesses.**

## Target customer

Moroccan small businesses that today rely only on Instagram/Facebook/WhatsApp and
have no website — or an old one they cannot update:

- Cafes and restaurants (menu, hours, location, WhatsApp orders/questions)
- Salons and beauty businesses (services, prices, booking by WhatsApp)
- Travel agencies (programmes, Omra, contact — a segment Waha knows well)
- Freelancers and small service providers (portfolio, services, prices)

Common traits: phone-first, Arabic/French, price-sensitive, no developer,
WhatsApp is the real sales channel. The site's job is to look credible and
send the visitor to WhatsApp.

## Positioning vs Wix / YouCan

- **vs Wix:** Wix is powerful but English-first, card-payment oriented, and
  complex for a small Moroccan business. SiteDar is Arabic/French first,
  WhatsApp-first, template-per-trade, and (planned) payable manually in DH.
- **vs YouCan:** YouCan is e-commerce (products, orders, COD). SiteDar is not a
  store: it is a simple presentation site for services businesses that sell
  offline or by WhatsApp. They complement rather than compete; a shop that
  needs checkout should use YouCan, a salon/cafe/agency needs SiteDar.
- **Wedge:** "Your site in 10 minutes, in Arabic or French, clients write to
  your WhatsApp." Local support and manual payment are features, not bugs,
  for this segment — but they must be priced to cover Waha's time.

## Pricing hypothesis (to validate — not a promise)

Clearly a hypothesis to test with real prospects before Phase 2 billing work:

| Plan | Price (hypothesis) | Includes |
|---|---|---|
| Free | 0 DH | 1 one-page site, platform subdomain, 4 templates, WhatsApp button |
| Pro | 49 DH/month or 490 DH/year | Custom domain, photo uploads, more templates, remove platform badge |
| Done-for-you (service) | 499–990 DH one-time | Waha builds the site for the client, then Pro subscription |

Rationale: under the psychological 50 DH/month line; annual option reduces
manual-payment chasing. Manual payment first (bank transfer / cash / agency),
because card gateways for MAD subscriptions are unverified. **Validate:**
talk to 5–10 cafe/salon/agency owners; would they pay 49 DH/month, or only a
one-time fee? The answer may flip the model to one-time + small renewal.

## Risks

1. **Scope explosion** — drag-and-drop, e-commerce, booking, multi-page are all
   tempting and all Phase 3 or never. Guard the narrow MVP.
2. **Support burden** — non-technical customers need help; manual onboarding
   time can eat the 49 DH. Mitigation: done-for-you fee, simple editor, FAQ.
3. **Churn / non-payment** — manual monthly payment in Morocco is friction.
   Mitigation: annual pricing, grace period, site pauses (not deleted).
4. **Domain/SSL operations** — custom domains need DNS verification + HTTPS
   automation; this is real Phase 2 engineering, not a checkbox.
5. **Hosting cost & free-tier limits** — free/no-card hosting is Waha's rule;
   wildcard subdomains + custom domains may not fit free tiers. Verify at
   Phase 2 deploy time before promising anything (see ROADMAP.md).
6. **Abuse/spam sites** — public publishing invites junk; needs moderation
   basics (report, suspend) before public launch.
7. **Name/domain/trademark** — SiteDar unchecked. Check `.ma`/`.com` and
   existing businesses before branding work.

## Decisions Waha must make

1. **Name:** keep SiteDar as working name, or choose another? (Check domain later.)
2. **First segment:** launch to one trade first (suggestion: travel agencies,
   where Waha has contacts/experience) or all four templates equally?
3. **Pricing model:** subscription (49 DH/month hypothesis) vs one-time
   done-for-you first? Validate with prospects.
4. **Templates:** are cafe / salon / travel / portfolio the right first four?
5. **Phase 2 approval:** after trying the MVP on his phone, approve Phase 2
   plan (real subdomains, custom domains, manual payment, image upload)
   or ask for changes. No Phase 2 work starts without his go-ahead.
