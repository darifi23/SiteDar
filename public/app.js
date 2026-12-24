'use strict';
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
let me = null;
let templates = [];
let themes = [];
let selectedTheme = 'classic';
let currentSite = null;
let authMode = 'login';
let lang = localStorage.getItem('sitedar-lang') || 'fr';
if (!['fr', 'ar'].includes(lang)) lang = 'fr';

const I18N = {
  fr: {
    badge: 'nom de travail · version de test', navTemplates: 'Modèles', navPricing: 'Tarifs',
    heroTitle: 'Votre business mérite un vrai site web.',
    heroText: 'Choisissez un modèle, changez les textes et les prix, publiez. Vos clients vous trouvent sur Google et vous écrivent directement sur WhatsApp. Arabe (RTL) ou français, parfait sur téléphone.',
    heroCta: 'Créer mon site gratuitement', heroDemo: 'Voir un site démo',
    heroNote: 'Version de test : l’adresse publique est /s/votre-nom. Les vrais sous-domaines et domaines personnalisés arrivent en Phase 2C.',
    templatesTitle: '7 modèles prêts pour le Maroc',
    templatesSub: 'Agence de voyage en premier — notre premier segment — puis café, salon, freelance, clinique, salle de sport et artisan.',
    pricingTitle: 'Tarifs', pricingNote: '(accès anticipé — hypothèse à valider, paiement manuel)',
    free1: '1 site une page', free2: 'Adresse', free2b: '(sous-domaine réel en Phase 2C)',
    free3: '7 modèles, arabe / français, bouton WhatsApp, QR code de partage', free4: 'Jusqu’à 3 photos de galerie', free5: 'Badge « Créé avec SiteDar » sur le site public', freeCta: 'Commencer gratuitement',
    hypothesis: 'hypothèse', pro1: 'Jusqu’à 5 sites',
    pro2: 'Logo + jusqu’à 12 photos de galerie par site',
    pro3: 'Sans badge SiteDar',
    pro4: 'Domaine personnalisé (ex. votrecafe.ma) — Phase 2C, pas encore actif',
    proYearly: 'ou 490 DH/an', proCta: 'Passer à Pro (manuel)', pricingDetails: 'Détails des tarifs →',
    proNote: 'Paiement manuel (pas de carte en ligne) : créez une commande, contactez-nous pour les instructions, envoyez votre référence, un administrateur active le Pro. Fait pour vous : 499 DH une fois (hypothèse), sur demande.',
    faqTitle: 'Questions fréquentes',
    faq1q: 'Je ne sais pas coder. C’est pour moi ?', faq1a: 'Oui. Vous remplissez des champs simples : nom, services, prix, téléphone WhatsApp, horaires. Aucun code.',
    faq2q: 'Mon site sera en arabe ou en français ?', faq2a: 'Les deux sont possibles. L’arabe s’affiche en RTL (droite à gauche), le français en LTR. Vous choisissez par site, et cette page d’accueil aussi.',
    faq3q: 'Puis-je utiliser mon propre domaine (moncafe.ma) ?', faq3a: 'Pas encore. C’est prévu en Phase 2C, avec les vrais sous-domaines. Rien n’est simulé comme “actif” ici.',
    faq4q: 'Puis-je mettre mes photos ?', faq4a: 'Oui : jusqu’à 3 photos de galerie en Free, logo + 12 photos en Pro. Les photos sont compressées sur votre téléphone avant l’envoi.',
    faq5q: 'Comment mes clients me contactent ?', faq5a: 'Avec le bouton WhatsApp de votre site, qui ouvre une conversation vers le numéro que vous avez saisi.',
    faq6q: 'J’ai oublié mon mot de passe ?', faq6a: 'Utilisez “Mot de passe oublié” sur la page de connexion. L’email automatique n’est pas encore connecté : un administrateur vous enverra le lien de réinitialisation.',
    yourName: 'Votre nom', password: 'Mot de passe', forgot: 'Mot de passe oublié ?',
    demoBox: 'Compte démo (test uniquement) :', fill: 'Remplir',
    forgotTitle: 'Mot de passe oublié',
    forgotNote: 'L’email automatique n’est pas encore connecté. En production, un administrateur vous enverra le lien. En test local, le lien s’affiche ici.',
    forgotSubmit: 'Demander un lien de réinitialisation', backLogin: '← Retour à la connexion',
    resetTitle: 'Nouveau mot de passe', newPassword: 'Nouveau mot de passe (6 caractères min.)',
    resetSubmit: 'Mettre à jour le mot de passe',
    mySites: 'Mes sites', createTitle: 'Créer un nouveau site', template: 'Modèle',
    businessName: 'Nom du business', siteAddress: 'Adresse du site (slug)',
    slugNote: 'Lettres minuscules, chiffres et tirets. Unique pour tous les utilisateurs. Sous-domaine réel en Phase 2C.',
    siteLanguage: 'Langue du site', createSubmit: 'Créer le site',
    edit: 'Éditer', publicPreview: 'Aperçu public', tagline: 'Slogan',
    heroField: 'Titre principal (hero)', color: 'Couleur principale', heroTextField: 'Texte principal',
    phone: 'Téléphone (format international)', city: 'Ville', address: 'Adresse',
    hours: 'Horaires d’ouverture', language: 'Langue', services: 'Services / articles',
    addService: '+ Ajouter un service',
    lockedNote: '🔒 Domaine personnalisé : Phase 2C, pas encore actif. Paiement Pro manuel via « Mon plan / facturation ».',
    photos: 'Photos', logoPhoto: 'Logo (Pro)', uploadLogo: 'Envoyer / remplacer le logo', removePhoto: 'Retirer', galleryPhotos: 'Galerie', addPhoto: '+ Ajouter une photo',
    save: 'Enregistrer', deleteSite: 'Supprimer ce site',
    footer: 'SiteDar est un nom de travail non enregistré. Accès anticipé / version de test : adresse /s/:slug, paiement manuel, email automatique non connecté, données de test pouvant être réinitialisées.',
    navTerms: 'Conditions', navPrivacy: 'Confidentialité', navContact: 'Contact',
    billingLink: 'Mon plan / facturation (paiement manuel)', billingTitle: 'Mon plan / facturation',
    billingNote: 'Accès anticipé : tarifs en hypothèse, paiement manuel uniquement (pas de carte en ligne). Créez une commande, contactez-nous pour les instructions de paiement, envoyez votre référence, un administrateur confirme et active le Pro.',
    upgradeTitle: 'Passer à Pro', perMonth: '/ mois', perYear: '/ an', proShort: '5 sites, logo, 12 photos/site, sans badge, visites 7 jours.',
    orderMonthly: 'Commander 1 mois (manuel)', orderYearly: 'Commander 1 an (manuel)',
    doneForYou: 'Fait pour vous : 499 DH une fois (hypothèse) — nous créons votre site, sur demande via la page contact.',
    myOrders: 'Mes commandes', myPayments: 'Mes paiements confirmés',
    login: 'Connexion', signup: 'Créer un compte', loginSubmit: 'Se connecter', signupSubmit: 'Créer mon compte',
    haveAccount: 'Déjà un compte ?', noAccount: 'Pas encore de compte ?',
    createFree: 'Créer un compte gratuit', logout: 'Déconnexion', createSite: 'Créer mon site',
    useTemplate: 'Utiliser ce modèle', featured: 'Premier segment', preview: 'Aperçu',
    published: '✅ Publié', draft: '📝 Brouillon (non publié)', suspended: '⏸️ Suspendu par l’admin',
    noSites: 'Aucun site pour le moment. Créez votre premier site ci-dessous.',
    plan: 'Plan', paymentNotConnected: 'paiement manuel',
    publish: 'Publier', unpublish: 'Dépublier',
    proViews: 'Statistiques de visites des 7 derniers jours',
    theme: 'Thème de couleurs', linksTitle: 'Liens (Google Maps, Instagram, Facebook)',
    mapsLink: 'Lien Google Maps',
    linksNote: 'Liens officiels https uniquement. Les boutons apparaissent sur votre site public seulement si le lien est rempli.',
    seoTitle2: 'Titre et description Google / WhatsApp',
    seoTitleField: 'Titre de la page (70 caractères max)', seoDescField: 'Description (160 caractères max)',
    seoNote: 'Vide = titre et texte de votre site utilisés automatiquement.',
    views: 'visites', views7: 'Visites — 7 derniers jours (Pro)',
    viewsFreeNote: 'Total des visites. Le détail des 7 derniers jours est réservé Pro.',
    duplicate: 'Dupliquer', copyLink: 'Copier le lien', copied: 'Lien copié ✅',
    shareWhatsApp: 'Partager sur WhatsApp', qrCode: 'QR code',
    qrNote: 'Imprimez ce QR code (vitrine, carte, menu) : il ouvre votre site public.',
    downloadSvg: 'Télécharger SVG', downloadPng: 'Télécharger PNG',
    duplicated: 'Copie créée (brouillon, non publiée) ✅',
  },
  ar: {
    badge: 'اسم مؤقت · نسخة تجريبية', navTemplates: 'القوالب', navPricing: 'الأثمنة',
    heroTitle: 'نشاطك التجاري يستحق موقعاً حقيقياً.',
    heroText: 'اختر قالباً، غيّر النصوص والأثمنة، ثم انشر. زبناؤك يجدونك على Google ويراسلونك مباشرة على WhatsApp. بالعربية (RTL) أو الفرنسية، مثالي على الهاتف.',
    heroCta: 'أنشئ موقعي مجاناً', heroDemo: 'شاهد موقعاً تجريبياً',
    heroNote: 'نسخة تجريبية: العنوان العمومي هو /s/اسمك. النطاقات الفرعية الحقيقية والنطاقات الخاصة قادمة في المرحلة 2C.',
    templatesTitle: '7 قوالب جاهزة للمغرب',
    templatesSub: 'وكالة الأسفار أولاً — قطاعنا الأول — ثم المقهى والصالون والمستقل والعيادة وقاعة الرياضة والحرفي.',
    pricingTitle: 'الأثمنة', pricingNote: '(وصول مبكر — فرضية للتحقق، دفع يدوي)',
    free1: 'موقع من صفحة واحدة', free2: 'العنوان', free2b: '(نطاق فرعي حقيقي في المرحلة 2C)',
    free3: '7 قوالب، عربية / فرنسية، زر WhatsApp، رمز QR للمشاركة', free4: 'حتى 3 صور في المعرض', free5: 'شارة «صُنع بواسطة SiteDar» على الموقع العمومي', freeCta: 'ابدأ مجاناً',
    hypothesis: 'فرضية', pro1: 'حتى 5 مواقع',
    pro2: 'شعار + حتى 12 صورة في المعرض لكل موقع',
    pro3: 'بدون شارة SiteDar',
    pro4: 'نطاق خاص (مثل votrecafe.ma) — المرحلة 2C، غير مفعّل بعد',
    proYearly: 'أو 490 درهم/سنة', proCta: 'انتقل إلى Pro (يدوي)', pricingDetails: 'تفاصيل الأثمنة ←',
    proNote: 'دفع يدوي (لا بطاقة عبر الإنترنت): أنشئ طلباً، تواصل معنا للتعليمات، أرسل المرجع، مسؤول يفعّل Pro. نصنعه لك: 499 درهم مرة واحدة (فرضية)، عند الطلب.',
    faqTitle: 'أسئلة متكررة',
    faq1q: 'لا أعرف البرمجة. هل هذا لي؟', faq1a: 'نعم. تملأ حقولاً بسيطة: الاسم، الخدمات، الأثمنة، رقم WhatsApp، الأوقات. بدون أي كود.',
    faq2q: 'هل سيكون موقعي بالعربية أم الفرنسية؟', faq2a: 'كلاهما ممكن. العربية تظهر RTL (من اليمين لليسار) والفرنسية LTR. تختار لكل موقع، وهذه الصفحة أيضاً.',
    faq3q: 'هل يمكنني استعمال نطاقي الخاص (moncafe.ma)؟', faq3a: 'ليس بعد. مخطط في المرحلة 2C مع النطاقات الفرعية الحقيقية. لا شيء يُقدَّم هنا كمفعّل وهو ليس كذلك.',
    faq4q: 'هل يمكنني وضع صوري؟', faq4a: 'نعم: حتى 3 صور في Free، شعار + 12 صورة في Pro. تُضغط الصور على هاتفك قبل الإرسال.',
    faq5q: 'كيف يتواصل معي الزبناء؟', faq5a: 'عبر زر WhatsApp في موقعك، الذي يفتح محادثة نحو الرقم الذي أدخلته.',
    faq6q: 'نسيت كلمة المرور؟', faq6a: 'استعمل «نسيت كلمة المرور» في صفحة الدخول. البريد التلقائي غير موصول بعد: مسؤول سيرسل لك رابط إعادة التعيين.',
    yourName: 'اسمك', password: 'كلمة المرور', forgot: 'نسيت كلمة المرور؟',
    demoBox: 'حساب تجريبي (للاختبار فقط):', fill: 'املأ',
    forgotTitle: 'نسيت كلمة المرور',
    forgotNote: 'البريد التلقائي غير موصول بعد. في الإنتاج، مسؤول سيرسل لك الرابط. في الاختبار المحلي، يظهر الرابط هنا.',
    forgotSubmit: 'اطلب رابط إعادة التعيين', backLogin: '← العودة للدخول',
    resetTitle: 'كلمة مرور جديدة', newPassword: 'كلمة مرور جديدة (6 أحرف على الأقل)',
    resetSubmit: 'حدّث كلمة المرور',
    mySites: 'مواقعي', createTitle: 'أنشئ موقعاً جديداً', template: 'القالب',
    businessName: 'اسم النشاط', siteAddress: 'عنوان الموقع (slug)',
    slugNote: 'حروف صغيرة وأرقام وشرطات. فريد لكل المستخدمين. النطاق الفرعي الحقيقي في المرحلة 2C.',
    siteLanguage: 'لغة الموقع', createSubmit: 'أنشئ الموقع',
    edit: 'تحرير', publicPreview: 'معاينة عمومية', tagline: 'الشعار',
    heroField: 'العنوان الرئيسي', color: 'اللون الرئيسي', heroTextField: 'النص الرئيسي',
    phone: 'الهاتف (صيغة دولية)', city: 'المدينة', address: 'العنوان',
    hours: 'أوقات العمل', language: 'اللغة', services: 'الخدمات / المواد',
    addService: '+ أضف خدمة',
    lockedNote: '🔒 النطاق الخاص: المرحلة 2C، غير مفعّل بعد. دفع Pro يدوي عبر «خطتي / الفوترة».',
    photos: 'الصور', logoPhoto: 'الشعار (Pro)', uploadLogo: 'أرسل / استبدل الشعار', removePhoto: 'احذف', galleryPhotos: 'المعرض', addPhoto: '+ أضف صورة',
    save: 'احفظ', deleteSite: 'احذف هذا الموقع',
    footer: 'SiteDar اسم مؤقت غير مسجل. وصول مبكر / نسخة تجريبية: العنوان /s/:slug، دفع يدوي، البريد التلقائي غير موصول، بيانات الاختبار قد تُعاد تهيئتها.',
    navTerms: 'الشروط', navPrivacy: 'الخصوصية', navContact: 'تواصل',
    billingLink: 'خطتي / الفوترة (دفع يدوي)', billingTitle: 'خطتي / الفوترة',
    billingNote: 'وصول مبكر: الأثمنة فرضية، الدفع يدوي فقط (لا بطاقة عبر الإنترنت). أنشئ طلباً، تواصل معنا لتعليمات الدفع، أرسل المرجع، مسؤول يؤكد ويفعّل Pro.',
    upgradeTitle: 'انتقل إلى Pro', perMonth: '/ شهر', perYear: '/ سنة', proShort: '5 مواقع، شعار، 12 صورة/موقع، بدون شارة، زيارات 7 أيام.',
    orderMonthly: 'اطلب شهراً (يدوي)', orderYearly: 'اطلب سنة (يدوي)',
    doneForYou: 'نصنعه لك: 499 درهم مرة واحدة (فرضية) — ننشئ موقعك، عند الطلب عبر صفحة التواصل.',
    myOrders: 'طلباتي', myPayments: 'مدفوعاتي المؤكدة',
    login: 'تسجيل الدخول', signup: 'إنشاء حساب', loginSubmit: 'ادخل', signupSubmit: 'أنشئ حسابي',
    haveAccount: 'لديك حساب؟', noAccount: 'ليس لديك حساب بعد؟',
    createFree: 'أنشئ حساباً مجانياً', logout: 'خروج', createSite: 'أنشئ موقعي',
    useTemplate: 'استعمل هذا القالب', featured: 'القطاع الأول', preview: 'معاينة',
    published: '✅ منشور', draft: '📝 مسودة (غير منشور)', suspended: '⏸️ موقوف من المسؤول',
    noSites: 'لا مواقع بعد. أنشئ أول موقع أسفله.',
    plan: 'الخطة', paymentNotConnected: 'دفع يدوي',
    publish: 'انشر', unpublish: 'ألغِ النشر',
    proViews: 'إحصائيات زيارات آخر 7 أيام',
    theme: 'سمة الألوان', linksTitle: 'روابط (Google Maps، Instagram، Facebook)',
    mapsLink: 'رابط Google Maps',
    linksNote: 'روابط رسمية https فقط. الأزرار تظهر على موقعك العمومي فقط إذا مُلئ الرابط.',
    seoTitle2: 'العنوان والوصف في Google / WhatsApp',
    seoTitleField: 'عنوان الصفحة (70 حرفاً كحد أقصى)', seoDescField: 'الوصف (160 حرفاً كحد أقصى)',
    seoNote: 'فارغ = يُستعمل عنوان ونص موقعك تلقائياً.',
    views: 'زيارة', views7: 'الزيارات — آخر 7 أيام (Pro)',
    viewsFreeNote: 'مجموع الزيارات. تفاصيل آخر 7 أيام خاصة بـ Pro.',
    duplicate: 'انسخ', copyLink: 'انسخ الرابط', copied: 'تم نسخ الرابط ✅',
    shareWhatsApp: 'شارك على WhatsApp', qrCode: 'رمز QR',
    qrNote: 'اطبع رمز QR هذا (واجهة، بطاقة، قائمة): يفتح موقعك العمومي.',
    downloadSvg: 'حمّل SVG', downloadPng: 'حمّل PNG',
    duplicated: 'أُنشئت نسخة (مسودة، غير منشورة) ✅',
  },
};
const t = (key) => (I18N[lang] && I18N[lang][key]) || I18N.fr[key] || key;

