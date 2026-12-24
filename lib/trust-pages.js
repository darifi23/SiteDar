'use strict';
const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/* Trust pages (Phase 2B): terms / privacy / contact / pricing, AR + FR.
   Honest early-access wording: pricing is a hypothesis, payment is manual,
   staging data is ephemeral until Neon is connected, email not connected.
   No invented testimonials, clients, bank details or numbers. */
const TRUST_PAGES = {
  pricing: {
    fr: { title: 'Tarifs — SiteDar (accès anticipé)', body: `
      <p><strong>Accès anticipé :</strong> ces tarifs sont une hypothèse en cours de validation, pas une offre définitive. Le paiement est <strong>manuel</strong> (pas de paiement en ligne par carte) et l’activation est faite par un administrateur après confirmation.</p>
      <h2>Free — 0 DH</h2><ul><li>1 site une page, adresse /s/votre-nom</li><li>7 modèles, arabe / français, bouton WhatsApp</li><li>Jusqu’à 3 photos de galerie</li><li>Badge « Créé avec SiteDar » sur le site public</li></ul>
      <h2>Pro — 49 DH/mois ou 490 DH/an (hypothèse)</h2><ul><li>Jusqu’à 5 sites</li><li>Logo + jusqu’à 12 photos de galerie par site</li><li>Sans badge SiteDar</li><li>Domaine personnalisé : prévu plus tard (Phase 2C), pas encore actif</li></ul>
      <h2>Fait pour vous — 499 DH une fois (hypothèse)</h2><p>Nous créons votre site pour vous, puis l’abonnement Pro prend le relais. Service en accès anticipé, sur demande.</p>
      <h2>Comment payer ?</h2><p>Créez une commande depuis votre tableau de bord, puis contactez-nous : les instructions de paiement manuel vous seront données après la commande. Envoyez ensuite votre référence de paiement ; un administrateur confirme et active le Pro. Aucun détail bancaire n’est affiché ici.</p>
      <p>Après expiration du Pro : 7 jours de grâce (site en ligne), puis le site public se met en pause poliment — rien n’est supprimé, le renouvellement le réactive.</p>` },
    ar: { title: 'الأثمنة — SiteDar (وصول مبكر)', body: `
      <p><strong>وصول مبكر:</strong> هذه الأثمنة فرضية قيد التحقق، وليست عرضاً نهائياً. الدفع <strong>يدوي</strong> (لا دفع بالبطاقة عبر الإنترنت) والتفعيل يقوم به مسؤول بعد التأكيد.</p>
      <h2>Free — 0 درهم</h2><ul><li>موقع واحد من صفحة، عنوان /s/اسمك</li><li>7 قوالب، عربية / فرنسية، زر WhatsApp</li><li>حتى 3 صور في المعرض</li><li>شارة «صُنع بواسطة SiteDar» على الموقع العمومي</li></ul>
      <h2>Pro — 49 درهم/شهر أو 490 درهم/سنة (فرضية)</h2><ul><li>حتى 5 مواقع</li><li>شعار + حتى 12 صورة في المعرض لكل موقع</li><li>بدون شارة SiteDar</li><li>النطاق الخاص: مخطط لاحقاً (المرحلة 2C)، غير مفعّل بعد</li></ul>
      <h2>نصنعه لك — 499 درهم مرة واحدة (فرضية)</h2><p>ننشئ موقعك نيابة عنك، ثم يتولى اشتراك Pro المتابعة. خدمة وصول مبكر، عند الطلب.</p>
      <h2>كيف تدفع؟</h2><p>أنشئ طلباً من لوحة التحكم ثم تواصل معنا: تعليمات الدفع اليدوي تُعطى بعد الطلب. أرسل بعدها مرجع الدفع؛ مسؤول يؤكد ويفعّل Pro. لا تُعرض أي تفاصيل بنكية هنا.</p>
      <p>بعد انتهاء Pro: 7 أيام سماح (الموقع يبقى)، ثم يتوقف الموقع العمومي بلطف — لا يُحذف شيء، والتجديد يعيده.</p>` },
  },
  terms: {
    fr: { title: 'Conditions d’utilisation — SiteDar (accès anticipé)', body: `
      <p>SiteDar est un nom de travail non enregistré, en <strong>accès anticipé / version de test</strong>. Le service peut changer, et pendant la phase de test les données d’essai peuvent être réinitialisées (base permanente en cours de connexion).</p>
      <h2>Votre contenu</h2><p>Vous restez propriétaire de vos textes et photos. Vous êtes responsable de leur exactitude et de vos droits dessus. Les sites illégaux, trompeurs ou abusifs peuvent être suspendus par un administrateur.</p>
      <h2>Plans et paiement manuel</h2><p>Les tarifs affichés sont une hypothèse en validation. Le paiement est manuel et confirmé par un administrateur ; le Pro commence à la confirmation. Après expiration et 7 jours de grâce, le site public se met en pause sans suppression du contenu.</p>
      <h2>Limites honnêtes</h2><p>Pas encore : domaines personnalisés/sous-domaines réels, email automatique, paiement en ligne, boutique e-commerce. L’adresse publique est /s/votre-nom.</p>` },
    ar: { title: 'شروط الاستعمال — SiteDar (وصول مبكر)', body: `
      <p>SiteDar اسم مؤقت غير مسجل، في <strong>وصول مبكر / نسخة تجريبية</strong>. الخدمة قد تتغير، وخلال مرحلة الاختبار قد تُعاد تهيئة بيانات التجربة (قاعدة دائمة قيد الربط).</p>
      <h2>محتواك</h2><p>تبقى مالك نصوصك وصورك، ومسؤولاً عن دقتها وحقوقك عليها. المواقع غير القانونية أو المضللة أو المسيئة قد يوقفها مسؤول.</p>
      <h2>الخطط والدفع اليدوي</h2><p>الأثمنة المعروضة فرضية قيد التحقق. الدفع يدوي ويؤكده مسؤول؛ Pro يبدأ عند التأكيد. بعد الانتهاء و7 أيام سماح، يتوقف الموقع العمومي دون حذف المحتوى.</p>
      <h2>حدود صادقة</h2><p>ليس بعد: نطاقات خاصة/فرعية حقيقية، بريد تلقائي، دفع عبر الإنترنت، متجر إلكتروني. العنوان العمومي هو /s/اسمك.</p>` },
  },
  privacy: {
    fr: { title: 'Confidentialité — SiteDar (accès anticipé)', body: `
      <p>Nous collectons le minimum : nom, email, mot de passe (stocké haché, jamais en clair), contenu de vos sites et photos, références de paiement manuel que vous saisissez.</p>
      <h2>Ce que nous ne faisons pas</h2><p>Pas de vente de données, pas de traqueurs publicitaires tiers dans cette version, pas d’email automatique connecté pour le moment.</p>
      <h2>Version de test</h2><p>Pendant l’accès anticipé, la base de données permanente est en cours de connexion : les données d’essai sur l’environnement de test peuvent être réinitialisées. Ne mettez pas de données sensibles ou irremplaçables pendant le test.</p>
      <h2>Vos droits</h2><p>Vous pouvez modifier/supprimer vos sites depuis l’éditeur et demander la suppression de votre compte via la page contact.</p>` },
    ar: { title: 'الخصوصية — SiteDar (وصول مبكر)', body: `
      <p>نجمع الحد الأدنى: الاسم، البريد، كلمة المرور (مخزنة مشفرة التجزئة، أبداً كنص واضح)، محتوى مواقعك وصورك، ومراجع الدفع اليدوي التي تدخلها.</p>
      <h2>ما لا نفعله</h2><p>لا بيع للبيانات، لا متتبعات إعلانية خارجية في هذه النسخة، ولا بريد تلقائي موصول حالياً.</p>
      <h2>نسخة تجريبية</h2><p>خلال الوصول المبكر، قاعدة البيانات الدائمة قيد الربط: بيانات التجربة على بيئة الاختبار قد تُعاد تهيئتها. لا تضع بيانات حساسة أو لا تُعوَّض أثناء الاختبار.</p>
      <h2>حقوقك</h2><p>يمكنك تعديل/حذف مواقعك من المحرر وطلب حذف حسابك عبر صفحة التواصل.</p>` },
  },
  contact: {
    fr: { title: 'Contact — SiteDar (accès anticipé)', body: `
      <p>SiteDar est en accès anticipé. Pour le support, l’activation Pro après paiement manuel, ou une demande « fait pour vous », contactez l’équipe via le canal par lequel vous avez reçu votre invitation / lien de test.</p>
      <p>Aucune adresse email publique ni numéro n’est affiché ici tant que le canal officiel n’est pas confirmé — nous préférons ne rien inventer.</p>
      <p>Mot de passe oublié : utilisez « Mot de passe oublié » sur la page de connexion ; un administrateur vous enverra le lien (email automatique non connecté).</p>` },
    ar: { title: 'تواصل — SiteDar (وصول مبكر)', body: `
      <p>SiteDar في وصول مبكر. للدعم، أو تفعيل Pro بعد الدفع اليدوي، أو طلب «نصنعه لك»، تواصل مع الفريق عبر القناة التي وصلك منها رابط الاختبار/الدعوة.</p>
      <p>لا يُعرض هنا أي بريد عمومي أو رقم ما دامت القناة الرسمية غير مؤكدة — نفضّل ألا نخترع شيئاً.</p>
      <p>نسيت كلمة المرور: استعمل «نسيت كلمة المرور» في صفحة الدخول؛ مسؤول سيرسل لك الرابط (البريد التلقائي غير موصول).</p>` },
  },
};
function renderTrustPage(page, lang) {
  const ar = lang === 'ar';
  const content = TRUST_PAGES[page][ar ? 'ar' : 'fr'];
  const other = ar ? 'fr' : 'ar';
  return `<!DOCTYPE html>
<html lang="${ar ? 'ar' : 'fr'}" dir="${ar ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(content.title)}</title>
<style>*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111827;line-height:1.65}
header{border-bottom:1px solid #e5e7eb;padding:14px 20px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
header a{color:#9a3412;font-weight:700;text-decoration:none}main{max-width:820px;margin:0 auto;padding:36px 20px}
h1{font-size:1.8rem;line-height:1.25}h2{font-size:1.2rem;margin-top:28px}
footer{border-top:1px solid #e5e7eb;color:#6b7280;text-align:center;padding:24px 16px;font-size:.92rem}
@media (max-width:640px){main{padding:26px 16px}h1{font-size:1.45rem}}</style></head>
<body>
<header><a href="/">🏠 SiteDar</a><nav>
<a href="/pricing?lang=${ar ? 'ar' : 'fr'}">${ar ? 'الأثمنة' : 'Tarifs'}</a> ·
<a href="/terms?lang=${ar ? 'ar' : 'fr'}">${ar ? 'الشروط' : 'Conditions'}</a> ·
<a href="/privacy?lang=${ar ? 'ar' : 'fr'}">${ar ? 'الخصوصية' : 'Confidentialité'}</a> ·
<a href="/contact?lang=${ar ? 'ar' : 'fr'}">${ar ? 'تواصل' : 'Contact'}</a> ·
<a href="/${page}?lang=${other}">${ar ? 'Français' : 'العربية'}</a>
</nav></header>
<main><h1>${esc(content.title)}</h1>${content.body}</main>
<footer>SiteDar — ${ar ? 'اسم مؤقت، وصول مبكر / نسخة تجريبية' : 'nom de travail, accès anticipé / version de test'}</footer>
</body></html>`;
}

module.exports = { TRUST_PAGES, renderTrustPage };
