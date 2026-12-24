'use strict';
/**
 * SiteDar (working name only) — Website Builder SaaS, Phase 2B.
 * Zero-dependency Node.js.
 *
 * Storage: async adapter interface with two implementations:
 *  - JsonStore  (default local/test; ephemeral /tmp on Vercel staging)
 *  - NeonStore  (when DATABASE_URL is present: Neon Postgres via its
 *                serverless HTTP SQL endpoint, global fetch, no deps)
 * Live Neon is NOT connected until Waha creates a free Neon project and
 * enters DATABASE_URL in the hosting env settings himself (docs/NEON-SETUP.md).
 * Email is NOT connected: password reset is admin-assisted / local-dev link.
 * Phase 2B: photo upload (validated data URLs stored in the site record —
 * works in JSON + Neon jsonb; object storage is a later optimization),
 * Free/Pro plans enforced server-side, manual billing (integer centimes,
 * admin-confirmed, append-only ledger). Pricing is a hypothesis / early
 * access; no online payment gateway, no invented payment details.
 * Domains/subdomains are Phase 2C (needs Waha's domain decision).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
// On Vercel the project filesystem is read-only except /tmp, so staging
// without DATABASE_URL uses an ephemeral /tmp DB (data may reset).
const DEFAULT_DB = process.env.VERCEL
  ? '/tmp/sitedar-db.json'
  : path.join(ROOT, 'data', 'db.json');
const DEMO_EMAIL = 'demo@sitedar.local';
const DEMO_PASSWORD = 'demo1234';
const ADMIN_EMAIL_LOCAL = 'admin@sitedar.local';
const ADMIN_PASSWORD_LOCAL = 'admin1234'; // local JSON mode only, never seeded in production
const DEMO_PHONE = '212600000000'; // demo placeholder only — never a real number
const RESERVED_SLUGS = new Set(['api', 's', 'admin', 'login', 'signup', 'dashboard', 'app', 'www', 'static', 'public', 'health', 'reset', 'pricing', 'terms', 'privacy', 'contact', 'billing']);
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;
const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour
const VERIFY_TTL_MS = 7 * 24 * 3600 * 1000;

/* Phase 2B plans — pricing is a hypothesis to validate (early access).
   Money is always integer centimes. Manual payment only. */
const PLANS = {
  free: { id: 'free', maxSites: 1, maxGalleryPhotos: 3, logo: false, badge: true },
  pro: { id: 'pro', maxSites: 5, maxGalleryPhotos: 12, logo: true, badge: false },
};
const BILLING_PERIODS = {
  monthly: { id: 'monthly', months: 1, amountCentimes: 4900 }, // 49 DH hypothesis
  yearly: { id: 'yearly', months: 12, amountCentimes: 49000 }, // 490 DH hypothesis
};
const DONE_FOR_YOU_CENTIMES = 49900; // 499 DH one-time hypothesis (service note only)
const GRACE_MS = 7 * 24 * 3600 * 1000; // 7-day grace after Pro expiry
const MAX_PHOTO_BYTES = 900 * 1024; // stored (decoded) cap per photo

// Travel first: approved first segment (travel agencies), others kept.
const TEMPLATES = [
  {
    id: 'travel', name: 'Travel Agency', icon: '✈️', featured: true, gradient: 'linear-gradient(135deg,#0c4a6e,#0284c7)',
    defaultColor: '#0369a1', tagline: 'Voyages · Omra · Billets',
    heroTitle: 'Voyagez l’esprit tranquille', heroText: 'Billets, hôtels, Omra et voyages organisés, avec un accompagnement de A à Z.',
    services: [
      { name: 'Billets d’avion', description: 'Toutes destinations, meilleurs tarifs du jour.', price: '' },
      { name: 'Voyage organisé', description: 'Programme complet : transport, hôtel et visites.', price: '2900' },
      { name: 'Assistance visa', description: 'Préparation et suivi de votre dossier.', price: '300' },
    ],
  },
  {
    id: 'cafe', name: 'Cafe / Restaurant', icon: '☕', gradient: 'linear-gradient(135deg,#7c2d12,#ea580c)',
    defaultColor: '#c2410c', tagline: 'Café · Restaurant · Terrasse',
    heroTitle: 'Bienvenue chez nous', heroText: 'Une cuisine simple, fraîche et faite maison, au cœur de votre ville.',
    services: [
      { name: 'Petit-déjeuner complet', description: 'Café, jus d’orange, msemen, œufs et fromage.', price: '35' },
      { name: 'Tajine du jour', description: 'Servi avec pain maison et thé à la menthe.', price: '55' },
      { name: 'Café crème', description: 'Grains fraîchement moulus.', price: '14' },
    ],
  },
  {
    id: 'salon', name: 'Salon / Beauty', icon: '✂️', gradient: 'linear-gradient(135deg,#831843,#ec4899)',
    defaultColor: '#be185d', tagline: 'Coiffure · Beauté · Soins',
    heroTitle: 'Révélez votre beauté', heroText: 'Coupe, coloration et soins par une équipe attentive, sur rendez-vous.',
    services: [
      { name: 'Coupe + brushing', description: 'Diagnostic, shampoing et finition.', price: '120' },
      { name: 'Coloration', description: 'Produits professionnels, devis selon longueur.', price: '250' },
      { name: 'Manucure', description: 'Soin des mains et pose de vernis.', price: '80' },
    ],
  },
  {
    id: 'portfolio', name: 'Portfolio / Freelancer', icon: '💼', gradient: 'linear-gradient(135deg,#312e81,#7c3aed)',
    defaultColor: '#6d28d9', tagline: 'Freelance · Services · Projets',
    heroTitle: 'Je crée des solutions pour votre business', heroText: 'Présentez vos services, vos projets et recevez des demandes directement sur WhatsApp.',
    services: [
      { name: 'Site vitrine', description: 'Design moderne, rapide et adapté au mobile.', price: '1500' },
      { name: 'Identité visuelle', description: 'Logo, couleurs et supports de base.', price: '800' },
      { name: 'Consultation', description: 'Une heure pour clarifier votre projet.', price: '200' },
    ],
  },
];
const templateById = (id) => TEMPLATES.find((t) => t.id === id);

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
const tokenHash = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}
function makeUser(name, email, password, plan, role) {
  const salt = crypto.randomBytes(16).toString('hex');
  return {
    id: crypto.randomUUID(), name, email: String(email).toLowerCase(),
    salt, passwordHash: hashPassword(password, salt),
    plan: plan || 'free', role: role || 'user',
    emailVerifiedAt: null, planExpiresAt: null, suspendedAt: null,
    createdAt: new Date().toISOString(),
  };
}
function verifyPassword(user, password) {
  const candidate = Buffer.from(hashPassword(password, user.salt), 'hex');
  const stored = Buffer.from(user.passwordHash, 'hex');
  return candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored);
}
function publicUser(u) {
  return {
    id: u.id, name: u.name, email: u.email, plan: u.plan, role: u.role || 'user',
    planExpiresAt: u.planExpiresAt || null,
    planStatus: planStatus(u),
    emailVerifiedAt: u.emailVerifiedAt || null, suspendedAt: u.suspendedAt || null,
    createdAt: u.createdAt,
  };
}
/**
 * Effective plan state. Free users are always 'free'. Pro with a future
 * expiry is 'pro'; within 7 days after expiry is 'grace' (sites stay live,
 * dashboard warns); past grace is 'expired' (public sites pause, nothing
 * is deleted, editor/export stay accessible). Pro granted without an
 * expiry (legacy/demo) is treated as active.
 */
function planStatus(u, now) {
  const t = now || Date.now();
  if (!u || u.plan !== 'pro') return 'free';
  if (!u.planExpiresAt) return 'pro';
  const exp = Date.parse(u.planExpiresAt);
  if (Number.isNaN(exp) || exp > t) return 'pro';
  if (exp + GRACE_MS > t) return 'grace';
  return 'expired';
}
function effectivePlan(u, now) {
  const status = planStatus(u, now);
  return (status === 'pro' || status === 'grace') ? PLANS.pro : PLANS.free;
}
function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + months);
  if (d.getUTCDate() < day) d.setUTCDate(0); // clamp month-end (e.g. Jan 31 -> Feb 28)
  return d;
}
function normalizeUser(u) {
  u.role = u.role || 'user';
  if (u.emailVerifiedAt === undefined) u.emailVerifiedAt = null;
  if (u.planExpiresAt === undefined) u.planExpiresAt = null;
  if (u.suspendedAt === undefined) u.suspendedAt = null;
  u.plan = u.plan || 'free';
  return u;
}
function normalizeSite(s) {
  if (s.suspendedAt === undefined) s.suspendedAt = null;
  if (s.logo === undefined) s.logo = null;
  if (!Array.isArray(s.gallery)) s.gallery = [];
  return s;
}