function applyLang(next) {
  lang = next;
  localStorage.setItem('sitedar-lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $('lang-toggle').textContent = lang === 'ar' ? 'Français' : 'العربية';
  renderNav();
  renderTemplates();
  setAuth(authMode);
}
$('lang-toggle').onclick = () => applyLang(lang === 'ar' ? 'fr' : 'ar');
$('menu-toggle').onclick = () => {
  const nav = $('main-nav');
  const open = nav.classList.toggle('open');
  $('menu-toggle').setAttribute('aria-expanded', open ? 'true' : 'false');
};
document.querySelectorAll('#main-nav a').forEach((a) => a.addEventListener('click', () => $('main-nav').classList.remove('open')));

async function api(path, options) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...(options || {}),
    body: options && options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('Erreur ' + res.status));
  return data;
}
function show(view) {
  for (const v of ['landing', 'auth', 'forgot', 'reset', 'dashboard', 'editor', 'billing', 'admin']) {
    $('view-' + v).classList.toggle('hidden', v !== view);
  }
  window.scrollTo(0, 0);
}
function renderNav() {
  const el = $('nav-auth');
  if (!el) return;
  el.innerHTML = me
    ? `<a href="#/dashboard">${esc(t('mySites'))}</a> <a href="#/billing">Pro</a>${me.role === 'admin' ? ' <a href="#/admin">Admin</a>' : ''} <button class="btn small" id="logout-btn" type="button" title="${esc(me.email)}">${esc(t('logout'))}</button>`
    : `<a href="#/login">${esc(t('login'))}</a> <a class="btn primary small" href="#/signup">${esc(t('createSite'))}</a>`;
  const btn = $('logout-btn');
  if (btn) btn.onclick = async () => { await api('/api/auth/logout', { method: 'POST', body: {} }); me = null; renderNav(); location.hash = '#/'; route(); };
}
function renderTemplates() {
  if (!templates.length) return;
  $('template-grid').innerHTML = templates.map((tpl) => `
    <article class="card template-card${tpl.featured ? ' featured' : ''}">
      <div class="template-browser"><span></span><span></span><span></span><em>/s/votre-nom</em></div>
      <div class="template-art" style="background:${esc(tpl.gradient)}">${esc(tpl.icon)}</div>
      <div class="template-body">
        <h3>${esc(lang === 'ar' ? (tpl.nameAr || tpl.name) : (tpl.nameFr || tpl.name))}${tpl.featured ? ` <span class="badge">${esc(t('featured'))}</span>` : ''}</h3>
        <p class="muted">${esc(tpl.tagline)}</p>
        <div class="template-lines"><i></i><i></i><i class="short"></i></div>
        <a class="btn small" href="#/signup">${esc(t('useTemplate'))}</a>
      </div>
    </article>`).join('');
  $('create-template').innerHTML = templates.map((tpl) => `<option value="${esc(tpl.id)}">${esc(tpl.icon)} ${esc(lang === 'ar' ? (tpl.nameAr || tpl.name) : (tpl.nameFr || tpl.name))}${tpl.featured ? ' ★' : ''}</option>`).join('');
}
async function loadTemplates() {
  const data = await api('/api/templates');
  templates = data.templates;
  themes = data.themes || [];
  renderTemplates();
}
function setAuth(mode) {
  authMode = mode;
  $('auth-title').textContent = mode === 'signup' ? t('signup') : t('login');
  $('auth-submit').textContent = mode === 'signup' ? t('signupSubmit') : t('loginSubmit');
  $('auth-name-wrap').classList.toggle('hidden', mode !== 'signup');
  $('auth-error').textContent = '';
  $('auth-switch').innerHTML = mode === 'signup'
    ? `${esc(t('haveAccount'))} <a href="#/login">${esc(t('login'))}</a>`
    : `${esc(t('noAccount'))} <a href="#/signup">${esc(t('createFree'))}</a>`;
}
async function loadDashboard() {
  if (!me) { location.hash = '#/login'; return; }
  $('plan-badge').textContent = t('plan') + ' : ' + (me.plan || 'free') +
    (me.planExpiresAt ? ' · ' + String(me.planExpiresAt).slice(0, 10) : '') + ' (' + t('paymentNotConnected') + ')';
  $('plan-warning').textContent =
    me.planStatus === 'grace' ? '⚠️ Pro expiré — période de grâce (7 jours) : renouvelez pour garder vos sites en ligne. / Pro expired, grace period: renew to keep sites live.'
    : me.planStatus === 'expired' ? '⏸️ Pro expiré : vos sites publics sont en pause (rien n’est supprimé). Renouvelez depuis la facturation. / Pro expired: public sites paused, nothing deleted.'
    : '';
  const { sites } = await api('/api/sites');
  $('sites-list').innerHTML = sites.length ? sites.map((s) => {
    const tpl = templates.find((x) => x.id === s.templateId) || {};
    const views = s.views || { total: 0 };
    const daily = Array.isArray(views.daily) ? views.daily : null;
    const maxDay = daily ? Math.max(1, ...daily.map((d) => d.count)) : 1;
    const publicUrl = location.origin + '/s/' + s.slug;
    return `
    <article class="card">
      <h3>${esc(s.businessName)}</h3>
      <p class="muted">${esc(lang === 'ar' ? (tpl.nameAr || tpl.name || s.templateId) : (tpl.nameFr || tpl.name || s.templateId))} · ${s.language === 'ar' ? 'العربية RTL' : 'Français'}</p>
      <p><code>/s/${esc(s.slug)}</code> · ${s.suspendedAt ? esc(t('suspended')) : (s.published ? esc(t('published')) : esc(t('draft')))}</p>
      <p>👁️ <strong>${esc(views.total)}</strong> ${esc(t('views'))}</p>
      ${daily ? `<p class="muted">${esc(t('views7'))}</p>
        <div class="view-bars">${daily.map((d) => `<i style="height:${Math.max(8, Math.round(d.count / maxDay * 100))}%" title="${esc(d.date)} : ${esc(d.count)}"></i>`).join('')}</div>
        <div class="view-days">${daily.map((d) => `<span>${esc(d.date.slice(8))}/${esc(d.date.slice(5, 7))}<br>${esc(d.count)}</span>`).join('')}</div>`
        : `<p class="muted">${esc(t('viewsFreeNote'))}</p>`}
      <div class="row wrap">
        <a class="btn primary small" href="#/edit/${esc(s.id)}">${esc(t('edit'))}</a>
        <a class="btn small" href="/s/${esc(s.slug)}" target="_blank" rel="noopener">${esc(t('preview'))}</a>
        <button class="btn small" type="button" data-copy-link="${esc(publicUrl)}">${esc(t('copyLink'))}</button>
        <a class="btn small" href="https://wa.me/?text=${encodeURIComponent(s.businessName + ' — ' + publicUrl)}" target="_blank" rel="noopener">${esc(t('shareWhatsApp'))}</a>
        <button class="btn small" type="button" data-qr-site="${esc(s.id)}" data-qr-slug="${esc(s.slug)}">${esc(t('qrCode'))}</button>
        <button class="btn small" type="button" data-duplicate-site="${esc(s.id)}">${esc(t('duplicate'))}</button>
      </div>
      <div class="share-panel hidden" id="qr-panel-${esc(s.id)}"></div>
    </article>`;
  }).join('')
    : `<p class="muted">${esc(t('noSites'))}</p>`;
  document.querySelectorAll('[data-copy-link]').forEach((btn) => {
    btn.onclick = async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copyLink); btn.textContent = t('copied'); }
      catch { prompt(t('copyLink'), btn.dataset.copyLink); }
    };
  });
  document.querySelectorAll('[data-duplicate-site]').forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        await api('/api/sites/' + btn.dataset.duplicateSite + '/duplicate', { method: 'POST', body: {} });
        alert(t('duplicated'));
        await loadDashboard();
      } catch (err) { alert(err.message); btn.disabled = false; }
    };
  });
  document.querySelectorAll('[data-qr-site]').forEach((btn) => {
    btn.onclick = () => toggleQrPanel(btn.dataset.qrSite, btn.dataset.qrSlug);
  });
  show('dashboard');
}
async function toggleQrPanel(siteId, slug) {
  const panel = $('qr-panel-' + siteId);
  if (!panel) return;
  if (!panel.classList.contains('hidden')) { panel.classList.add('hidden'); return; }
  panel.classList.remove('hidden');
  panel.innerHTML = '<p class="muted">QR…</p>';
  try {
    const data = await api('/api/sites/' + encodeURIComponent(siteId) + '/qr');
    panel.innerHTML = `
      <div class="qr-box">${data.svg}</div>
      <p><code>${esc(data.url)}</code></p>
      <p class="muted">${esc(t('qrNote'))}${data.published ? '' : ' ⚠️ ' + esc(t('draft'))}</p>
      <div class="row wrap" style="justify-content:center">
        <button class="btn small" type="button" data-qr-svg="${esc(siteId)}">${esc(t('downloadSvg'))}</button>
        <button class="btn small" type="button" data-qr-png="${esc(siteId)}">${esc(t('downloadPng'))}</button>
      </div>`;
    panel.querySelector('[data-qr-svg]').onclick = () => {
      const blob = new Blob([data.svg], { type: 'image/svg+xml' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'sitedar-' + slug + '-qr.svg';
      a.click();
      URL.revokeObjectURL(a.href);
    };
    panel.querySelector('[data-qr-png]').onclick = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 1024; canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 1024, 1024);
        ctx.drawImage(img, 0, 0, 1024, 1024);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'sitedar-' + slug + '-qr.png';
        a.click();
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data.svg);
    };
  } catch (err) {
    panel.innerHTML = '<p class="error">' + esc(err.message) + '</p>';
  }
}
function serviceRow(s) {
  const div = document.createElement('div');
  div.className = 'service-row';
  div.innerHTML = `
    <label>Nom <input class="svc-name" maxlength="120" value="${esc(s.name || '')}" placeholder="Ex. Coupe + brushing"></label>
    <label>Description <input class="svc-desc" maxlength="300" value="${esc(s.description || '')}"></label>
    <label>Prix (DH) <input class="svc-price" inputmode="decimal" maxlength="20" value="${esc(s.price || '')}" placeholder="120"></label>
    <span class="svc-move">
      <button class="btn small svc-up" type="button" aria-label="Monter / up">↑</button>
      <button class="btn small svc-down" type="button" aria-label="Descendre / down">↓</button>
    </span>
    <button class="btn small danger svc-remove" type="button">Retirer</button>`;
  div.querySelector('.svc-remove').onclick = () => div.remove();
  div.querySelector('.svc-up').onclick = () => {
    const prev = div.previousElementSibling;
    if (prev) div.parentNode.insertBefore(div, prev);
  };
  div.querySelector('.svc-down').onclick = () => {
    const next = div.nextElementSibling;
    if (next) div.parentNode.insertBefore(next, div);
  };
  return div;
}
async function loadEditor(id) {
  if (!me) { location.hash = '#/login'; return; }
  const { site } = await api('/api/sites/' + encodeURIComponent(id));
  currentSite = site;
  $('editor-title').textContent = site.businessName;
  $('editor-preview').href = '/s/' + site.slug;
  $('editor-publish').textContent = site.published ? t('unpublish') : t('publish');
  $('editor-status').textContent = site.suspendedAt
    ? t('suspended') + ' — /s/' + site.slug
    : site.published
      ? '✅ /s/' + site.slug + ' (sous-domaine réel en Phase 2C)'
      : '📝 /s/' + site.slug + ' → 404';
  for (const k of ['businessName', 'tagline', 'heroTitle', 'heroText', 'phone', 'whatsapp', 'city', 'address', 'openingHours', 'language', 'mapsUrl', 'instagramUrl', 'facebookUrl', 'seoTitle', 'seoDescription']) {
    $('f-' + k).value = site[k] || '';
  }
  selectedTheme = site.theme || 'classic';
  renderThemePicker();
  $('f-primaryColor').value = /^#[0-9a-f]{6}$/i.test(site.primaryColor || '') ? site.primaryColor : '#c2410c';
  const list = $('services-list');
  list.innerHTML = '';
  (site.services || []).forEach((s) => list.appendChild(serviceRow(s)));
  $('editor-error').textContent = ''; $('editor-success').textContent = '';
  $('photos-error').textContent = ''; $('photos-success').textContent = '';
  renderPhotos();
  show('editor');
}

