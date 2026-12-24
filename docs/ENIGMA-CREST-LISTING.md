# Enigma Crest Listing Prep — SiteDar Website Builder SaaS

Status: **prepared, NOT published.** Coordinator/Waha handle GitHub +
YouCan. Nothing in this file authorizes publishing, ads or spending.
Prepared 2026-12-23 (Phase 2B overnight build).

## Recommended title

**SiteDar — Créez le site de votre business au Maroc (accès anticipé)**
Alt (AR-first): **SiteDar — أنشئ موقع نشاطك التجاري في المغرب (وصول مبكر)**

## Price recommendation (reasoned)

**List at 49 DH as an early-access first month, not as a lifetime price.**

- The product's own Pro hypothesis is 49 DH/month (490 DH/year) with
  manual activation — the listing price matching the first month keeps
  the promise honest and simple: "49 DH = first month of Pro, activated
  manually after payment confirmation."
- A one-time "lifetime" price would contradict the subscription model
  and create support obligations the price cannot cover (hosting,
  manual onboarding, renewals chasing).
- Free tier exists in-product (1 site, 3 photos, badge), so the listing
  is really selling Pro activation + early-access support, not access
  to a download. Copy must say that clearly to avoid "where is my file?"
  refunds.
- Done-for-you setup (499 DH hypothesis) should be an upsell mentioned
  in copy, not the listing price — it is a service, capacity-limited.
- Validate with the first 5–10 prospects before treating 49 DH as final;
  if buyers only want one-time, flip to done-for-you-first pricing.

## Copy — Français

**Votre business mérite un vrai site web — sans coder.**

SiteDar (nom de travail, accès anticipé) crée un site une page pour les
agences de voyage, cafés, salons et freelances au Maroc : modèle prêt,
textes et prix modifiables, vos photos, bouton WhatsApp direct, arabe
(RTL) ou français, parfait sur téléphone.

- Free : 1 site, 3 photos, badge SiteDar
- Pro : jusqu'à 5 sites, logo, 12 photos/site, sans badge —
  49 DH/mois ou 490 DH/an (tarifs en validation)
- Paiement manuel, activation par notre équipe après confirmation
- Fait pour vous : nous créons votre site (499 DH, sur demande)

Honnête : accès anticipé. Adresse /s/votre-nom pour l'instant (domaine
personnalisé plus tard), email automatique pas encore connecté.

## Copy — العربية

**نشاطك التجاري يستحق موقعاً حقيقياً — بدون برمجة.**

SiteDar (اسم مؤقت، وصول مبكر) ينشئ موقعاً من صفحة واحدة لوكالات
الأسفار والمقاهي والصالونات والمستقلين في المغرب: قالب جاهز، نصوص
وأثمنة قابلة للتعديل، صورك، زر WhatsApp مباشر، بالعربية (RTL) أو
الفرنسية، مثالي على الهاتف.

- Free: موقع واحد، 3 صور، شارة SiteDar
- Pro: حتى 5 مواقع، شعار، 12 صورة/موقع، بدون شارة —
  49 درهم/شهر أو 490 درهم/سنة (أثمنة قيد التحقق)
- دفع يدوي، تفعيل من فريقنا بعد التأكيد
- نصنعه لك: ننشئ موقعك (499 درهم، عند الطلب)

بصراحة: وصول مبكر. العنوان /s/اسمك حالياً (النطاق الخاص لاحقاً)،
والبريد التلقائي غير موصول بعد.

## Copy — English

**Your business deserves a real website — no code needed.**

SiteDar (working name, early access) builds a one-page website for
Moroccan travel agencies, cafes, salons and freelancers: ready template,
editable text and prices, your photos, direct WhatsApp button, Arabic
(RTL) or French, perfect on phones.

- Free: 1 site, 3 photos, SiteDar badge
- Pro: up to 5 sites, logo, 12 photos/site, no badge —
  49 DH/month or 490 DH/year (pricing being validated)
- Manual payment, activated by our team after confirmation
- Done-for-you: we build your site (499 DH, on request)

Honest note: early access. Address is /s/your-name for now (custom
domain later); automatic email not connected yet.

## Delivery / activation steps (manual, as built)

1. Buyer pays via the store listing (coordinator confirms store setup).
2. Buyer signs up on the staging/production URL with their email and
   creates their site (Free immediately).
3. Buyer creates a Pro order in "Mon plan / facturation", contacts us,
   receives manual payment instructions, submits payment reference.
   (If they already paid via the store, the store order reference is
   what they submit.)
4. Admin (Waha) confirms in Admin → Facturation: Pro activates,
   ledger records amount/reference/period. Double-confirm is safe
   (idempotent).
5. Buyer uploads logo/photos, publishes, shares /s/:slug link.
6. Renewal: same order → reference → confirm flow; 7-day grace, then
   polite pause, nothing deleted.

## Publish checklist — blockers first

- [ ] **Neon connected before real orders** — staging data is ephemeral
      until Waha sets `DATABASE_URL` (docs/NEON-SETUP.md) and a redeploy
      shows `/health` `db:"neon"` with data surviving a redeploy.
      Selling before this risks losing paying customers' sites.
- [ ] **Payment details decided** — manual payment instructions channel
      (what buyers are told after ordering) confirmed by Waha; no bank
      details in the app/listing copy until he approves exact wording.
- [ ] **Name check** — SiteDar domain/trademark availability checked, or
      listing keeps "nom de travail / accès anticipé" wording.
- [ ] Waha phone-verifies Phase 2B (menu, Arabic, photos, billing,
      admin confirm) on the staging link.
- [ ] Store checkout settings verified for a digital/manual-activation
      product (email collection, no shipping fee, no COD confusion) —
      coordinator/Waha decision in YouCan.
- [ ] Cover images/screenshots from the real staging site (no fake
      testimonials, clients or numbers).
- [ ] Support channel named in listing (the contact page currently
      invents nothing — update once Waha confirms the channel).