/**
 * Validate an uploaded photo data URL by magic bytes (never trust the
 * declared type alone). Returns { mime, sizeBytes } or { error }.
 * Accepted: JPEG, PNG, WebP. Stored decoded size capped at MAX_PHOTO_BYTES.
 */
function validatePhotoDataUrl(dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/.exec(String(dataUrl || ''));
  if (!m) return { error: 'Photo must be a JPEG, PNG or WebP image (data URL).' };
  let buf;
  try { buf = Buffer.from(m[2].replace(/\s/g, ''), 'base64'); } catch { return { error: 'Photo data is not valid base64.' }; }
  if (!buf.length) return { error: 'Photo is empty.' };
  if (buf.length > MAX_PHOTO_BYTES) {
    return { error: `Photo too large (${Math.round(buf.length / 1024)} KB). Maximum ${Math.round(MAX_PHOTO_BYTES / 1024)} KB after compression.` };
  }
  let mime = null;
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) mime = 'image/jpeg';
  else if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) mime = 'image/png';
  else if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') mime = 'image/webp';
  if (!mime) return { error: 'Photo content is not a real JPEG, PNG or WebP image.' };
  if (mime !== 'image/' + m[1]) return { error: 'Photo type does not match its content.' };
  return { mime, sizeBytes: buf.length };
}
function cleanAlt(v, fallback) {
  return String(v == null ? (fallback || '') : v).trim().slice(0, 160);
}
class UniqueConflict extends Error {
  constructor(message) { super(message || 'Unique conflict'); this.code = 'UNIQUE_CONFLICT'; }
}

/* ------------------------------------------------------------------ */
/* Storage adapters                                                    */
/* Collections: users, sessions, sites, resetTokens,                   */
/* billingOrders, payments (append-only ledger).                        */
/* Unique key per record: users=lower(email), sites=slug,              */
/* sessions/resetTokens=tokenHash, billingOrders/payments=none.        */
/* ------------------------------------------------------------------ */
const COLLECTIONS = ['users', 'sessions', 'sites', 'resetTokens', 'billingOrders', 'payments'];
const uniqOf = (coll, rec) => {
  if (coll === 'users') return String(rec.email || '').toLowerCase();
  if (coll === 'sites') return String(rec.slug || '').toLowerCase();
  if (coll === 'billingOrders' || coll === 'payments') return null;
  return rec.tokenHash || null;
};

class JsonStore {
  constructor(dbPath) {
    this.mode = 'json-local';
    this.dbPath = dbPath;
    this.data = { users: [], sessions: [], sites: [], resetTokens: [], billingOrders: [], payments: [] };
    if (fs.existsSync(dbPath)) {
      try { this.data = { ...this.data, ...JSON.parse(fs.readFileSync(dbPath, 'utf8')) }; } catch { /* start fresh */ }
    }
    for (const c of COLLECTIONS) this.data[c] = Array.isArray(this.data[c]) ? this.data[c] : [];
    this.data.users.forEach(normalizeUser);
    this.data.sites.forEach(normalizeSite);
  }
  async init() { return this; }
  save() {
    try {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
      const tmp = this.dbPath + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
      fs.renameSync(tmp, this.dbPath);
    } catch (err) {
      console.error('JsonStore.save failed (continuing in-memory):', err.message);
    }
  }
  async list(coll) { return [...this.data[coll]]; }
  async getById(coll, id) { return this.data[coll].find((r) => r.id === id) || null; }
  async getByUniq(coll, uniq) {
    const u = String(uniq).toLowerCase();
    return this.data[coll].find((r) => String(uniqOf(coll, r) || '').toLowerCase() === u) || null;
  }
  async insert(coll, rec) {
    const uniq = uniqOf(coll, rec);
    if (uniq && await this.getByUniq(coll, uniq)) throw new UniqueConflict(`${coll} unique key already exists`);
    this.data[coll].push(rec); this.save();
    return rec;
  }
  async update(coll, rec) {
    const i = this.data[coll].findIndex((r) => r.id === rec.id);
    if (i === -1) throw new Error('record not found');
    const uniq = uniqOf(coll, rec);
    if (uniq) {
      const clash = this.data[coll].find((r) => r.id !== rec.id && String(uniqOf(coll, r) || '').toLowerCase() === String(uniq).toLowerCase());
      if (clash) throw new UniqueConflict(`${coll} unique key already exists`);
    }
    this.data[coll][i] = rec; this.save();
    return rec;
  }
  async remove(coll, id) {
    this.data[coll] = this.data[coll].filter((r) => r.id !== id); this.save();
  }
  async removeWhere(coll, pred) {
    this.data[coll] = this.data[coll].filter((r) => !pred(r)); this.save();
  }
  async exportAll() {
    return {
      users: this.data.users, sites: this.data.sites,
      billingOrders: this.data.billingOrders, payments: this.data.payments,
    };
  }
  async importAll(data) {
    this.data.users = (data.users || []).map(normalizeUser);
    this.data.sites = (data.sites || []).map(normalizeSite);
    this.data.billingOrders = Array.isArray(data.billingOrders) ? data.billingOrders : [];
    this.data.payments = Array.isArray(data.payments) ? data.payments : [];
    this.data.sessions = [];
    this.data.resetTokens = [];
    this.save();
  }
}

const NEON_TABLES = {
  users: 'sitedar_users', sessions: 'sitedar_sessions',
  sites: 'sitedar_sites', resetTokens: 'sitedar_reset_tokens',
  billingOrders: 'sitedar_billing_orders', payments: 'sitedar_payments',
};

class NeonStore {
  /**
   * Neon Postgres via serverless HTTP SQL endpoint.
   * POST https://<host>/sql  headers: Neon-Connection-String: <DATABASE_URL>
   * body: { query, params }  ->  { rows: [...] }
   * Each record is one row: id text PK, uniq text (unique index), data jsonb.
   */
  constructor(databaseUrl, options) {
    const opts = options || {};
    this.mode = 'neon';
    this.databaseUrl = databaseUrl;
    this.fetchImpl = opts.neonFetch || globalThis.fetch;
    let host = '';
    try { host = new URL(databaseUrl).host; } catch { throw new Error('DATABASE_URL is not a valid URL'); }
    this.endpoint = opts.neonEndpoint || `https://${host}/sql`;
    this.initialized = false;
  }
  async sql(query, params) {
    const res = await this.fetchImpl(this.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': this.databaseUrl,
      },
      body: JSON.stringify({ query, params: params || [] }),
    });
    let payload = null;
    try { payload = await res.json(); } catch { /* non-JSON */ }
    if (!res.ok) {
      const message = (payload && (payload.message || payload.error)) || `Neon SQL HTTP ${res.status}`;
      if ((payload && payload.code === '23505') || /duplicate key|unique/i.test(message)) {
        throw new UniqueConflict(message);
      }
      throw new Error(message);
    }
    return (payload && payload.rows) || [];
  }
  async init() {
    if (this.initialized) return this;
    for (const table of Object.values(NEON_TABLES)) {
      await this.sql(`CREATE TABLE IF NOT EXISTS ${table} (id text PRIMARY KEY, uniq text, data jsonb NOT NULL)`, []);
      await this.sql(`CREATE UNIQUE INDEX IF NOT EXISTS ${table}_uniq_idx ON ${table} (uniq) WHERE uniq IS NOT NULL`, []);
    }
    this.initialized = true;
    return this;
  }
  rowsToRecords(rows) {
    return rows.map((r) => (typeof r.data === 'string' ? JSON.parse(r.data) : r.data));
  }
  async list(coll) {
    const rows = await this.sql(`SELECT data FROM ${NEON_TABLES[coll]}`, []);
    const records = this.rowsToRecords(rows);
    if (coll === 'users') records.forEach(normalizeUser);
    if (coll === 'sites') records.forEach(normalizeSite);
    return records;
  }
  async getById(coll, id) {
    const rows = await this.sql(`SELECT data FROM ${NEON_TABLES[coll]} WHERE id = $1`, [id]);
    const rec = this.rowsToRecords(rows)[0] || null;
    if (rec && coll === 'users') normalizeUser(rec);
    if (rec && coll === 'sites') normalizeSite(rec);
    return rec;
  }
  async getByUniq(coll, uniq) {
    const rows = await this.sql(`SELECT data FROM ${NEON_TABLES[coll]} WHERE uniq = $1`, [String(uniq).toLowerCase()]);
    const rec = this.rowsToRecords(rows)[0] || null;
    if (rec && coll === 'users') normalizeUser(rec);
    if (rec && coll === 'sites') normalizeSite(rec);
    return rec;
  }
  async insert(coll, rec) {
    await this.sql(
      `INSERT INTO ${NEON_TABLES[coll]} (id, uniq, data) VALUES ($1, $2, $3::jsonb)`,
      [rec.id, uniqOf(coll, rec) ? String(uniqOf(coll, rec)).toLowerCase() : null, JSON.stringify(rec)],
    );
    return rec;
  }
  async update(coll, rec) {
    const rows = await this.sql(
      `UPDATE ${NEON_TABLES[coll]} SET uniq = $2, data = $3::jsonb WHERE id = $1 RETURNING id`,
      [rec.id, uniqOf(coll, rec) ? String(uniqOf(coll, rec)).toLowerCase() : null, JSON.stringify(rec)],
    );
    if (!rows.length) throw new Error('record not found');
    return rec;
  }
  async remove(coll, id) {
    await this.sql(`DELETE FROM ${NEON_TABLES[coll]} WHERE id = $1`, [id]);
  }
  async removeWhere(coll, pred) {
    const all = await this.list(coll);
    for (const rec of all) if (pred(rec)) await this.remove(coll, rec.id);
  }
  async exportAll() {
    return {
      users: await this.list('users'), sites: await this.list('sites'),
      billingOrders: await this.list('billingOrders'), payments: await this.list('payments'),
    };
  }
  async importAll(data) {
    for (const coll of COLLECTIONS) await this.sql(`DELETE FROM ${NEON_TABLES[coll]}`, []);
    for (const u of data.users || []) await this.insert('users', normalizeUser(u));
    for (const s of data.sites || []) await this.insert('sites', normalizeSite(s));
    for (const o of data.billingOrders || []) await this.insert('billingOrders', o);
    for (const pay of data.payments || []) await this.insert('payments', pay);
  }
}