function renderThemePicker() {
  const picker = $('theme-picker');
  if (!picker) return;
  const list = themes.length ? themes : [{ id: 'classic', nameFr: 'Classique', nameAr: 'كلاسيكي', swatches: ['#ffffff', '#c2410c', '#111827'] }];
  picker.innerHTML = list.map((th) => `
    <button type="button" role="radio" aria-checked="${th.id === selectedTheme}" data-theme-option="${esc(th.id)}"
      class="theme-option${th.id === selectedTheme ? ' selected' : ''}">
      <span class="theme-swatches">${(th.swatches || []).map((c) => `<i style="background:${esc(c)}"></i>`).join('')}</span>
      <span>${esc(lang === 'ar' ? (th.nameAr || th.nameFr) : (th.nameFr || th.nameAr))}</span>
    </button>`).join('');
  picker.querySelectorAll('[data-theme-option]').forEach((btn) => {
    btn.onclick = () => { selectedTheme = btn.dataset.themeOption; renderThemePicker(); };
  });
}
async function loadAdmin() {
  if (!me) { location.hash = '#/login'; return; }
  if (me.role !== 'admin') { alert('Admin only.'); location.hash = '#/dashboard'; return; }
  $('admin-error').textContent = '';
  try {
    const { usage } = await api('/api/admin/usage');
    $('admin-usage').innerHTML = `<p>
      👥 ${usage.users} utilisateurs (${usage.proUsers} Pro) ·
      🌐 ${usage.sites} sites (${usage.publishedSites} publiés, ${usage.suspendedSites} suspendus) ·
      📸 ${usage.photos} photos (~${(usage.storageBytes / 1024).toFixed(0)} Ko) ·
      👁️ ${usage.viewsTotal} visites ·
      🧾 ${usage.orders} commandes · ${usage.payments} paiements confirmés (${(usage.paymentsTotalCentimes / 100).toFixed(2)} DH) ·
      DB: ${esc(usage.db)}</p>`;
  } catch (err) { $('admin-usage').innerHTML = '<p class="error">' + esc(err.message) + '</p>'; }
  const [{ users }, { sites }] = await Promise.all([api('/api/admin/users'), api('/api/admin/sites')]);
  $('admin-users').innerHTML = users.map((u) => `
    <article class="card">
      <h3>${esc(u.name)} ${u.role === 'admin' ? '<span class="badge">admin</span>' : ''}</h3>
      <p class="muted">${esc(u.email)} · ${esc(u.plan)} · ${u.sitesCount} site(s)${u.suspendedAt ? ' · ⏸️ suspendu' : ''}${u.emailVerifiedAt ? ' · email vérifié' : ' · email non vérifié (non connecté)'}</p>
      <div class="row wrap">
        <button class="btn small ${u.suspendedAt ? '' : 'danger'}" data-admin-user-suspend="${esc(u.id)}" data-suspended="${u.suspendedAt ? '1' : ''}" type="button">${u.suspendedAt ? 'Réactiver' : 'Suspendre'}</button>
        <button class="btn small" data-admin-reset="${esc(u.id)}" type="button">Lien reset mot de passe</button>
        <button class="btn small" data-admin-grant="${esc(u.id)}" type="button">Accorder Pro 1 mois (grant)</button>
      </div>
    </article>`).join('') || '<p class="muted">Aucun utilisateur.</p>';
  $('admin-sites').innerHTML = sites.map((s) => `
    <article class="card">
      <h3>${esc(s.businessName)}</h3>
      <p class="muted"><code>/s/${esc(s.slug)}</code> · ${esc(s.ownerEmail || '')} · ${s.suspendedAt ? '⏸️ suspendu' : (s.published ? '✅ publié' : '📝 brouillon')}</p>
      ${(s.logo || (s.gallery && s.gallery.length)) ? `<div class="thumb-grid">${[s.logo, ...(s.gallery || [])].filter(Boolean).map((ph) => `<div class="thumb"><img src="${esc(ph.dataUrl)}" alt="${esc(ph.alt || '')}"><button type="button" title="Retirer la photo" data-admin-photo-remove="${esc(s.id)}:${esc(ph.id)}">×</button></div>`).join('')}</div>` : ''}
      <div class="row wrap">
        <a class="btn small" href="/s/${esc(s.slug)}" target="_blank" rel="noopener">Aperçu</a>
        <button class="btn small ${s.suspendedAt ? '' : 'danger'}" data-admin-site-suspend="${esc(s.id)}" data-suspended="${s.suspendedAt ? '1' : ''}" type="button">${s.suspendedAt ? 'Réactiver le site' : 'Suspendre le site'}</button>
      </div>
    </article>`).join('') || '<p class="muted">Aucun site.</p>';

  document.querySelectorAll('[data-admin-user-suspend]').forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api('/api/admin/users/' + btn.dataset.adminUserSuspend + '/suspend',
          { method: 'POST', body: { suspended: !btn.dataset.suspended } });
        $('admin-success').textContent = '✅ Utilisateur mis à jour.';
        await loadAdmin();
      } catch (err) { $('admin-error').textContent = err.message; }
    };
  });
  document.querySelectorAll('[data-admin-photo-remove]').forEach((btn) => {
    btn.onclick = async () => {
      const [siteId, photoId] = btn.dataset.adminPhotoRemove.split(':');
      try {
        await api('/api/admin/sites/' + siteId + '/photos/' + photoId, { method: 'DELETE' });
        $('admin-success').textContent = '✅ Photo retirée.';
        await loadAdmin();
      } catch (err) { $('admin-error').textContent = err.message; }
    };
  });
  document.querySelectorAll('[data-admin-site-suspend]').forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api('/api/admin/sites/' + btn.dataset.adminSiteSuspend + '/suspend',
          { method: 'POST', body: { suspended: !btn.dataset.suspended } });
        $('admin-success').textContent = '✅ Site mis à jour.';
        await loadAdmin();
      } catch (err) { $('admin-error').textContent = err.message; }
    };
  });
  document.querySelectorAll('[data-admin-grant]').forEach((btn) => {
    btn.onclick = async () => {
      try {
        await api('/api/admin/users/' + btn.dataset.adminGrant + '/grant', { method: 'POST', body: { period: 'monthly' } });
        $('admin-success').textContent = '✅ Pro accordé (grant manuel, registre mis à jour).';
        await loadAdmin();
      } catch (err) { $('admin-error').textContent = err.message; }
    };
  });
  document.querySelectorAll('[data-admin-reset]').forEach((btn) => {
    btn.onclick = async () => {
      try {
        const data = await api('/api/admin/users/' + btn.dataset.adminReset + '/reset-link', { method: 'POST', body: {} });
        $('admin-success').innerHTML = '🔗 Lien reset (1h, usage unique) à envoyer au client : <code>' +
          esc(location.origin + '/' + data.resetUrl) + '</code>';
      } catch (err) { $('admin-error').textContent = err.message; }
    };
  });
  try {
    const billing = await api('/api/admin/billing');
    $('admin-billing-total').textContent = 'Total confirmé : ' + (billing.totalCentimes / 100).toFixed(2) + ' DH (' + billing.totalCentimes + ' centimes) · paiement manuel, registre append-only.';
    $('admin-orders').innerHTML = billing.orders.map((o) => `
      <article class="card">
        <h3>Pro ${esc(o.period)} — ${(o.amountCentimes / 100).toFixed(2)} DH</h3>
        <p class="muted">${esc(o.userEmail || o.userId)} · ${esc(o.status)}${o.reference ? ' · réf: ' + esc(o.reference) : ''}${o.method ? ' · ' + esc(o.method) : ''} · ${esc(String(o.createdAt).slice(0, 10))}</p>
        ${o.status === 'awaiting-confirmation' || o.status === 'pending' ? `<div class="row wrap">
          <button class="btn small primary" data-admin-order-confirm="${esc(o.id)}" type="button">Confirmer le paiement</button>
          <button class="btn small danger" data-admin-order-reject="${esc(o.id)}" type="button">Rejeter</button>
        </div>` : ''}
      </article>`).join('') || '<p class="muted">Aucune commande.</p>';
    $('admin-payments').innerHTML = billing.payments.map((pay) => `
      <article class="card"><h3>${(pay.amountCentimes / 100).toFixed(2)} DH — ${esc(pay.method || 'manual')}</h3>
      <p class="muted">${esc(pay.userEmail || pay.userId)} · ${esc(String(pay.periodStart).slice(0, 10))} → ${esc(String(pay.periodEnd).slice(0, 10))}${pay.reference ? ' · réf: ' + esc(pay.reference) : ''}</p></article>`).join('')
      || '<p class="muted">Aucun paiement confirmé.</p>';
    document.querySelectorAll('[data-admin-order-confirm]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await api('/api/admin/billing/orders/' + btn.dataset.adminOrderConfirm + '/confirm', { method: 'POST', body: {} });
          $('admin-success').textContent = '✅ Paiement confirmé, Pro activé.';
          await loadAdmin();
        } catch (err) { $('admin-error').textContent = err.message; }
      };
    });
    document.querySelectorAll('[data-admin-order-reject]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await api('/api/admin/billing/orders/' + btn.dataset.adminOrderReject + '/reject', { method: 'POST', body: {} });
          $('admin-success').textContent = 'Commande rejetée.';
          await loadAdmin();
        } catch (err) { $('admin-error').textContent = err.message; }
      };
    });
  } catch (err) { $('admin-error').textContent = err.message; }
  show('admin');
}