function validateSlug(slug) {
  if (typeof slug !== 'string' || !SLUG_RE.test(slug)) return 'Slug must be 3-40 chars: lowercase letters, numbers and hyphens, not starting/ending with a hyphen.';
  if (RESERVED_SLUGS.has(slug)) return 'This slug is reserved.';
  return null;
}
function cleanPhone(v) {
  if (v == null || v === '') return '';
  return String(v).replace(/[^\d]/g, '');
}
function sanitizeSiteInput(body, existing) {
  const errors = [];
  const out = { ...(existing || {}) };
  const str = (key, max) => {
    if (body[key] !== undefined) out[key] = String(body[key] == null ? '' : body[key]).trim().slice(0, max);
  };
  str('businessName', 120); str('tagline', 160); str('heroTitle', 160); str('heroText', 600);
  str('city', 80); str('address', 200); str('openingHours', 160);
  if (body.phone !== undefined) out.phone = cleanPhone(body.phone);
  if (body.whatsapp !== undefined) out.whatsapp = cleanPhone(body.whatsapp);
  for (const k of ['phone', 'whatsapp']) {
    if (out[k] && !/^\d{8,15}$/.test(out[k])) errors.push(k + ' must be 8-15 digits (international format, e.g. 2126…).');
  }
  if (body.primaryColor !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(body.primaryColor))) errors.push('primaryColor must be a hex color like #c2410c.');
    else out.primaryColor = String(body.primaryColor).toLowerCase();
  }
  if (body.language !== undefined) {
    if (!['ar', 'fr'].includes(body.language)) errors.push('language must be "ar" or "fr".');
    else out.language = body.language;
  }
  if (body.services !== undefined) {
    if (!Array.isArray(body.services)) errors.push('services must be a list.');
    else {
      out.services = body.services.slice(0, 20).map((s) => ({
        name: String((s && s.name) || '').trim().slice(0, 120),
        description: String((s && s.description) || '').trim().slice(0, 300),
        price: String((s && s.price) == null ? '' : s.price).trim().slice(0, 20),
      })).filter((s) => s.name);
    }
  }
  if (body.published !== undefined) out.published = !!body.published;
  if (!out.businessName) errors.push('businessName is required.');
  return { out, errors };
}