let resetToken = '';
async function route() {
  const hash = location.hash || '#/';
  $('main-nav').classList.remove('open');
  try {
    if (hash === '#/login' || hash === '#/signup') { setAuth(hash === '#/signup' ? 'signup' : 'login'); show('auth'); }
    else if (hash === '#/forgot') show('forgot');
    else if (hash.startsWith('#/reset')) {
      resetToken = new URLSearchParams(hash.split('?')[1] || '').get('token') || '';
      show('reset');
    } else if (hash.startsWith('#/verify')) {
      const token = new URLSearchParams(hash.split('?')[1] || '').get('token') || '';
      try {
        await api('/api/auth/verify-email', { method: 'POST', body: { token } });
        alert('Email vérifié ✅');
      } catch (err) { alert(err.message); }
      location.hash = me ? '#/dashboard' : '#/login';
    }
    else if (hash === '#/billing') await loadBilling();
    else if (hash === '#/admin') await loadAdmin();
    else if (hash === '#/dashboard') await loadDashboard();
    else if (hash.startsWith('#/edit/')) await loadEditor(hash.slice('#/edit/'.length));
    else show('landing');
  } catch (err) {
    if (/Login required/.test(err.message)) { location.hash = '#/login'; }
    else alert(err.message);
  }
}

$('auth-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('auth-error').textContent = '';
  try {
    const body = { email: $('auth-email').value, password: $('auth-password').value };
    if (authMode === 'signup') body.name = $('auth-name').value;
    const data = await api('/api/auth/' + authMode, { method: 'POST', body });
    me = data.user; renderNav(); location.hash = '#/dashboard'; route();
  } catch (err) { $('auth-error').textContent = err.message; }
});
$('demo-fill').onclick = () => { setAuth('login'); $('auth-email').value = 'demo@sitedar.local'; $('auth-password').value = 'demo1234'; };
$('forgot-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('forgot-error').textContent = ''; $('forgot-success').textContent = '';
  try {
    const data = await api('/api/auth/request-reset', { method: 'POST', body: { email: $('forgot-email').value } });
    $('forgot-success').innerHTML = esc(data.message || 'OK') +
      (data.resetUrl ? '<br><a href="' + esc(data.resetUrl) + '">' + esc(data.resetUrl) + '</a>' : '');
  } catch (err) { $('forgot-error').textContent = err.message; }
});
$('reset-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('reset-error').textContent = ''; $('reset-success').textContent = '';
  try {
    const data = await api('/api/auth/reset-password', { method: 'POST', body: { token: resetToken, password: $('reset-password').value } });
    $('reset-success').textContent = data.message;
    me = null; renderNav();
    setTimeout(() => { location.hash = '#/login'; }, 1200);
  } catch (err) { $('reset-error').textContent = err.message; }
});
$('create-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('create-error').textContent = '';
  try {
    const { site } = await api('/api/sites', { method: 'POST', body: {
      templateId: $('create-template').value,
      businessName: $('create-name').value,
      slug: $('create-slug').value.trim().toLowerCase(),
      language: $('create-language').value,
    } });
    location.hash = '#/edit/' + site.id; route();
  } catch (err) { $('create-error').textContent = err.message; }
});
$('service-add').onclick = () => $('services-list').appendChild(serviceRow({}));
$('editor-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!currentSite) return;
  $('editor-error').textContent = ''; $('editor-success').textContent = '';
  const services = [...document.querySelectorAll('.service-row')].map((row) => ({
    name: row.querySelector('.svc-name').value,
    description: row.querySelector('.svc-desc').value,
    price: row.querySelector('.svc-price').value,
  }));
  const body = { services };
  for (const k of ['businessName', 'tagline', 'heroTitle', 'heroText', 'phone', 'whatsapp', 'city', 'address', 'openingHours', 'language', 'primaryColor', 'mapsUrl', 'instagramUrl', 'facebookUrl', 'seoTitle', 'seoDescription']) body[k] = $('f-' + k).value;
  body.theme = selectedTheme;
  try {
    const { site } = await api('/api/sites/' + currentSite.id, { method: 'PUT', body });
    currentSite = site;
    selectedTheme = site.theme || 'classic';
    renderThemePicker();
    $('editor-title').textContent = site.businessName;
    $('editor-success').textContent = '✅ ' + t('save') + ' OK.';
  } catch (err) { $('editor-error').textContent = err.message; }
});
$('editor-publish').onclick = async () => {
  if (!currentSite) return;
  const { site } = await api('/api/sites/' + currentSite.id + '/publish', { method: 'POST', body: { published: !currentSite.published } });
  currentSite = site;
  await loadEditor(site.id);
};
$('editor-delete').onclick = async () => {
  if (!currentSite || !confirm('Supprimer définitivement ce site ?')) return;
  await api('/api/sites/' + currentSite.id, { method: 'DELETE' });
  location.hash = '#/dashboard'; route();
};
$('admin-refresh').onclick = () => loadAdmin().catch((err) => { $('admin-error').textContent = err.message; });
$('admin-export').onclick = async () => {
  try {
    const data = await api('/api/admin/export');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sitedar-export.json';
    a.click();
    URL.revokeObjectURL(a.href);
    $('admin-success').textContent = '✅ Export téléchargé. Gardez ce fichier secret.';
  } catch (err) { $('admin-error').textContent = err.message; }
};
$('admin-import').onclick = async () => {
  $('admin-error').textContent = ''; $('admin-success').textContent = '';
  if (!$('admin-import-confirm').checked) { $('admin-error').textContent = 'Cochez la confirmation RESTORE.'; return; }
  let data;
  try { data = JSON.parse($('admin-import-text').value); }
  catch { $('admin-error').textContent = 'JSON invalide.'; return; }
  try {
    const out = await api('/api/admin/import', { method: 'POST', body: { confirm: 'RESTORE', data } });
    $('admin-success').textContent = `✅ Restauré : ${out.users} utilisateurs, ${out.sites} sites. Reconnectez-vous.`;
    me = null; renderNav();
    setTimeout(() => { location.hash = '#/login'; }, 1200);
  } catch (err) { $('admin-error').textContent = err.message; }
};