function renderPublicSite(site, owner) {
  const t = templateById(site.templateId) || TEMPLATES[0];
  const ar = site.language === 'ar';
  const dir = ar ? 'rtl' : 'ltr';
  const plan = effectivePlan(owner);
  const L = ar
    ? { services: 'خدماتنا', gallery: 'صور', contact: 'تواصل معنا', hours: 'أوقات العمل', whatsapp: 'راسلنا على واتساب', call: 'اتصل بنا', price: 'درهم', about: 'من نحن', made: 'موقع تجريبي — SiteDar (اسم مؤقت)', badge: 'صُنع بواسطة SiteDar', demoPhotos: 'صور توضيحية — أضف صورك الحقيقية من المحرر.' }
    : { services: 'Nos services', gallery: 'Galerie', contact: 'Contact', hours: 'Horaires', whatsapp: 'Discuter sur WhatsApp', call: 'Nous appeler', price: 'DH', about: 'À propos', made: 'Site de test — SiteDar (nom de travail)', badge: 'Créé avec SiteDar', demoPhotos: 'Visuels de démonstration — ajoutez vos vraies photos depuis l’éditeur.' };
  const wa = site.whatsapp ? `https://wa.me/${esc(site.whatsapp)}?text=${encodeURIComponent('Bonjour ' + site.businessName)}` : '';
  const services = (site.services || []).map((s) => `
      <article class="card"><h3>${esc(s.name)}</h3>${s.description ? `<p>${esc(s.description)}</p>` : ''}${s.price ? `<p class="price">${esc(s.price)} ${L.price}</p>` : ''}</article>`).join('');
  // Only validated image data URLs are ever stored; re-check before render.
  const safePhoto = (ph) => (ph && !validatePhotoDataUrl(ph.dataUrl).error) ? ph : null;
  const logo = plan.logo ? safePhoto(site.logo) : null;
  // Over-limit photos after a downgrade are hidden, never deleted.
  const gallery = (site.gallery || []).map(safePhoto).filter(Boolean).slice(0, plan.maxGalleryPhotos);
  const galleryHtml = gallery.length
    ? `<div class="gallery">${gallery.map((ph) => `<img class="photo" src="${esc(ph.dataUrl)}" alt="${esc(cleanAlt(ph.alt, site.businessName))}" loading="lazy">`).join('')}</div>`
    : `<div class="gallery">
<div class="tile" style="background:${t.gradient}">${t.icon}</div>
<div class="tile" style="background:linear-gradient(135deg,${esc(site.primaryColor)},#111827)">✦</div>
<div class="tile" style="background:linear-gradient(135deg,#111827,${esc(site.primaryColor)})">✦</div>
</div><p class="tag">${L.demoPhotos}</p>`;
  const brandHtml = logo
    ? `<img class="logo-img" src="${esc(logo.dataUrl)}" alt="${esc(cleanAlt(logo.alt, site.businessName))}">`
    : `<span>${t.icon}</span>`;
  const badgeHtml = plan.badge
    ? `<p class="sitedar-badge"><a href="/" rel="noopener">${esc(L.badge)}</a></p>` : '';
  return `<!DOCTYPE html>
<html lang="${ar ? 'ar' : 'fr'}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(site.businessName)} — ${esc(site.tagline || t.name)}</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111827;background:#fff;line-height:1.55}
header{position:sticky;top:0;background:rgba(255,255,255,.95);border-bottom:1px solid #e5e7eb;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.brand{font-weight:800;font-size:1.1rem;display:flex;align-items:center;gap:10px}.tag{color:#6b7280;font-size:.9rem}
.logo-img{height:44px;width:auto;max-width:160px;object-fit:contain;border-radius:8px}
.photo{width:100%;height:190px;object-fit:cover;border-radius:16px;display:block}
.sitedar-badge{text-align:center;margin:0;padding:10px;background:#fff7ed;border-top:1px solid #fed7aa;font-weight:700}
.sitedar-badge a{color:#9a3412;text-decoration:none}
.hero{background:${t.gradient};color:#fff;padding:64px 20px;text-align:center}
.hero h1{font-size:clamp(1.9rem,6vw,3.2rem);margin:0 0 12px}.hero p{max-width:640px;margin:0 auto 24px;opacity:.95}
.btn{display:inline-block;background:${esc(site.primaryColor)};color:#fff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:999px}
.btn.light{background:#fff;color:#111827}
section{max-width:1040px;margin:0 auto;padding:44px 20px}h2{font-size:1.6rem;margin:0 0 18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}
.card{border:1px solid #e5e7eb;border-radius:16px;padding:20px;background:#fff}.card h3{margin:0 0 8px}.price{font-weight:800;color:${esc(site.primaryColor)};font-size:1.1rem}
.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}
.tile{height:150px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:2.6rem;color:#fff}
.contact{background:#f9fafb;border-radius:20px;padding:28px}
footer{text-align:center;color:#6b7280;padding:28px 16px;font-size:.9rem;border-top:1px solid #e5e7eb}
.wa-float{position:fixed;bottom:18px;inset-inline-end:18px;background:#22c55e;color:#fff;text-decoration:none;font-weight:800;padding:14px 20px;border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.25)}
@media (max-width:640px){.hero{padding:44px 16px}section{padding:32px 16px}header{padding:10px 14px}}
</style></head>
<body>
<header><div><div class="brand">${brandHtml} ${esc(site.businessName)}</div><div class="tag">${esc(site.tagline || '')}</div></div>
${wa ? `<a class="btn" href="${wa}" target="_blank" rel="noopener">${L.whatsapp}</a>` : ''}</header>
<div class="hero"><h1>${esc(site.heroTitle || site.businessName)}</h1><p>${esc(site.heroText || '')}</p>
${wa ? `<a class="btn light" href="${wa}" target="_blank" rel="noopener">${L.whatsapp}</a>` : ''}</div>
<section><h2>${L.about}</h2><p>${esc(site.heroText || site.tagline || '')}</p></section>
<section><h2>${L.services}</h2><div class="grid">${services || '<p>—</p>'}</div></section>
<section><h2>${L.gallery}</h2>${galleryHtml}</section>
<section><div class="contact"><h2>${L.contact}</h2>
${site.address || site.city ? `<p>📍 ${esc([site.address, site.city].filter(Boolean).join(', '))}</p>` : ''}
${site.openingHours ? `<p>🕐 ${L.hours} : ${esc(site.openingHours)}</p>` : ''}
${site.phone ? `<p>📞 <a href="tel:+${esc(site.phone)}">${esc(site.phone)}</a></p>` : ''}
${wa ? `<p><a class="btn" href="${wa}" target="_blank" rel="noopener">${L.whatsapp}</a></p>` : ''}
</div></section>
<footer>${esc(site.businessName)} · ${L.made}</footer>
${badgeHtml}
${wa ? `<a class="wa-float" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
</body></html>`;
}

function renderPausedSite(site, reason) {
  const ar = site && site.language === 'ar';
  const title = ar ? 'الموقع متوقف مؤقتاً' : 'Site temporairement en pause';
  const text = reason === 'plan-expired'
    ? (ar
      ? 'انتهى اشتراك هذا الموقع. المحتوى محفوظ ولم يُحذف، وسيعود الموقع فور تجديد الاشتراك.'
      : 'L’abonnement de ce site a expiré. Le contenu est conservé, rien n’est supprimé : le site reviendra dès le renouvellement.')
    : (ar
      ? 'هذا الموقع غير متاح حالياً. شكراً على تفهمكم، عودوا لاحقاً.'
      : 'Ce site est temporairement indisponible. Merci de votre compréhension, revenez plus tard.');
  return `<!DOCTYPE html>
<html lang="${ar ? 'ar' : 'fr'}" dir="${ar ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — SiteDar</title></head>
<body style="font-family:system-ui;text-align:center;padding:70px 20px;color:#111827">
<div style="font-size:3rem">⏸️</div><h1>${esc(title)}</h1><p>${esc(text)}</p>
</body></html>`;
}

/* Trust pages (Phase 2B): terms / privacy / contact / pricing, AR + FR.
   Honest early-access wording: pricing is a hypothesis, payment is manual,
   staging data is ephemeral until Neon is connected, email not connected.
   No invented testimonials, clients, bank details or numbers. */
const TRUST_PAGES = {
  pricing: {
    fr: { title: 'Tarifs — SiteDar (accès anticipé)', body: `
      <p><strong>Accès anticipé :</strong> ces tarifs sont une hypothèse en cours de validation, pas une offre définitive. Le paiement est <strong>manuel</strong> (pas de paiement en ligne par carte) et l’activation est faite par un administrateur après confirmation.</p>
      <h2>Free — 0 DH</h2><ul><li>1 site une page, adresse /s/votre-nom</li><li>4 modèles, arabe / français, bouton WhatsApp</li><li>Jusqu’à 3 photos de galerie</li><li>Badge « Créé avec SiteDar » sur le site public</li></ul>
      <h2>Pro — 49 DH/mois ou 490 DH/an (hypothèse)</h2><ul><li>Jusqu’à 5 sites</li><li>Logo + jusqu’à 12 photos de galerie par site</li><li>Sans badge SiteDar</li><li>Domaine personnalisé : prévu plus tard (Phase 2C), pas encore actif</li></ul>
      <h2>Fait pour vous — 499 DH une fois (hypothèse)</h2><p>Nous créons votre site pour vous, puis l’abonnement Pro prend le relais. Service en accès anticipé, sur demande.</p>
      <h2>Comment payer ?</h2><p>Créez une commande depuis votre tableau de bord, puis contactez-nous : les instructions de paiement manuel vous seront données après la commande. Envoyez ensuite votre référence de paiement ; un administrateur confirme et active le Pro. Aucun détail bancaire n’est affiché ici.</p>
      <p>Après expiration du Pro : 7 jours de grâce (site en ligne), puis le site public se met en pause poliment — rien n’est supprimé, le renouvellement le réactive.</p>` },
    ar: { title: 'الأثمنة — SiteDar (وصول مبكر)', body: `
      <p><strong>وصول مبكر:</strong> هذه الأثمنة فرضية قيد التحقق، وليست عرضاً نهائياً. الدفع <strong>يدوي</strong> (لا دفع بالبطاقة عبر الإنترنت) والتفعيل يقوم به مسؤول بعد التأكيد.</p>
      <h2>Free — 0 درهم</h2><ul><li>موقع واحد من صفحة، عنوان /s/اسمك</li><li>4 قوالب، عربية / فرنسية، زر WhatsApp</li><li>حتى 3 صور في المعرض</li><li>شارة «صُنع بواسطة SiteDar» على الموقع العمومي</li></ul>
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

function sendJson(res, status, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), ...(extraHeaders || {}) });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 5e6) reject(new Error('body too large')); });
    req.on('end', () => {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}
function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || (req.socket && req.socket.remoteAddress) || 'unknown';
}

/** In-memory per-IP rate limiter. Generous defaults; 429 + Retry-After. */
class RateLimiter {
  constructor(limits) {
    this.limits = {
      login: { max: 20, windowMs: 15 * 60 * 1000 },
      signup: { max: 10, windowMs: 15 * 60 * 1000 },
      reset: { max: 5, windowMs: 15 * 60 * 1000 },
      publish: { max: 60, windowMs: 15 * 60 * 1000 },
      ...(limits || {}),
    };
    this.hits = new Map();
  }
  /** Returns 0 if allowed, else seconds to wait. */
  check(action, ip) {
    const limit = this.limits[action];
    if (!limit) return 0;
    const now = Date.now();
    const key = action + ':' + ip;
    const arr = (this.hits.get(key) || []).filter((t) => now - t < limit.windowMs);
    if (arr.length >= limit.max) {
      this.hits.set(key, arr);
      return Math.max(1, Math.ceil((limit.windowMs - (now - arr[0])) / 1000));
    }
    arr.push(now);
    this.hits.set(key, arr);
    return 0;
  }
}