/* ---------------- Phase 2B: photos (client compression) ---------------- */
function compressImageFile(file, maxDim) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, (maxDim || 1200) / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        // JPEG re-encode keeps uploads small; PNG logos with transparency
        // stay PNG when the source is PNG and small enough.
        const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(type, 0.82));
      } catch (err) { URL.revokeObjectURL(url); reject(err); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible. / Unreadable image.')); };
    img.src = url;
  });
}
function planLimits() {
  const pro = me && (me.planStatus === 'pro' || me.planStatus === 'grace');
  return pro ? { maxGalleryPhotos: 12, logo: true, label: 'Pro' } : { maxGalleryPhotos: 3, logo: false, label: 'Free' };
}
function renderPhotos() {
  if (!currentSite) return;
  const limits = planLimits();
  const gallery = currentSite.gallery || [];
  $('photos-note').textContent = (lang === 'ar'
    ? `الخطة ${limits.label}: الشعار ${limits.logo ? 'مفعّل' : 'Pro فقط'} · المعرض ${gallery.length}/${limits.maxGalleryPhotos} صور. تُضغط الصور على هاتفك (1200px كحد أقصى) قبل الإرسال.`
    : `Plan ${limits.label} : logo ${limits.logo ? 'activé' : 'réservé Pro'} · galerie ${gallery.length}/${limits.maxGalleryPhotos} photos. Compression sur votre téléphone (max 1200px) avant envoi.`);
  $('logo-preview').innerHTML = currentSite.logo
    ? `<img src="${esc(currentSite.logo.dataUrl)}" alt="${esc(currentSite.logo.alt || '')}">`
    : `<span class="muted">${lang === 'ar' ? 'لا شعار بعد' : 'Aucun logo'}</span>`;
  $('logo-remove').classList.toggle('hidden', !currentSite.logo);
  $('gallery-preview').innerHTML = gallery.map((ph) => `
    <div class="thumb"><img src="${esc(ph.dataUrl)}" alt="${esc(ph.alt || '')}" loading="lazy">
    <button type="button" title="Retirer" data-photo-remove="${esc(ph.id)}">×</button></div>`).join('')
    || `<p class="muted">${lang === 'ar' ? 'لا صور بعد' : 'Aucune photo'}</p>`;
  document.querySelectorAll('[data-photo-remove]').forEach((btn) => {
    btn.onclick = () => removePhoto(btn.dataset.photoRemove);
  });
}
async function uploadPhoto(kind, file) {
  if (!currentSite || !file) return;
  $('photos-error').textContent = ''; $('photos-success').textContent = '';
  try {
    const dataUrl = await compressImageFile(file, kind === 'logo' ? 600 : 1200);
    const out = await api('/api/sites/' + currentSite.id + '/photos', {
      method: 'POST', body: { kind, dataUrl, alt: currentSite.businessName },
    });
    currentSite = out.site;
    renderPhotos();
    $('photos-success').textContent = '✅ Photo ajoutée.';
  } catch (err) { $('photos-error').textContent = err.message; }
}
async function removePhoto(photoId) {
  if (!currentSite) return;
  $('photos-error').textContent = '';
  try {
    const out = await api('/api/sites/' + currentSite.id + '/photos/' + photoId, { method: 'DELETE' });
    currentSite = out.site;
    renderPhotos();
    $('photos-success').textContent = '✅ Photo retirée.';
  } catch (err) { $('photos-error').textContent = err.message; }
}
$('logo-file').addEventListener('change', (e) => { uploadPhoto('logo', e.target.files[0]); e.target.value = ''; });
$('gallery-file').addEventListener('change', (e) => { uploadPhoto('gallery', e.target.files[0]); e.target.value = ''; });
$('logo-remove').onclick = () => { if (currentSite && currentSite.logo) removePhoto(currentSite.logo.id); };