async function seedLocalDemo(store) {
  // Local JSON mode only. Never called in production / DATABASE_URL mode.
  let demo = await store.getByUniq('users', DEMO_EMAIL);
  if (!demo) {
    demo = makeUser('Demo Owner (test only)', DEMO_EMAIL, DEMO_PASSWORD, 'free', 'user');
    await store.insert('users', demo);
  }
  if (!(await store.getByUniq('sites', 'demo-cafe'))) {
    const t = templateById('cafe');
    await store.insert('sites', normalizeSite({
      id: crypto.randomUUID(), ownerId: demo.id, templateId: 'cafe', slug: 'demo-cafe',
      businessName: 'Café Démo (test)', tagline: t.tagline, heroTitle: t.heroTitle, heroText: t.heroText,
      phone: DEMO_PHONE, whatsapp: DEMO_PHONE, city: 'Agadir', address: 'Adresse démo, Agadir',
      openingHours: 'Tous les jours 07:00 – 23:00', primaryColor: t.defaultColor, language: 'fr',
      services: t.services, published: true, plan: 'free', suspendedAt: null,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }));
  }
  if (!(await store.getByUniq('users', ADMIN_EMAIL_LOCAL))) {
    await store.insert('users', makeUser('Admin (local only)', ADMIN_EMAIL_LOCAL, ADMIN_PASSWORD_LOCAL, 'free', 'admin'));
  }
}

function createHandler(options) {
  const opts = options || {};
  const databaseUrl = opts.databaseUrl !== undefined ? opts.databaseUrl : (process.env.DATABASE_URL || '');
  const production = opts.production !== undefined
    ? !!opts.production
    : (!!databaseUrl || process.env.NODE_ENV === 'production');
  const adminEmail = String(opts.adminEmail !== undefined ? opts.adminEmail : (process.env.ADMIN_EMAIL || '')).trim().toLowerCase();
  const store = databaseUrl
    ? new NeonStore(databaseUrl, opts)
    : new JsonStore(opts.dbPath || DEFAULT_DB);
  const limiter = new RateLimiter(opts.rateLimits);

  const ready = (async () => {
    await store.init();
    if (!production) await seedLocalDemo(store);
  })();
  // Avoid unhandled rejection before first request; handler re-awaits.
  ready.catch(() => {});

  async function currentUser(req) {
    const token = parseCookies(req).session;
    if (!token) return null;
    const session = await store.getByUniq('sessions', tokenHash(token));
    if (!session || session.expiresAt <= Date.now()) return null;
    return store.getById('users', session.userId);
  }
  async function startSession(user) {
    const token = crypto.randomBytes(32).toString('hex');
    await store.insert('sessions', {
      id: crypto.randomUUID(), tokenHash: tokenHash(token), userId: user.id,
      createdAt: Date.now(), expiresAt: Date.now() + 7 * 24 * 3600 * 1000,
    });
    return { 'Set-Cookie': `session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}${process.env.VERCEL || production ? '; Secure' : ''}` };
  }
  async function createToken(user, purpose, ttlMs) {
    const raw = crypto.randomBytes(32).toString('hex');
    const rec = {
      id: crypto.randomUUID(), userId: user.id, purpose,
      tokenHash: tokenHash(raw), createdAt: Date.now(),
      expiresAt: Date.now() + ttlMs, usedAt: null,
    };
    await store.insert('resetTokens', rec);
    return { raw, rec };
  }
  /**
   * Confirm a billing order exactly once (idempotent): appends one ledger
   * payment and extends Pro from the current expiry if still active,
   * else from now. Re-confirming returns the existing payment unchanged.
   */
  async function confirmBillingOrder(order, adminUser, method) {
    if (order.status === 'confirmed') {
      const existing = (await store.list('payments')).find((pay) => pay.orderId === order.id) || null;
      return { order, payment: existing, alreadyConfirmed: true };
    }
    const target = await store.getById('users', order.userId);
    if (!target) throw new Error('Order user not found.');
    const now = new Date();
    const currentExpiry = target.plan === 'pro' && target.planExpiresAt ? new Date(target.planExpiresAt) : null;
    const periodStart = currentExpiry && currentExpiry > now ? currentExpiry : now;
    const periodEnd = addMonths(periodStart, BILLING_PERIODS[order.period].months);
    const payment = {
      id: crypto.randomUUID(), orderId: order.id, userId: target.id,
      amountCentimes: order.amountCentimes, currency: 'MAD',
      method: method || order.method || 'manual',
      reference: order.reference || null,
      periodStart: periodStart.toISOString(), periodEnd: periodEnd.toISOString(),
      recordedBy: adminUser.id, createdAt: now.toISOString(),
    };
    await store.insert('payments', payment);
    target.plan = 'pro';
    target.planExpiresAt = periodEnd.toISOString();
    await store.update('users', target);
    order.status = 'confirmed';
    order.confirmedAt = now.toISOString();
    order.confirmedBy = adminUser.id;
    order.paymentId = payment.id;
    order.updatedAt = now.toISOString();
    await store.update('billingOrders', order);
    return { order, payment, alreadyConfirmed: false };
  }
  function rateLimited(res, action, req) {
    const wait = limiter.check(action, clientIp(req));
    if (!wait) return false;
    sendJson(res, 429, { error: `Trop de tentatives. Réessayez dans ${wait} secondes. / Too many attempts, retry in ${wait}s.` },
      { 'Retry-After': String(wait) });
    return true;
  }

  const handler = async (req, res) => {
    try {
      await ready;
      const url = new URL(req.url, 'http://localhost');
      let p = url.pathname;
      const rewritten = url.searchParams.get('__path');
      if (rewritten) {
        try { p = decodeURIComponent(rewritten); } catch { p = rewritten; }
        if (!p.startsWith('/')) p = '/' + p;
      }

      if (p === '/health') {
        return sendJson(res, 200, {
          ok: true, service: 'website-builder-saas', phase: 2, stage: '2B',
          db: store.mode, emailConnected: false, payment: 'manual',
        });
      }

      // Trust pages: /pricing /terms /privacy /contact (?lang=ar|fr)
      const trustMatch = p.match(/^\/(pricing|terms|privacy|contact)\/?$/);
      if (req.method === 'GET' && trustMatch) {
        const html = renderTrustPage(trustMatch[1], url.searchParams.get('lang') === 'ar' ? 'ar' : 'fr');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(html) });
        return res.end(html);
      }

      // Public published site (simulated subdomain until Phase 2C)
      const publicMatch = p.match(/^\/s\/([a-z0-9-]+)\/?$/);
      if (req.method === 'GET' && publicMatch) {
        const site = await store.getByUniq('sites', publicMatch[1]);
        if (!site || !site.published) {
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          return res.end('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>404</title></head><body style="font-family:system-ui;text-align:center;padding:60px 20px"><h1>404</h1><p>Ce site n’existe pas ou n’est pas encore publié.</p></body></html>');
        }
        const owner = await store.getById('users', site.ownerId);
        const html = site.suspendedAt
          ? renderPausedSite(site)
          : (planStatus(owner) === 'expired' ? renderPausedSite(site, 'plan-expired') : renderPublicSite(site, owner));
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(html) });
        return res.end(html);
      }

      if (p.startsWith('/api/')) {
        const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readBody(req) : {};

        if (p === '/api/templates' && req.method === 'GET') {
          return sendJson(res, 200, { templates: TEMPLATES.map(({ id, name, icon, gradient, defaultColor, tagline, featured }) => ({ id, name, icon, gradient, defaultColor, tagline, featured: !!featured })) });
        }

        if (p === '/api/plans' && req.method === 'GET') {
          return sendJson(res, 200, {
            earlyAccess: true, pricingHypothesis: true, payment: 'manual',
            plans: PLANS,
            periods: Object.values(BILLING_PERIODS),
            doneForYouCentimes: DONE_FOR_YOU_CENTIMES,
            graceDays: 7,
            note: 'Manual payment, activation by admin after confirmation. Payment instructions are given after ordering — no bank details are published here.',
          });
        }

        if (p === '/api/auth/signup' && req.method === 'POST') {
          if (rateLimited(res, 'signup', req)) return;
          const name = String(body.name || '').trim().slice(0, 80);
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');
          if (!name) return sendJson(res, 400, { error: 'Name is required.' });
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { error: 'Valid email is required.' });
          if (password.length < 6) return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
          if (await store.getByUniq('users', email)) return sendJson(res, 409, { error: 'An account with this email already exists.' });
          const role = adminEmail && email === adminEmail ? 'admin' : 'user';
          const user = makeUser(name, email, password, 'free', role);
          try { await store.insert('users', user); }
          catch (err) {
            if (err.code === 'UNIQUE_CONFLICT') return sendJson(res, 409, { error: 'An account with this email already exists.' });
            throw err;
          }
          // Email verification plumbing: token issued, login NOT blocked,
          // email provider NOT connected (honest label).
          const verify = await createToken(user, 'email-verify', VERIFY_TTL_MS);
          const out = {
            user: publicUser(user),
            emailVerification: { connected: false, verified: false },
          };
          if (!production) out.devVerifyUrl = '/#/verify?token=' + verify.raw;
          return sendJson(res, 201, out, await startSession(user));
        }

        if (p === '/api/auth/login' && req.method === 'POST') {
          if (rateLimited(res, 'login', req)) return;
          const email = String(body.email || '').trim().toLowerCase();
          const user = await store.getByUniq('users', email);
          if (!user || !verifyPassword(user, String(body.password || ''))) {
            return sendJson(res, 401, { error: 'Wrong email or password.' });
          }
          if (user.suspendedAt) {
            return sendJson(res, 403, { error: 'Ce compte est suspendu. Contactez le support. / Account suspended, contact support.' });
          }
          if (adminEmail && email === adminEmail && user.role !== 'admin') {
            user.role = 'admin';
            await store.update('users', user);
          }
          return sendJson(res, 200, { user: publicUser(user) }, await startSession(user));
        }

        if (p === '/api/auth/logout' && req.method === 'POST') {
          const token = parseCookies(req).session;
          if (token) {
            const session = await store.getByUniq('sessions', tokenHash(token));
            if (session) await store.remove('sessions', session.id);
          }
          return sendJson(res, 200, { ok: true },
            { 'Set-Cookie': `session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${process.env.VERCEL || production ? '; Secure' : ''}` });
        }

        if (p === '/api/auth/request-reset' && req.method === 'POST') {
          if (rateLimited(res, 'reset', req)) return;
          const email = String(body.email || '').trim().toLowerCase();
          const user = email ? await store.getByUniq('users', email) : null;
          if (production) {
            // Generic answer, never leaks whether the email exists.
            // Email is not connected: admin generates the reset link.
            if (user && !user.suspendedAt) await createToken(user, 'password-reset', RESET_TTL_MS);
            return sendJson(res, 200, {
              ok: true, emailConnected: false,
              message: 'Si un compte existe avec cet email, contactez le support : un administrateur vous enverra un lien de réinitialisation (email automatique non connecté).',
            });
          }
          // Local dev mode only: return the link directly for testing.
          if (!user) return sendJson(res, 200, { ok: true, emailConnected: false, message: 'Aucun compte local avec cet email (mode test).' });
          const { raw, rec } = await createToken(user, 'password-reset', RESET_TTL_MS);
          return sendJson(res, 200, {
            ok: true, emailConnected: false,
            resetUrl: '/#/reset?token=' + raw, expiresAt: new Date(rec.expiresAt).toISOString(),
            message: 'Mode test local : lien de réinitialisation ci-dessous (email non connecté).',
          });
        }

        if (p === '/api/auth/reset-password' && req.method === 'POST') {
          if (rateLimited(res, 'reset', req)) return;
          const raw = String(body.token || '');
          const password = String(body.password || '');
          if (password.length < 6) return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
          const rec = raw ? await store.getByUniq('resetTokens', tokenHash(raw)) : null;
          if (!rec || rec.purpose !== 'password-reset' || rec.usedAt || rec.expiresAt <= Date.now()) {
            return sendJson(res, 400, { error: 'Lien invalide, expiré ou déjà utilisé. Demandez un nouveau lien.' });
          }
          const user = await store.getById('users', rec.userId);
          if (!user) return sendJson(res, 400, { error: 'Lien invalide.' });
          user.salt = crypto.randomBytes(16).toString('hex');
          user.passwordHash = hashPassword(password, user.salt);
          await store.update('users', user);
          rec.usedAt = Date.now();
          await store.update('resetTokens', rec);
          await store.removeWhere('sessions', (s) => s.userId === user.id);
          return sendJson(res, 200, { ok: true, message: 'Mot de passe mis à jour. Connectez-vous avec le nouveau mot de passe.' });
        }

        if (p === '/api/auth/verify-email' && req.method === 'POST') {
          const raw = String(body.token || '');
          const rec = raw ? await store.getByUniq('resetTokens', tokenHash(raw)) : null;
          if (!rec || rec.purpose !== 'email-verify' || rec.usedAt || rec.expiresAt <= Date.now()) {
            return sendJson(res, 400, { error: 'Lien de vérification invalide ou expiré.' });
          }
          const user = await store.getById('users', rec.userId);
          if (!user) return sendJson(res, 400, { error: 'Lien invalide.' });
          user.emailVerifiedAt = new Date().toISOString();
          await store.update('users', user);
          rec.usedAt = Date.now();
          await store.update('resetTokens', rec);
          return sendJson(res, 200, { ok: true, user: publicUser(user) });
        }

        const user = await currentUser(req);
        if (!user) return sendJson(res, 401, { error: 'Login required.' });
        if (user.suspendedAt) {
          return sendJson(res, 403, { error: 'Ce compte est suspendu. Contactez le support. / Account suspended, contact support.' });
        }
        if (p === '/api/me' && req.method === 'GET') return sendJson(res, 200, { user: publicUser(user) });

        /* ---------------- Billing (manual payment) ---------------- */
        if (p === '/api/billing' && req.method === 'GET') {
          const orders = (await store.list('billingOrders'))
            .filter((o) => o.userId === user.id)
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
          const payments = (await store.list('payments'))
            .filter((pay) => pay.userId === user.id)
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
          return sendJson(res, 200, {
            user: publicUser(user), orders, payments,
            plans: PLANS, periods: Object.values(BILLING_PERIODS),
            doneForYouCentimes: DONE_FOR_YOU_CENTIMES, payment: 'manual', earlyAccess: true,
          });
        }
        if (p === '/api/billing/orders' && req.method === 'POST') {
          const period = BILLING_PERIODS[String(body.period || '')];
          if (!period) return sendJson(res, 400, { error: 'Period must be "monthly" or "yearly".' });
          const order = {
            id: crypto.randomUUID(), userId: user.id, plan: 'pro', period: period.id,
            amountCentimes: period.amountCentimes, currency: 'MAD',
            status: 'pending', reference: null, method: null,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
            confirmedAt: null, confirmedBy: null, paymentId: null, rejectedAt: null,
          };
          await store.insert('billingOrders', order);
          return sendJson(res, 201, {
            order,
            instructions: 'Paiement manuel : contactez-nous pour les instructions, puis envoyez votre référence de paiement ici. Activation par un administrateur après confirmation. / Manual payment: contact us for instructions, then submit your payment reference; an admin activates Pro after confirmation.',
          });
        }
        const orderRefMatch = p.match(/^\/api\/billing\/orders\/([0-9a-f-]{36})\/reference$/i);
        if (orderRefMatch && req.method === 'POST') {
          const found = await store.getById('billingOrders', orderRefMatch[1]);
          const order = found && found.userId === user.id ? found : null;
          if (!order) return sendJson(res, 404, { error: 'Order not found.' });
          if (order.status !== 'pending') return sendJson(res, 409, { error: 'This order is no longer pending.' });
          const reference = String(body.reference || '').trim().slice(0, 120);
          if (!reference) return sendJson(res, 400, { error: 'Payment reference is required.' });
          const method = ['transfer', 'cash', 'agency', 'manual'].includes(body.method) ? body.method : 'manual';
          order.reference = reference;
          order.method = method;
          order.status = 'awaiting-confirmation';
          order.updatedAt = new Date().toISOString();
          await store.update('billingOrders', order);
          return sendJson(res, 200, { order });
        }

        /* ---------------- Admin ---------------- */
        if (p.startsWith('/api/admin/')) {
          if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin only.' });

          if (p === '/api/admin/users' && req.method === 'GET') {
            const users = await store.list('users');
            const sites = await store.list('sites');
            return sendJson(res, 200, {
              users: users.map((u) => ({ ...publicUser(u), sitesCount: sites.filter((s) => s.ownerId === u.id).length })),
            });
          }
          if (p === '/api/admin/sites' && req.method === 'GET') {
            const sites = await store.list('sites');
            const users = await store.list('users');
            const emailOf = (id) => (users.find((u) => u.id === id) || {}).email || null;
            return sendJson(res, 200, { sites: sites.map((s) => ({ ...s, ownerEmail: emailOf(s.ownerId) })) });
          }
          const adminUserMatch = p.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/(suspend|reset-link)$/i);
          if (adminUserMatch && req.method === 'POST') {
            const target = await store.getById('users', adminUserMatch[1]);
            if (!target) return sendJson(res, 404, { error: 'User not found.' });
            if (adminUserMatch[2] === 'suspend') {
              if (target.id === user.id) return sendJson(res, 400, { error: 'Vous ne pouvez pas suspendre votre propre compte admin.' });
              target.suspendedAt = body.suspended ? new Date().toISOString() : null;
              await store.update('users', target);
              if (target.suspendedAt) await store.removeWhere('sessions', (s) => s.userId === target.id);
              return sendJson(res, 200, { user: publicUser(target) });
            }
            const { raw, rec } = await createToken(target, 'password-reset', RESET_TTL_MS);
            return sendJson(res, 200, {
              ok: true, emailConnected: false,
              resetUrl: '/#/reset?token=' + raw,
              expiresAt: new Date(rec.expiresAt).toISOString(),
              message: 'Envoyez ce lien au client (valable 1 heure, usage unique). Email automatique non connecté.',
            });
          }
          const adminSiteMatch = p.match(/^\/api\/admin\/sites\/([0-9a-f-]{36})\/suspend$/i);
          if (adminSiteMatch && req.method === 'POST') {
            const site = await store.getById('sites', adminSiteMatch[1]);
            if (!site) return sendJson(res, 404, { error: 'Site not found.' });
            site.suspendedAt = body.suspended ? new Date().toISOString() : null;
            site.updatedAt = new Date().toISOString();
            await store.update('sites', site);
            return sendJson(res, 200, { site });
          }
          if (p === '/api/admin/billing' && req.method === 'GET') {
            const users = await store.list('users');
            const emailOf = (id) => (users.find((u) => u.id === id) || {}).email || null;
            const orders = (await store.list('billingOrders'))
              .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
              .map((o) => ({ ...o, userEmail: emailOf(o.userId) }));
            const payments = (await store.list('payments'))
              .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
              .map((pay) => ({ ...pay, userEmail: emailOf(pay.userId) }));
            const totalCentimes = payments.reduce((sum, pay) => sum + (pay.amountCentimes || 0), 0);
            return sendJson(res, 200, { orders, payments, totalCentimes });
          }
          const adminOrderMatch = p.match(/^\/api\/admin\/billing\/orders\/([0-9a-f-]{36})\/(confirm|reject)$/i);
          if (adminOrderMatch && req.method === 'POST') {
            const order = await store.getById('billingOrders', adminOrderMatch[1]);
            if (!order) return sendJson(res, 404, { error: 'Order not found.' });
            if (adminOrderMatch[2] === 'reject') {
              if (order.status === 'confirmed') return sendJson(res, 409, { error: 'Confirmed order cannot be rejected.' });
              order.status = 'rejected';
              order.rejectedAt = new Date().toISOString();
              order.updatedAt = order.rejectedAt;
              await store.update('billingOrders', order);
              return sendJson(res, 200, { order });
            }
            if (order.status === 'rejected') return sendJson(res, 409, { error: 'Rejected order cannot be confirmed.' });
            const result = await confirmBillingOrder(order, user, body.method);
            const target = await store.getById('users', order.userId);
            return sendJson(res, 200, { ...result, user: target ? publicUser(target) : null });
          }
          const adminGrantMatch = p.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/grant$/i);
          if (adminGrantMatch && req.method === 'POST') {
            const target = await store.getById('users', adminGrantMatch[1]);
            if (!target) return sendJson(res, 404, { error: 'User not found.' });
            const period = BILLING_PERIODS[String(body.period || 'monthly')];
            if (!period) return sendJson(res, 400, { error: 'Period must be "monthly" or "yearly".' });
            // Manual grant = a zero-amount order confirmed through the same
            // idempotent ledger path, clearly labelled as a grant.
            const order = {
              id: crypto.randomUUID(), userId: target.id, plan: 'pro', period: period.id,
              amountCentimes: 0, currency: 'MAD', status: 'awaiting-confirmation',
              reference: 'admin-grant', method: 'manual-grant',
              createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
              confirmedAt: null, confirmedBy: null, paymentId: null, rejectedAt: null,
            };
            await store.insert('billingOrders', order);
            const result = await confirmBillingOrder(order, user, 'manual-grant');
            const updated = await store.getById('users', target.id);
            return sendJson(res, 200, { ...result, user: publicUser(updated) });
          }
          const adminPhotoMatch = p.match(/^\/api\/admin\/sites\/([0-9a-f-]{36})\/photos\/([0-9a-f-]{36})$/i);
          if (adminPhotoMatch && req.method === 'DELETE') {
            const site = await store.getById('sites', adminPhotoMatch[1]);
            if (!site) return sendJson(res, 404, { error: 'Site not found.' });
            normalizeSite(site);
            let removed = false;
            if (site.logo && site.logo.id === adminPhotoMatch[2]) { site.logo = null; removed = true; }
            const before = site.gallery.length;
            site.gallery = site.gallery.filter((ph) => ph.id !== adminPhotoMatch[2]);
            if (site.gallery.length !== before) removed = true;
            if (!removed) return sendJson(res, 404, { error: 'Photo not found.' });
            site.updatedAt = new Date().toISOString();
            await store.update('sites', site);
            return sendJson(res, 200, { ok: true, site });
          }
          if (p === '/api/admin/export' && (req.method === 'GET' || req.method === 'POST')) {
            const data = await store.exportAll();
            return sendJson(res, 200, {
              exportedAt: new Date().toISOString(), app: 'sitedar', version: 3,
              warning: 'Contient les empreintes de mots de passe : gardez ce fichier secret.',
              users: data.users, sites: data.sites,
              billingOrders: data.billingOrders, payments: data.payments,
            });
          }
          if (p === '/api/admin/import' && req.method === 'POST') {
            if (body.confirm !== 'RESTORE') {
              return sendJson(res, 400, { error: 'Confirmation requise : envoyez confirm="RESTORE". Cette action remplace utilisateurs et sites.' });
            }
            const data = body.data || {};
            if (!Array.isArray(data.users) || !Array.isArray(data.sites)) {
              return sendJson(res, 400, { error: 'Format invalide : data.users et data.sites (listes) requis.' });
            }
            await store.importAll({
              users: data.users, sites: data.sites,
              billingOrders: data.billingOrders, payments: data.payments,
            });
            return sendJson(res, 200, { ok: true, users: data.users.length, sites: data.sites.length });
          }
          return sendJson(res, 404, { error: 'Not found.' });
        }

        /* ---------------- Sites (tenant-scoped) ---------------- */
        if (p === '/api/sites' && req.method === 'GET') {
          const sites = (await store.list('sites')).filter((s) => s.ownerId === user.id);
          return sendJson(res, 200, { sites });
        }
        if (p === '/api/sites' && req.method === 'POST') {
          const template = templateById(String(body.templateId || ''));
          if (!template) return sendJson(res, 400, { error: 'Choose a valid template.' });
          const slug = String(body.slug || '').trim().toLowerCase();
          const slugError = validateSlug(slug);
          if (slugError) return sendJson(res, 400, { error: slugError });
          if (await store.getByUniq('sites', slug)) return sendJson(res, 409, { error: 'This slug is already taken. Choose another.' });
          const plan = effectivePlan(user);
          const ownSites = (await store.list('sites')).filter((s) => s.ownerId === user.id);
          if (ownSites.length >= plan.maxSites) {
            return sendJson(res, 403, {
              error: plan.id === 'free'
                ? 'Plan Free : 1 site maximum. Passez à Pro (49 DH/mois, paiement manuel) pour jusqu’à 5 sites. / Free plan: 1 site max, upgrade to Pro for up to 5.'
                : 'Plan Pro : 5 sites maximum. Supprimez un site ou contactez le support. / Pro plan: 5 sites max.',
              code: 'PLAN_LIMIT', plan: plan.id, maxSites: plan.maxSites,
            });
          }
          const { out, errors } = sanitizeSiteInput({
            businessName: body.businessName, tagline: template.tagline, heroTitle: template.heroTitle,
            heroText: template.heroText, primaryColor: template.defaultColor, language: body.language || 'fr',
            services: template.services, phone: '', whatsapp: '', city: '', address: '', openingHours: '',
          }, null);
          if (errors.length) return sendJson(res, 400, { error: errors.join(' ') });
          const site = normalizeSite({
            id: crypto.randomUUID(), ownerId: user.id, templateId: template.id, slug,
            ...out, published: false, plan: user.plan || 'free', suspendedAt: null,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
          try { await store.insert('sites', site); }
          catch (err) {
            if (err.code === 'UNIQUE_CONFLICT') return sendJson(res, 409, { error: 'This slug is already taken. Choose another.' });
            throw err;
          }
          return sendJson(res, 201, { site });
        }

        /* Photos: logo (Pro) + gallery (Free 3 / Pro 12), owner-only. */
        const photoMatch = p.match(/^\/api\/sites\/([0-9a-f-]{36})\/photos(?:\/([0-9a-f-]{36}))?$/i);
        if (photoMatch && (req.method === 'POST' || req.method === 'DELETE')) {
          const found = await store.getById('sites', photoMatch[1]);
          const site = found && found.ownerId === user.id ? found : null;
          if (!site) return sendJson(res, 404, { error: 'Site not found.' });
          normalizeSite(site);
          if (req.method === 'DELETE') {
            if (!photoMatch[2]) return sendJson(res, 400, { error: 'Photo id is required.' });
            let removed = false;
            if (site.logo && site.logo.id === photoMatch[2]) { site.logo = null; removed = true; }
            const before = site.gallery.length;
            site.gallery = site.gallery.filter((ph) => ph.id !== photoMatch[2]);
            if (site.gallery.length !== before) removed = true;
            if (!removed) return sendJson(res, 404, { error: 'Photo not found.' });
            site.updatedAt = new Date().toISOString();
            await store.update('sites', site);
            return sendJson(res, 200, { ok: true, site });
          }
          const kind = body.kind === 'logo' ? 'logo' : (body.kind === 'gallery' ? 'gallery' : null);
          if (!kind) return sendJson(res, 400, { error: 'kind must be "logo" or "gallery".' });
          const check = validatePhotoDataUrl(body.dataUrl);
          if (check.error) return sendJson(res, 400, { error: check.error });
          const plan = effectivePlan(user);
          if (kind === 'logo' && !plan.logo) {
            return sendJson(res, 403, {
              error: 'Le logo est réservé au plan Pro (49 DH/mois, paiement manuel). / Logo is a Pro feature.',
              code: 'PLAN_LIMIT', plan: plan.id,
            });
          }
          if (kind === 'gallery' && site.gallery.length >= plan.maxGalleryPhotos) {
            return sendJson(res, 403, {
              error: `Limite photos atteinte pour le plan ${plan.id === 'pro' ? 'Pro (12)' : 'Free (3)'}. Supprimez une photo ou passez à Pro. / Gallery photo limit reached for your plan.`,
              code: 'PLAN_LIMIT', plan: plan.id, maxGalleryPhotos: plan.maxGalleryPhotos,
            });
          }
          const photo = {
            id: crypto.randomUUID(), kind, dataUrl: String(body.dataUrl),
            alt: cleanAlt(body.alt, site.businessName),
            mime: check.mime, sizeBytes: check.sizeBytes,
            createdAt: new Date().toISOString(),
          };
          if (kind === 'logo') site.logo = photo;
          else site.gallery.push(photo);
          site.updatedAt = new Date().toISOString();
          await store.update('sites', site);
          return sendJson(res, 201, { photo: { ...photo, dataUrl: undefined }, site });
        }

        const siteMatch = p.match(/^\/api\/sites\/([0-9a-f-]{36})(\/publish)?$/i);
        if (siteMatch) {
          const found = await store.getById('sites', siteMatch[1]);
          const site = found && found.ownerId === user.id ? found : null;
          // 404 for both missing and other-tenant sites: never leak another tenant's data.
          if (!site) return sendJson(res, 404, { error: 'Site not found.' });
          if (siteMatch[2] && req.method === 'POST') {
            if (rateLimited(res, 'publish', req)) return;
            site.published = body.published !== undefined ? !!body.published : !site.published;
            site.updatedAt = new Date().toISOString();
            await store.update('sites', site);
            return sendJson(res, 200, { site });
          }
          if (req.method === 'GET') return sendJson(res, 200, { site });
          if (req.method === 'PUT') {
            const { out, errors } = sanitizeSiteInput(body, site);
            if (errors.length) return sendJson(res, 400, { error: errors.join(' ') });
            Object.assign(site, out, { updatedAt: new Date().toISOString() });
            // Suspension is admin-controlled; owner edits cannot clear it.
            site.suspendedAt = found.suspendedAt || null;
            await store.update('sites', site);
            return sendJson(res, 200, { site });
          }
          if (req.method === 'DELETE') {
            await store.remove('sites', site.id);
            return sendJson(res, 200, { ok: true });
          }
        }
        return sendJson(res, 404, { error: 'Not found.' });
      }

      // Static frontend
      const fileMap = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/styles.css': 'styles.css' };
      const file = fileMap[p];
      if (req.method === 'GET' && file) {
        const candidates = [PUBLIC_DIR, path.join(process.cwd(), 'public'), path.join(ROOT, '..', 'public')];
        const dir = candidates.find((d) => fs.existsSync(path.join(d, file)));
        if (!dir) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not found'); }
        const full = path.join(dir, file);
        const type = file.endsWith('.js') ? 'text/javascript; charset=utf-8' : file.endsWith('.css') ? 'text/css; charset=utf-8' : 'text/html; charset=utf-8';
        const content = fs.readFileSync(full);
        res.writeHead(200, { 'Content-Type': type, 'Content-Length': content.length });
        return res.end(content);
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not found');
    } catch (err) {
      if (err && err.code === 'UNIQUE_CONFLICT') return sendJson(res, 409, { error: 'Conflict: already exists.' });
      console.error('Request error:', err && err.message);
      return sendJson(res, 400, { error: (err && err.message) || 'Bad request' });
    }
  };
  handler.store = store;
  handler.ready = ready;
  handler.production = production;
  return handler;
}