/* ---------------- Phase 2B: billing UI ---------------- */
const dh = (centimes) => (centimes / 100).toFixed(2) + ' DH';
async function loadBilling() {
  if (!me) { location.hash = '#/login'; return; }
  $('billing-error').textContent = '';
  const data = await api('/api/billing');
  me = data.user; renderNav();
  const status = me.planStatus || 'free';
  $('billing-status').innerHTML = `
    <h3>${esc(t('plan'))} : ${esc(me.plan || 'free')}${me.planExpiresAt ? ' · ' + esc(String(me.planExpiresAt).slice(0, 10)) : ''}</h3>
    <p class="muted">${status === 'grace' ? '⚠️ Pro expiré — grâce 7 jours, renouvelez vite.'
      : status === 'expired' ? '⏸️ Pro expiré — sites publics en pause (rien supprimé), renouvelez pour réactiver.'
      : status === 'pro' ? '✅ Pro actif.'
      : 'Free : 1 site, 3 photos, badge SiteDar. Pro : 5 sites, logo, 12 photos, sans badge.'}</p>`;
  $('billing-orders').innerHTML = data.orders.map((o) => `
    <article class="card">
      <h3>Pro ${esc(o.period)} — ${dh(o.amountCentimes)}</h3>
      <p class="muted">${esc(o.status)} · ${esc(String(o.createdAt).slice(0, 10))}${o.reference ? ' · réf: ' + esc(o.reference) : ''}</p>
      ${o.status === 'pending' ? `
        <p class="muted">1) Contactez-nous pour les instructions de paiement manuel. 2) Payez. 3) Envoyez votre référence ici :</p>
        <div class="row wrap">
          <input id="ref-${esc(o.id)}" placeholder="Référence de paiement" maxlength="120" style="flex:1;min-width:180px">
          <select id="method-${esc(o.id)}" style="width:auto">
            <option value="transfer">Virement</option><option value="cash">Espèces</option>
            <option value="agency">Agence</option><option value="manual">Autre manuel</option>
          </select>
          <button class="btn small primary" data-order-reference="${esc(o.id)}" type="button">Envoyer la référence</button>
        </div>` : o.status === 'awaiting-confirmation'
        ? '<p class="muted">⏳ En attente de confirmation par un administrateur.</p>' : ''}
    </article>`).join('') || '<p class="muted">Aucune commande.</p>';
  $('billing-payments').innerHTML = data.payments.map((pay) => `
    <article class="card"><h3>${dh(pay.amountCentimes)} — ${esc(pay.method || 'manual')}</h3>
    <p class="muted">${esc(String(pay.periodStart).slice(0, 10))} → ${esc(String(pay.periodEnd).slice(0, 10))}${pay.reference ? ' · réf: ' + esc(pay.reference) : ''}</p></article>`).join('')
    || '<p class="muted">Aucun paiement confirmé.</p>';
  document.querySelectorAll('[data-order-reference]').forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.orderReference;
      try {
        await api('/api/billing/orders/' + id + '/reference', {
          method: 'POST',
          body: { reference: $('ref-' + id).value, method: $('method-' + id).value },
        });
        $('billing-success').textContent = '✅ Référence envoyée. Un administrateur va confirmer.';
        await loadBilling();
      } catch (err) { $('billing-error').textContent = err.message; }
    };
  });
  show('billing');
}
async function createOrder(period) {
  $('billing-error').textContent = ''; $('billing-success').textContent = '';
  try {
    const out = await api('/api/billing/orders', { method: 'POST', body: { period } });
    $('billing-success').textContent = '✅ Commande créée : ' + dh(out.order.amountCentimes) + '. ' + out.instructions;
    await loadBilling();
  } catch (err) { $('billing-error').textContent = err.message; }
}
$('order-monthly').onclick = () => createOrder('monthly');
$('order-yearly').onclick = () => createOrder('yearly');

window.addEventListener('hashchange', route);
(async () => {
  applyLang(lang);
  await loadTemplates();
  try { me = (await api('/api/me')).user; } catch { me = null; }
  renderNav();
  route();
})();