function createServer(options) {
  const handler = createHandler(options);
  const server = http.createServer(handler);
  server.store = handler.store;
  server.ready = handler.ready;
  return server;
}

// Serverless entry (Vercel api/index.js): one warm handler/store per instance.
let cachedHandler = null;
function handler(req, res) {
  if (!cachedHandler) cachedHandler = createHandler();
  return cachedHandler(req, res);
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  const server = createServer();
  server.ready.then(() => {
    server.listen(port, () => {
      console.log(`SiteDar (working name) Phase 2B running at http://localhost:${port}`);
      console.log(`DB mode: ${server.store.mode}${server.store.mode === 'neon' ? ' (DATABASE_URL set)' : ' (local JSON)'}`);
      if (!process.env.DATABASE_URL && process.env.NODE_ENV !== 'production') {
        console.log(`Local demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD} (local test only)`);
        console.log(`Local admin login: ${ADMIN_EMAIL_LOCAL} / ${ADMIN_PASSWORD_LOCAL} (local test only)`);
      }
      console.log(`Demo published site: http://localhost:${port}/s/demo-cafe`);
    });
  }).catch((err) => { console.error('Startup failed:', err.message); process.exit(1); });
}

module.exports = handler;
module.exports.createServer = createServer;
module.exports.createHandler = createHandler;
module.exports.handler = handler;
module.exports.default = handler;
module.exports.TEMPLATES = TEMPLATES;
module.exports.validateSlug = validateSlug;
module.exports.esc = esc;
module.exports.JsonStore = JsonStore;
module.exports.NeonStore = NeonStore;
module.exports.RateLimiter = RateLimiter;
module.exports.UniqueConflict = UniqueConflict;
module.exports.DEMO_EMAIL = DEMO_EMAIL;
module.exports.DEMO_PASSWORD = DEMO_PASSWORD;
module.exports.ADMIN_EMAIL_LOCAL = ADMIN_EMAIL_LOCAL;
module.exports.ADMIN_PASSWORD_LOCAL = ADMIN_PASSWORD_LOCAL;
module.exports.PLANS = PLANS;
module.exports.BILLING_PERIODS = BILLING_PERIODS;
module.exports.planStatus = planStatus;
module.exports.effectivePlan = effectivePlan;
module.exports.validatePhotoDataUrl = validatePhotoDataUrl;
module.exports.addMonths = addMonths;
module.exports.MAX_PHOTO_BYTES = MAX_PHOTO_BYTES;
