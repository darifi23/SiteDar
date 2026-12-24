'use strict';
/** Zero-dependency tests. Starts server on ephemeral port with temp DB. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createServer } = require('../server');

let passed = 0, failed = 0;
const byArea = {};
function check(area, name, cond, extra) {
  byArea[area] = byArea[area] || { passed: 0, failed: 0 };
  if (cond) { passed++; byArea[area].passed++; console.log(`  ✓ [${area}] ${name}`); }
  else { failed++; byArea[area].failed++; console.log(`  ✗ [${area}] ${name}${extra ? ' — ' + extra : ''}`); }
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitedar-test-'));
  const server = createServer({ dbPath: path.join(tmpDir, 'db.json') });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  async function req(method, p, { body, cookie } = {}) {
    const res = await fetch(base + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      redirect: 'manual',
    });
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    const setCookie = res.headers.get('set-cookie') || '';
    return { status: res.status, text, json, cookie: setCookie.split(';')[0], setCookie, headers: res.headers };
  }

  try {
    // Landing / static / responsive basics
    let r = await req('GET', '/');
    check('landing', 'landing 200 with hero + templates + pricing + FAQ',
      r.status === 200 && r.text.includes('Votre business') && r.text.includes('id="templates"') && r.text.includes('id="pricing"') && r.text.includes('id="faq"'));
    check('landing', 'viewport meta present', r.text.includes('name="viewport"'));
    check('landing', 'honest Phase 2 labels (custom domain/photos not faked)',
      r.text.includes('Phase 2') && r.text.includes('paiement non connecté') || r.text.includes('Paiement manuel'));
    r = await req('GET', '/styles.css');
    check('landing', 'responsive breakpoints 820px + 520px', r.status === 200 && r.text.includes('max-width:820px') && r.text.includes('max-width:520px'));
    r = await req('GET', '/health');
    check('landing', 'health ok', r.status === 200 && r.json && r.json.ok === true);
    r = await req('GET', '/api/templates');
    check('templates', 'exactly 4 templates listed', r.status === 200 && r.json.templates.length === 4,
      JSON.stringify(r.json && r.json.templates && r.json.templates.map((t) => t.id)));

    // Demo seed
    r = await req('GET', '/s/demo-cafe');
    check('demo', 'seeded demo site published at /s/demo-cafe', r.status === 200 && r.text.includes('Café Démo'));
    check('demo', 'demo uses placeholder number 212600000000 only', r.text.includes('212600000000'));

    // Auth flow
    r = await req('POST', '/api/auth/login', { body: { email: 'demo@sitedar.local', password: 'wrong-pass' } });
    check('auth', 'wrong password rejected 401', r.status === 401);
    r = await req('POST', '/api/auth/login', { body: { email: 'demo@sitedar.local', password: 'demo1234' } });
    check('auth', 'demo login works', r.status === 200 && r.json.user.email === 'demo@sitedar.local');
    check('auth', 'session cookie is httpOnly', /HttpOnly/i.test(r.setCookie));
    const demoCookie = r.cookie;
    r = await req('GET', '/api/me', { cookie: demoCookie });
    check('auth', 'GET /api/me with cookie', r.status === 200 && r.json.user.plan === 'free');
    r = await req('GET', '/api/me');
    check('auth', 'GET /api/me without cookie 401', r.status === 401);
    r = await req('POST', '/api/auth/signup', { body: { name: 'Sara', email: 'sara@test.local', password: 'secret1' } });
    check('auth', 'signup creates account + session', r.status === 201 && !!r.cookie);
    const saraCookie = r.cookie;
    // Phase 2B: Free = 1 site, so grant Sara Pro (admin manual grant) before
    // the 4-template creation regression below. Assertions unchanged.
    const saraId = r.json.user.id;
    r = await req('POST', '/api/auth/login', { body: { email: 'admin@sitedar.local', password: 'admin1234' } });
    const earlyAdminCookie = r.cookie;
    r = await req('POST', '/api/admin/users/' + saraId + '/grant', { cookie: earlyAdminCookie, body: { period: 'yearly' } });
    if (r.status !== 200) throw new Error('Sara Pro grant failed: ' + r.status + ' ' + r.text);
    r = await req('POST', '/api/auth/signup', { body: { name: 'Sara2', email: 'sara@test.local', password: 'secret1' } });
    check('auth', 'duplicate email rejected 409', r.status === 409);
    r = await req('POST', '/api/auth/signup', { body: { name: 'Bad', email: 'not-an-email', password: 'secret1' } });
    check('auth', 'invalid email rejected 400', r.status === 400);
    r = await req('POST', '/api/auth/signup', { body: { name: 'Omar', email: 'omar@test.local', password: 'secret2' } });
    const omarCookie = r.cookie;
    check('auth', 'second user signup (tenant B)', r.status === 201);

    // Template creation for all 4
    const templateIds = ['cafe', 'salon', 'travel', 'portfolio'];
    const created = {};
    for (const tid of templateIds) {
      r = await req('POST', '/api/sites', { cookie: saraCookie, body: { templateId: tid, businessName: 'Biz ' + tid, slug: 'sara-' + tid, language: tid === 'travel' ? 'ar' : 'fr' } });
      created[tid] = r.json && r.json.site;
      check('templates', `create site from template "${tid}"`, r.status === 201 && created[tid] && created[tid].templateId === tid && created[tid].published === false);
    }
    r = await req('POST', '/api/sites', { cookie: saraCookie, body: { templateId: 'nope', businessName: 'X', slug: 'sara-nope' } });
    check('templates', 'invalid template rejected 400', r.status === 400);

    // Slug rules
    r = await req('POST', '/api/sites', { cookie: omarCookie, body: { templateId: 'cafe', businessName: 'Copycat', slug: 'sara-cafe' } });
    check('slug', 'slug conflict across tenants rejected 409', r.status === 409);
    for (const bad of ['ab', 'Bad Slug!', '-starts-hyphen', 'ends-hyphen-', 'under_score', 'admin']) {
      r = await req('POST', '/api/sites', { cookie: saraCookie, body: { templateId: 'cafe', businessName: 'Bad', slug: bad } });
      check('slug', `invalid/reserved slug "${bad}" rejected 400`, r.status === 400, 'got ' + r.status);
    }

    // Tenant isolation
    const saraSiteId = created.cafe.id;
    r = await req('GET', '/api/sites', { cookie: omarCookie });
    check('isolation', 'tenant B list does not contain tenant A sites',
      r.status === 200 && !r.json.sites.some((s) => s.id === saraSiteId));
    r = await req('GET', '/api/sites', { cookie: saraCookie });
    check('isolation', 'tenant A list contains own 4 sites', r.status === 200 && r.json.sites.length === 4);
    r = await req('GET', '/api/sites/' + saraSiteId, { cookie: omarCookie });
    check('isolation', 'cross-tenant GET returns 404 (no leak)', r.status === 404 && !r.text.includes('Biz cafe'));
    r = await req('PUT', '/api/sites/' + saraSiteId, { cookie: omarCookie, body: { businessName: 'Hacked' } });
    check('isolation', 'cross-tenant PUT returns 404', r.status === 404);
    r = await req('POST', '/api/sites/' + saraSiteId + '/publish', { cookie: omarCookie, body: { published: true } });
    check('isolation', 'cross-tenant publish returns 404', r.status === 404);
    r = await req('DELETE', '/api/sites/' + saraSiteId, { cookie: omarCookie });
    check('isolation', 'cross-tenant DELETE returns 404', r.status === 404);
    r = await req('GET', '/api/sites/' + saraSiteId, { cookie: saraCookie });
    check('isolation', 'site untouched after cross-tenant attempts',
      r.status === 200 && r.json.site.businessName === 'Biz cafe' && r.json.site.published === false);
    r = await req('GET', '/api/sites');
    check('isolation', 'unauthenticated site list 401', r.status === 401);

    // Publish visibility + edit reflects publicly
    r = await req('GET', '/s/sara-cafe');
    check('publish', 'unpublished site public URL 404', r.status === 404);
    r = await req('PUT', '/api/sites/' + saraSiteId, { cookie: saraCookie, body: {
      businessName: 'Café Atlas', tagline: 'Café · Terrasse', heroTitle: 'Bienvenue au Café Atlas',
      heroText: 'Le meilleur café de la ville.', phone: '212600000000', whatsapp: '212600000000',
      city: 'Agadir', address: 'Rue démo 1', openingHours: 'Tous les jours 07:00 – 23:00',
      primaryColor: '#123abc', language: 'fr',
      services: [{ name: 'Espresso', description: 'Fort et court', price: '12' }, { name: 'Jus d’avocat', description: '', price: '25' }],
    } });
    check('editor', 'editor PUT saves all fields', r.status === 200 && r.json.site.businessName === 'Café Atlas' && r.json.site.services.length === 2);
    r = await req('GET', '/s/sara-cafe');
    check('publish', 'still 404 after edit while unpublished', r.status === 404);
    r = await req('POST', '/api/sites/' + saraSiteId + '/publish', { cookie: saraCookie, body: { published: true } });
    check('publish', 'owner publish succeeds', r.status === 200 && r.json.site.published === true);
    r = await req('GET', '/s/sara-cafe');
    check('publish', 'published site 200 with edited content',
      r.status === 200 && r.text.includes('Café Atlas') && r.text.includes('Espresso') && r.text.includes('12 DH'));
    check('publish', 'WhatsApp wa.me button uses entered number', r.text.includes('https://wa.me/212600000000'));
    check('publish', 'public page has viewport + responsive CSS', r.text.includes('name="viewport"') && r.text.includes('max-width:640px'));
    check('publish', 'public page does not leak owner email', !r.text.includes('sara@test.local'));

    // Arabic RTL rendering (travel template site)
    r = await req('POST', '/api/sites/' + created.travel.id + '/publish', { cookie: saraCookie, body: { published: true } });
    check('editor', 'publish Arabic site', r.status === 200);
    r = await req('GET', '/s/sara-travel');
    check('editor', 'Arabic site renders dir=rtl lang=ar', r.status === 200 && r.text.includes('dir="rtl"') && r.text.includes('lang="ar"'));

    // Validation in editor
    r = await req('PUT', '/api/sites/' + saraSiteId, { cookie: saraCookie, body: { primaryColor: 'red' } });
    check('editor', 'invalid color rejected 400', r.status === 400);
    r = await req('PUT', '/api/sites/' + saraSiteId, { cookie: saraCookie, body: { whatsapp: '123' } });
    check('editor', 'invalid WhatsApp number rejected 400', r.status === 400);
    r = await req('PUT', '/api/sites/' + saraSiteId, { cookie: saraCookie, body: { language: 'en' } });
    check('editor', 'unsupported language rejected 400', r.status === 400);

    // XSS escaping
    const payload = '<script>alert("xss")</script>';
    r = await req('PUT', '/api/sites/' + saraSiteId, { cookie: saraCookie, body: {
      businessName: payload, heroTitle: payload,
      services: [{ name: payload, description: '<img src=x onerror=alert(1)>', price: '9' }],
    } });
    check('xss', 'XSS payload accepted as data (stored, not executed)', r.status === 200);
    r = await req('GET', '/s/sara-cafe');
    check('xss', 'public page escapes script payload', r.status === 200 && !r.text.includes('<script>alert') && r.text.includes('&lt;script&gt;'));
    check('xss', 'public page escapes img onerror payload', !r.text.includes('<img src=x onerror') && r.text.includes('&lt;img'));

    // Unpublish + delete own site
    r = await req('POST', '/api/sites/' + saraSiteId + '/publish', { cookie: saraCookie, body: { published: false } });
    check('publish', 'owner unpublish succeeds', r.status === 200 && r.json.site.published === false);
    r = await req('GET', '/s/sara-cafe');
    check('publish', 'unpublished again 404', r.status === 404);
    r = await req('DELETE', '/api/sites/' + created.portfolio.id, { cookie: saraCookie });
    check('editor', 'owner can delete own site', r.status === 200);
    r = await req('GET', '/api/sites/' + created.portfolio.id, { cookie: saraCookie });
    check('editor', 'deleted site gone 404', r.status === 404);

    // Logout invalidates session
    r = await req('POST', '/api/auth/logout', { cookie: saraCookie, body: {} });
    check('auth', 'logout succeeds', r.status === 200);
    r = await req('GET', '/api/me', { cookie: saraCookie });
    check('auth', 'session invalid after logout', r.status === 401);

    /* ---------------- Phase 2A ---------------- */
    // v1.1 polish: compact menu, honest labels, AR toggle, travel featured first
    r = await req('GET', '/');
    check('polish', 'hamburger menu + lang toggle in header',
      r.text.includes('id="menu-toggle"') && r.text.includes('id="lang-toggle"') && r.text.includes('id="main-nav"'));
    check('polish', 'stale labels gone, staging-accurate labels present',
      !r.text.includes('démo locale') && !r.text.includes('Phase 1 locale') &&
      r.text.includes('version de test'));
    const appJs = await req('GET', '/app.js');
    check('polish', 'Arabic RTL toggle persisted in localStorage',
      appJs.text.includes('sitedar-lang') && appJs.text.includes("document.documentElement.dir") &&
      appJs.text.includes('نسخة تجريبية'));
    const css = await req('GET', '/styles.css');
    check('polish', 'mobile nav panel CSS (single-row topbar, dropdown menu)',
      css.text.includes('.nav-panel.open') && css.text.includes('flex-wrap:nowrap'));
    r = await req('GET', '/api/templates');
    check('polish', 'travel template featured first, 4 templates kept',
      r.json.templates[0].id === 'travel' && r.json.templates[0].featured === true && r.json.templates.length === 4);
    r = await req('GET', '/health');
    check('polish', 'health reports db mode json-local, phase 2, email not connected',
      r.json.db === 'json-local' && r.json.phase === 2 && r.json.emailConnected === false);

    // Admin authorization
    r = await req('GET', '/api/admin/users');
    check('admin', 'unauthenticated admin route 401', r.status === 401);
    r = await req('GET', '/api/admin/users', { cookie: omarCookie });
    check('admin', 'non-admin admin route 403', r.status === 403);
    r = await req('POST', '/api/auth/login', { body: { email: 'admin@sitedar.local', password: 'admin1234' } });
    check('admin', 'local demo admin login works', r.status === 200 && r.json.user.role === 'admin');
    const adminCookie = r.cookie;
    r = await req('GET', '/api/admin/users', { cookie: adminCookie });
    check('admin', 'admin lists users without password hashes',
      r.status === 200 && r.json.users.length >= 4 && !r.text.includes('passwordHash') && !r.text.includes('"salt"'));
    const omarUser = r.json.users.find((u) => u.email === 'omar@test.local');
    r = await req('GET', '/api/admin/sites', { cookie: adminCookie });
    check('admin', 'admin lists sites with owner email',
      r.status === 200 && r.json.sites.some((s) => s.slug === 'sara-travel' && s.ownerEmail === 'sara@test.local'));

    // Suspend / unsuspend site -> polite paused page, content hidden
    r = await req('POST', '/api/admin/sites/' + created.travel.id + '/suspend', { cookie: adminCookie, body: { suspended: true } });
    check('admin', 'admin suspends site', r.status === 200 && !!r.json.site.suspendedAt);
    r = await req('GET', '/s/sara-travel');
    check('admin', 'suspended site shows paused page, not content',
      r.status === 200 && r.text.includes('متوقف مؤقتاً') && !r.text.includes('Voyage organisé'));
    r = await req('POST', '/api/admin/sites/' + created.travel.id + '/suspend', { cookie: adminCookie, body: { suspended: false } });
    check('admin', 'admin unsuspends site', r.status === 200 && !r.json.site.suspendedAt);
    r = await req('GET', '/s/sara-travel');
    check('admin', 'unsuspended site public again', r.status === 200 && r.text.includes('dir="rtl"'));

    // Suspend user blocks login; unsuspend restores
    r = await req('POST', '/api/admin/users/' + omarUser.id + '/suspend', { cookie: adminCookie, body: { suspended: true } });
    check('admin', 'admin suspends user', r.status === 200 && !!r.json.user.suspendedAt);
    r = await req('POST', '/api/auth/login', { body: { email: 'omar@test.local', password: 'secret2' } });
    check('admin', 'suspended user login blocked 403', r.status === 403 && /suspendu|suspended/i.test(r.json.error));
    r = await req('GET', '/api/me', { cookie: omarCookie });
    check('admin', 'suspended user existing session rejected', r.status === 401 || r.status === 403);
    r = await req('POST', '/api/admin/users/' + omarUser.id + '/suspend', { cookie: adminCookie, body: { suspended: false } });
    check('admin', 'admin unsuspends user', r.status === 200 && !r.json.user.suspendedAt);
    r = await req('POST', '/api/auth/login', { body: { email: 'omar@test.local', password: 'secret2' } });
    check('admin', 'unsuspended user can login again', r.status === 200);
    let omarCookie2 = r.cookie;

    // Password reset: local request-reset link, single-use, sessions invalidated
    r = await req('POST', '/api/auth/request-reset', { body: { email: 'omar@test.local' } });
    check('reset', 'local request-reset returns link, email labelled not connected',
      r.status === 200 && !!r.json.resetUrl && r.json.emailConnected === false);
    const resetToken1 = new URLSearchParams(r.json.resetUrl.split('?')[1]).get('token');
    r = await req('POST', '/api/auth/reset-password', { body: { token: resetToken1, password: 'omarNew1' } });
    check('reset', 'reset with valid token works', r.status === 200);
    r = await req('GET', '/api/me', { cookie: omarCookie2 });
    check('reset', 'old sessions invalidated after reset', r.status === 401);
    r = await req('POST', '/api/auth/reset-password', { body: { token: resetToken1, password: 'omarNew2' } });
    check('reset', 'reset token is single-use', r.status === 400);
    r = await req('POST', '/api/auth/login', { body: { email: 'omar@test.local', password: 'omarNew1' } });
    check('reset', 'login with new password works', r.status === 200);
    omarCookie2 = r.cookie;

    // Admin-generated reset link + expiry
    r = await req('POST', '/api/admin/users/' + omarUser.id + '/reset-link', { cookie: adminCookie, body: {} });
    check('reset', 'admin generates reset link', r.status === 200 && !!r.json.resetUrl);
    const adminToken = new URLSearchParams(r.json.resetUrl.split('?')[1]).get('token');
    const crypto = require('crypto');
    const rec = server.store.data.resetTokens.find(
      (x) => x.tokenHash === crypto.createHash('sha256').update(adminToken).digest('hex'));
    rec.expiresAt = Date.now() - 1000;
    server.store.save();
    r = await req('POST', '/api/auth/reset-password', { body: { token: adminToken, password: 'omarFinal1' } });
    check('reset', 'expired reset token rejected', r.status === 400);
    r = await req('POST', '/api/admin/users/' + omarUser.id + '/reset-link', { cookie: adminCookie, body: {} });
    const adminToken2 = new URLSearchParams(r.json.resetUrl.split('?')[1]).get('token');
    r = await req('POST', '/api/auth/reset-password', { body: { token: adminToken2, password: 'omarFinal1' } });
    check('reset', 'fresh admin reset link works', r.status === 200);
    r = await req('POST', '/api/auth/login', { body: { email: 'omar@test.local', password: 'omarFinal1' } });
    check('reset', 'login after admin reset works', r.status === 200);

    // Email verification plumbing (not connected, does not block login)
    r = await req('POST', '/api/auth/signup', { body: { name: 'Layla', email: 'layla@test.local', password: 'secret3' } });
    check('reset', 'signup works unverified, email labelled not connected',
      r.status === 201 && r.json.user.emailVerifiedAt === null && r.json.emailVerification.connected === false);
    const laylaCookie = r.cookie;
    const verifyToken = new URLSearchParams(r.json.devVerifyUrl.split('?')[1]).get('token');
    r = await req('GET', '/api/me', { cookie: laylaCookie });
    check('reset', 'unverified user can still use account', r.status === 200);
    r = await req('POST', '/api/auth/verify-email', { body: { token: verifyToken } });
    check('reset', 'verify-email token sets emailVerifiedAt', r.status === 200 && !!r.json.user.emailVerifiedAt);

    // Backup export / restore round-trip (admin endpoint + script)
    r = await req('GET', '/api/admin/export', { cookie: omarCookie2 });
    check('backup', 'export forbidden for non-admin', r.status === 403 || r.status === 401);
    r = await req('GET', '/api/admin/export', { cookie: adminCookie });
    check('backup', 'admin export contains users + sites',
      r.status === 200 && Array.isArray(r.json.users) && Array.isArray(r.json.sites) &&
      r.json.sites.some((s) => s.slug === 'sara-cafe'));
    const exportData = r.json;
    r = await req('POST', '/api/admin/import', { cookie: adminCookie, body: { data: exportData } });
    check('backup', 'import without RESTORE confirmation rejected', r.status === 400);

    const restoreDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitedar-restore-'));
    const freshServer = createServer({ dbPath: path.join(restoreDir, 'db.json') });
    await new Promise((res2) => freshServer.listen(0, '127.0.0.1', res2));
    const freshBase = `http://127.0.0.1:${freshServer.address().port}`;
    async function freq(method, p, { body, cookie } = {}) {
      const res2 = await fetch(freshBase + p, {
        method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const text = await res2.text();
      let json = null; try { json = JSON.parse(text); } catch {}
      return { status: res2.status, text, json, cookie: (res2.headers.get('set-cookie') || '').split(';')[0] };
    }
    let fr = await freq('POST', '/api/auth/login', { body: { email: 'admin@sitedar.local', password: 'admin1234' } });
    fr = await freq('POST', '/api/admin/import', { cookie: fr.cookie, body: { confirm: 'RESTORE', data: exportData } });
    check('backup', 'import into fresh store succeeds', fr.status === 200 && fr.json.users === exportData.users.length);
    fr = await freq('POST', '/api/auth/login', { body: { email: 'sara@test.local', password: 'secret1' } });
    check('backup', 'restored user can login with original password', fr.status === 200);
    fr = await freq('GET', '/api/sites', { cookie: fr.cookie });
    check('backup', 'restored sites present for owner',
      fr.status === 200 && fr.json.sites.some((s) => s.slug === 'sara-cafe'));
    freshServer.close();

    const exportFile = path.join(restoreDir, 'export.json');
    const scriptTarget = path.join(restoreDir, 'script-db.json');
    fs.writeFileSync(exportFile, JSON.stringify(exportData));
    require('child_process').execFileSync(process.execPath,
      [path.join(__dirname, '..', 'scripts', 'restore.js'), exportFile, scriptTarget]);
    const scriptDb = JSON.parse(fs.readFileSync(scriptTarget, 'utf8'));
    check('backup', 'restore script reproduces users/sites, clears sessions',
      scriptDb.users.length === exportData.users.length &&
      scriptDb.sites.length === exportData.sites.length && scriptDb.sessions.length === 0);
    fs.rmSync(restoreDir, { recursive: true, force: true });

    // Rate limiting (dedicated server with tight limits)
    const rlDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitedar-rl-'));
    const rlServer = createServer({
      dbPath: path.join(rlDir, 'db.json'),
      rateLimits: { login: { max: 3, windowMs: 60000 }, signup: { max: 2, windowMs: 60000 }, reset: { max: 2, windowMs: 60000 } },
    });
    await new Promise((res2) => rlServer.listen(0, '127.0.0.1', res2));
    const rlBase = `http://127.0.0.1:${rlServer.address().port}`;
    async function rlreq(p, body) {
      const res2 = await fetch(rlBase + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      return { status: res2.status, retryAfter: res2.headers.get('retry-after'), json: await res2.json().catch(() => null) };
    }
    let rl;
    for (let i = 0; i < 3; i++) rl = await rlreq('/api/auth/login', { email: 'demo@sitedar.local', password: 'wrong' });
    check('ratelimit', 'login attempts under limit not blocked', rl.status === 401);
    rl = await rlreq('/api/auth/login', { email: 'demo@sitedar.local', password: 'wrong' });
    check('ratelimit', 'login over limit returns 429 + Retry-After', rl.status === 429 && !!rl.retryAfter);
    await rlreq('/api/auth/request-reset', { email: 'demo@sitedar.local' });
    await rlreq('/api/auth/request-reset', { email: 'demo@sitedar.local' });
    rl = await rlreq('/api/auth/request-reset', { email: 'demo@sitedar.local' });
    check('ratelimit', 'reset-request over limit returns 429', rl.status === 429);
    rlServer.close();
    fs.rmSync(rlDir, { recursive: true, force: true });

    // Production mode: no demo seeding, ADMIN_EMAIL promotion, generic reset
    const prodDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitedar-prod-'));
    const prodServer = createServer({
      dbPath: path.join(prodDir, 'db.json'), production: true, adminEmail: 'boss@test.local',
    });
    await new Promise((res2) => prodServer.listen(0, '127.0.0.1', res2));
    const prodBase = `http://127.0.0.1:${prodServer.address().port}`;
    async function preq(method, p, { body, cookie } = {}) {
      const res2 = await fetch(prodBase + p, {
        method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const text = await res2.text();
      let json = null; try { json = JSON.parse(text); } catch {}
      return { status: res2.status, text, json, cookie: (res2.headers.get('set-cookie') || '').split(';')[0] };
    }
    let pr = await preq('POST', '/api/auth/login', { body: { email: 'demo@sitedar.local', password: 'demo1234' } });
    check('production', 'demo user NOT seeded in production mode', pr.status === 401);
    pr = await preq('POST', '/api/auth/login', { body: { email: 'admin@sitedar.local', password: 'admin1234' } });
    check('production', 'demo admin NOT seeded in production mode', pr.status === 401);
    pr = await preq('GET', '/s/demo-cafe');
    check('production', 'demo site NOT seeded in production mode', pr.status === 404);
    pr = await preq('POST', '/api/auth/signup', { body: { name: 'Boss', email: 'boss@test.local', password: 'bossPass1' } });
    check('production', 'ADMIN_EMAIL signup becomes admin', pr.status === 201 && pr.json.user.role === 'admin');
    check('production', 'no dev verify link leaked in production', !pr.json.devVerifyUrl);
    const bossCookie = pr.cookie;
    pr = await preq('GET', '/api/admin/users', { cookie: bossCookie });
    check('production', 'promoted admin can use admin routes', pr.status === 200);
    pr = await preq('POST', '/api/auth/request-reset', { body: { email: 'boss@test.local' } });
    const genericMsg = pr.json && pr.json.message;
    check('production', 'production request-reset generic, no token leaked',
      pr.status === 200 && !pr.json.resetUrl && pr.json.emailConnected === false);
    pr = await preq('POST', '/api/auth/request-reset', { body: { email: 'nobody@test.local' } });
    check('production', 'request-reset same answer for unknown email (no leak)',
      pr.status === 200 && pr.json.message === genericMsg && !pr.json.resetUrl);
    prodServer.close();
    fs.rmSync(prodDir, { recursive: true, force: true });

    // Neon adapter against a local mock of the Neon HTTP SQL endpoint
    const http = require('http');
    const neonTables = { sitedar_users: new Map(), sitedar_sessions: new Map(), sitedar_sites: new Map(), sitedar_reset_tokens: new Map(), sitedar_billing_orders: new Map(), sitedar_payments: new Map() };
    let neonDdl = 0, neonSawHeader = false;
    const neonMock = http.createServer(async (req2, res2) => {
      if (req2.headers['neon-connection-string']) neonSawHeader = true;
      let raw = '';
      for await (const chunk of req2) raw += chunk;
      const { query, params } = JSON.parse(raw || '{}');
      const send = (status, obj) => { res2.writeHead(status, { 'Content-Type': 'application/json' }); res2.end(JSON.stringify(obj)); };
      const tableOf = (q) => Object.keys(neonTables).find((tb) => q.includes(tb));
      const table = tableOf(query);
      if (/^CREATE (TABLE|UNIQUE INDEX)/.test(query)) { neonDdl++; return send(200, { rows: [] }); }
      if (!table) return send(400, { message: 'unknown table' });
      const map = neonTables[table];
      if (query.startsWith('INSERT INTO')) {
        const [id, uniq, data] = params;
        if (uniq && [...map.values()].some((row) => row.uniq === uniq)) {
          return send(400, { message: 'duplicate key value violates unique constraint', code: '23505' });
        }
        map.set(id, { uniq, data: JSON.parse(data) });
        return send(200, { rows: [] });
      }
      if (query.startsWith('UPDATE')) {
        const [id, uniq, data] = params;
        if (!map.has(id)) return send(200, { rows: [] });
        if (uniq && [...map.entries()].some(([k, row]) => k !== id && row.uniq === uniq)) {
          return send(400, { message: 'duplicate key value violates unique constraint', code: '23505' });
        }
        map.set(id, { uniq, data: JSON.parse(data) });
        return send(200, { rows: [{ id }] });
      }
      if (query.startsWith('DELETE FROM') && query.includes('WHERE id')) { map.delete(params[0]); return send(200, { rows: [] }); }
      if (query.startsWith('DELETE FROM')) { map.clear(); return send(200, { rows: [] }); }
      if (query.startsWith('SELECT data FROM') && query.includes('WHERE id')) {
        const row = map.get(params[0]);
        return send(200, { rows: row ? [{ data: row.data }] : [] });
      }
      if (query.startsWith('SELECT data FROM') && query.includes('WHERE uniq')) {
        const row = [...map.values()].find((x) => x.uniq === params[0]);
        return send(200, { rows: row ? [{ data: row.data }] : [] });
      }
      if (query.startsWith('SELECT data FROM')) {
        return send(200, { rows: [...map.values()].map((row) => ({ data: row.data })) });
      }
      return send(400, { message: 'unhandled query: ' + query });
    });
    await new Promise((res2) => neonMock.listen(0, '127.0.0.1', res2));
    const neonServer = createServer({
      databaseUrl: 'postgresql://mockuser:mockpass@mock.local/sitedar',
      neonEndpoint: `http://127.0.0.1:${neonMock.address().port}/sql`,
      adminEmail: 'neonboss@test.local',
    });
    await new Promise((res2) => neonServer.listen(0, '127.0.0.1', res2));
    const neonBase = `http://127.0.0.1:${neonServer.address().port}`;
    async function nreq(method, p, { body, cookie } = {}) {
      const res2 = await fetch(neonBase + p, {
        method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const text = await res2.text();
      let json = null; try { json = JSON.parse(text); } catch {}
      return { status: res2.status, text, json, cookie: (res2.headers.get('set-cookie') || '').split(';')[0] };
    }
    let nr = await nreq('GET', '/health');
    check('neon', 'health reports db neon when DATABASE_URL set', nr.status === 200 && nr.json.db === 'neon');
    check('neon', 'init DDL ran for 4 tables + unique indexes, connection header sent',
      neonDdl >= 8 && neonSawHeader);
    nr = await nreq('POST', '/api/auth/login', { body: { email: 'demo@sitedar.local', password: 'demo1234' } });
    check('neon', 'no demo seeding with DATABASE_URL (production mode)', nr.status === 401);
    nr = await nreq('POST', '/api/auth/signup', { body: { name: 'Neon Boss', email: 'neonboss@test.local', password: 'neonPass1' } });
    check('neon', 'signup inserts user via Neon adapter, ADMIN_EMAIL admin',
      nr.status === 201 && nr.json.user.role === 'admin');
    const neonCookie = nr.cookie;
    nr = await nreq('POST', '/api/sites', { cookie: neonCookie, body: { templateId: 'travel', businessName: 'Atlas Voyages', slug: 'atlas-voyages', language: 'fr' } });
    check('neon', 'create site via Neon adapter', nr.status === 201 && nr.json.site.slug === 'atlas-voyages');
    const neonSiteId = nr.json.site.id;
    nr = await nreq('POST', '/api/sites/' + neonSiteId + '/publish', { cookie: neonCookie, body: { published: true } });
    check('neon', 'update (publish) via Neon adapter', nr.status === 200 && nr.json.site.published === true);
    nr = await nreq('GET', '/s/atlas-voyages');
    check('neon', 'public site served from Neon store', nr.status === 200 && nr.text.includes('Atlas Voyages'));
    nr = await nreq('POST', '/api/sites', { cookie: neonCookie, body: { templateId: 'cafe', businessName: 'Copy', slug: 'atlas-voyages' } });
    check('neon', 'duplicate slug rejected 409', nr.status === 409);
    let conflictCode = null;
    try {
      await neonServer.store.insert('users', {
        id: require('crypto').randomUUID(), name: 'Dup', email: 'neonboss@test.local',
        salt: 'x', passwordHash: 'y', plan: 'free', role: 'user', createdAt: new Date().toISOString(),
      });
    } catch (err) { conflictCode = err.code; }
    check('neon', 'adapter surfaces unique conflict (23505 -> UNIQUE_CONFLICT)', conflictCode === 'UNIQUE_CONFLICT');
    nr = await nreq('PUT', '/api/sites/' + neonSiteId, { cookie: neonCookie, body: { businessName: 'Atlas Voyages VIP' } });
    check('neon', 'editor update round-trip via Neon', nr.status === 200 && nr.json.site.businessName === 'Atlas Voyages VIP');
    nr = await nreq('DELETE', '/api/sites/' + neonSiteId, { cookie: neonCookie });
    check('neon', 'delete via Neon adapter', nr.status === 200);
    nr = await nreq('GET', '/s/atlas-voyages');
    check('neon', 'deleted site gone from Neon store', nr.status === 404);
    nr = await nreq('GET', '/api/me', { cookie: neonCookie });
    check('neon', 'session persisted via Neon adapter', nr.status === 200 && nr.json.user.email === 'neonboss@test.local');
    neonServer.close();
    neonMock.close();


    /* ---------------- Phase 2B: photos, plans, manual billing ---------------- */
    const PNG_1PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
    const JPEG_TINY = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwcJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==';
    const WEBP_TINY = 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA';

    r = await req('GET', '/api/plans');
    check('plans', 'plans API: Free 1/3/badge, Pro 5/12/logo, centimes exact',
      r.status === 200 && r.json.plans.free.maxSites === 1 && r.json.plans.free.maxGalleryPhotos === 3 &&
      r.json.plans.free.badge === true && r.json.plans.pro.maxSites === 5 &&
      r.json.plans.pro.maxGalleryPhotos === 12 && r.json.plans.pro.logo === true &&
      r.json.periods.find((x) => x.id === 'monthly').amountCentimes === 4900 &&
      r.json.periods.find((x) => x.id === 'yearly').amountCentimes === 49000 &&
      r.json.doneForYouCentimes === 49900 && r.json.payment === 'manual');

    // Free plan limits + photo validation
    r = await req('POST', '/api/auth/signup', { body: { name: 'Free Photo', email: 'freephoto@test.local', password: 'secret4' } });
    const freeCookie = r.cookie;
    check('plans', 'new user defaults to Free', r.status === 201 && r.json.user.plan === 'free' && r.json.user.planStatus === 'free');
    r = await req('POST', '/api/sites', { cookie: freeCookie, body: { templateId: 'travel', businessName: 'Free Travel', slug: 'free-travel', language: 'fr' } });
    const freeSite = r.json.site;
    check('plans', 'free user creates first site', r.status === 201);
    r = await req('POST', '/api/sites', { cookie: freeCookie, body: { templateId: 'cafe', businessName: 'Second', slug: 'free-second' } });
    check('plans', 'free second site blocked 403 PLAN_LIMIT', r.status === 403 && r.json.code === 'PLAN_LIMIT');

    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: PNG_1PX, alt: 'Photo <b>une</b>' } });
    check('photos', 'free gallery PNG upload accepted (magic bytes)', r.status === 201 && r.json.site.gallery.length === 1 && r.json.photo.mime === 'image/png');
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: JPEG_TINY, alt: 'JPEG' } });
    check('photos', 'gallery JPEG upload accepted', r.status === 201 && r.json.photo.mime === 'image/jpeg');
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: WEBP_TINY, alt: 'WebP' } });
    check('photos', 'gallery WebP upload accepted (3rd, free limit)', r.status === 201 && r.json.site.gallery.length === 3);
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: PNG_1PX } });
    check('plans', 'free 4th gallery photo blocked 403 PLAN_LIMIT', r.status === 403 && r.json.code === 'PLAN_LIMIT');
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'logo', dataUrl: PNG_1PX } });
    check('plans', 'free logo blocked 403 (Pro feature)', r.status === 403 && r.json.code === 'PLAN_LIMIT');
    const fakePng = 'data:image/png;base64,' + Buffer.from('not an image at all').toString('base64');
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: fakePng } });
    check('photos', 'fake image (bad magic bytes) rejected 400', r.status === 400);
    const mismatched = 'data:image/jpeg;base64,' + PNG_1PX.split(',')[1];
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: mismatched } });
    check('photos', 'mime/content mismatch rejected 400', r.status === 400);
    const bigJpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(901 * 1024, 7)]);
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: 'data:image/jpeg;base64,' + bigJpeg.toString('base64') } });
    check('photos', 'oversize photo (>900KB) rejected 400', r.status === 400 && /too large/i.test(r.json.error));
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: freeCookie, body: { kind: 'gallery', dataUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAADs=' } });
    check('photos', 'GIF data URL rejected 400', r.status === 400);
    r = await req('POST', '/api/auth/login', { body: { email: 'omar@test.local', password: 'omarFinal1' } });
    omarCookie2 = r.cookie;
    r = await req('POST', `/api/sites/${freeSite.id}/photos`, { cookie: omarCookie2, body: { kind: 'gallery', dataUrl: PNG_1PX } });
    check('photos', 'cross-tenant photo upload 404 (isolation)', r.status === 404);
    const freePhotoId = (await req('GET', '/api/sites/' + freeSite.id, { cookie: freeCookie })).json.site.gallery[0].id;
    r = await req('DELETE', `/api/sites/${freeSite.id}/photos/${freePhotoId}`, { cookie: omarCookie2 });
    check('photos', 'cross-tenant photo delete 404 (isolation)', r.status === 404);

    await req('POST', `/api/sites/${freeSite.id}/publish`, { cookie: freeCookie, body: { published: true } });
    r = await req('GET', '/s/free-travel');
    check('photos', 'public site renders real gallery photos', r.status === 200 && r.text.includes('data:image/png;base64') && r.text.includes('data:image/jpeg;base64'));
    check('photos', 'photo alt text escaped on public page', !r.text.includes('alt="Photo <b>') && r.text.includes('Photo &lt;b&gt;'));
    check('plans', 'free public site shows SiteDar badge', r.text.includes('Créé avec SiteDar') && r.text.includes('class="sitedar-badge"'));

    // Manual billing: order -> reference -> admin confirm (idempotent)
    r = await req('POST', '/api/auth/signup', { body: { name: 'Buyer', email: 'buyer@test.local', password: 'secret5' } });
    const buyerCookie = r.cookie;
    const buyerId = r.json.user.id;
    r = await req('POST', '/api/sites', { cookie: buyerCookie, body: { templateId: 'travel', businessName: 'Buyer Travel', slug: 'buyer-travel', language: 'fr' } });
    const buyerSite = r.json.site;
    r = await req('POST', '/api/billing/orders', { cookie: buyerCookie, body: { period: 'weekly' } });
    check('billing', 'invalid billing period rejected 400', r.status === 400);
    r = await req('POST', '/api/billing/orders', { cookie: buyerCookie, body: { period: 'monthly' } });
    const order1 = r.json.order;
    check('billing', 'monthly order created pending, 4900 centimes exact',
      r.status === 201 && order1.status === 'pending' && order1.amountCentimes === 4900 && order1.currency === 'MAD');
    r = await req('POST', `/api/billing/orders/${order1.id}/reference`, { cookie: freeCookie, body: { reference: 'HACK' } });
    check('billing', 'cross-tenant order reference 404 (isolation)', r.status === 404);
    r = await req('POST', `/api/billing/orders/${order1.id}/reference`, { cookie: buyerCookie, body: { reference: '  ' } });
    check('billing', 'empty payment reference rejected 400', r.status === 400);
    r = await req('POST', `/api/billing/orders/${order1.id}/reference`, { cookie: buyerCookie, body: { reference: 'TRF-2026-001', method: 'transfer' } });
    check('billing', 'reference submitted -> awaiting-confirmation',
      r.status === 200 && r.json.order.status === 'awaiting-confirmation' && r.json.order.reference === 'TRF-2026-001');
    r = await req('GET', '/api/admin/billing', { cookie: buyerCookie });
    check('billing', 'admin billing queue forbidden for non-admin 403', r.status === 403);
    r = await req('GET', '/api/admin/billing');
    check('billing', 'admin billing queue unauthenticated 401', r.status === 401);
    r = await req('POST', `/api/admin/billing/orders/${order1.id}/confirm`, { cookie: buyerCookie, body: {} });
    check('billing', 'non-admin cannot confirm own order 403', r.status === 403);
    r = await req('POST', `/api/admin/billing/orders/${order1.id}/confirm`, { cookie: adminCookie, body: {} });
    const expiry1 = r.json.user && r.json.user.planExpiresAt;
    check('billing', 'admin confirm activates Pro with expiry',
      r.status === 200 && r.json.order.status === 'confirmed' && r.json.user.plan === 'pro' &&
      r.json.user.planStatus === 'pro' && !!expiry1 && r.json.payment.amountCentimes === 4900 &&
      r.json.payment.reference === 'TRF-2026-001');
    const payment1Id = r.json.payment.id;
    r = await req('POST', `/api/admin/billing/orders/${order1.id}/confirm`, { cookie: adminCookie, body: {} });
    check('billing', 'double confirm idempotent (same payment, same expiry)',
      r.status === 200 && r.json.alreadyConfirmed === true && r.json.payment.id === payment1Id &&
      r.json.user.planExpiresAt === expiry1);
    r = await req('GET', '/api/billing', { cookie: buyerCookie });
    check('billing', 'user sees plan status, orders, one ledger payment',
      r.status === 200 && r.json.user.planStatus === 'pro' && r.json.orders.length === 1 &&
      r.json.payments.length === 1 && r.json.payments[0].amountCentimes === 4900);
    r = await req('GET', '/api/billing', { cookie: freeCookie });
    check('billing', 'other tenant billing list does not leak orders',
      r.status === 200 && !r.json.orders.some((o) => o.id === order1.id));

    // Renewal extends from current expiry; reject flow
    r = await req('POST', '/api/billing/orders', { cookie: buyerCookie, body: { period: 'yearly' } });
    const orderYear = r.json.order;
    check('billing', 'yearly order 49000 centimes exact', r.status === 201 && orderYear.amountCentimes === 49000);
    await req('POST', `/api/billing/orders/${orderYear.id}/reference`, { cookie: buyerCookie, body: { reference: 'TRF-YEAR', method: 'cash' } });
    r = await req('POST', `/api/admin/billing/orders/${orderYear.id}/confirm`, { cookie: adminCookie, body: {} });
    const expectedRenewal = new Date(expiry1);
    expectedRenewal.setUTCMonth(expectedRenewal.getUTCMonth() + 12);
    check('billing', 'renewal extends from current expiry (+12 months)',
      r.status === 200 && Math.abs(Date.parse(r.json.user.planExpiresAt) - expectedRenewal.getTime()) < 5000 &&
      r.json.payment.periodStart === expiry1);
    r = await req('POST', '/api/billing/orders', { cookie: buyerCookie, body: { period: 'monthly' } });
    const orderReject = r.json.order;
    await req('POST', `/api/billing/orders/${orderReject.id}/reference`, { cookie: buyerCookie, body: { reference: 'BAD-REF' } });
    r = await req('POST', `/api/admin/billing/orders/${orderReject.id}/reject`, { cookie: adminCookie, body: {} });
    check('billing', 'admin reject works, plan unchanged', r.status === 200 && r.json.order.status === 'rejected');
    r = await req('POST', `/api/admin/billing/orders/${orderReject.id}/confirm`, { cookie: adminCookie, body: {} });
    check('billing', 'confirming rejected order blocked 409', r.status === 409);
    r = await req('GET', '/api/admin/billing', { cookie: adminCookie });
    const ledgerSum = r.json.payments.reduce((sum, pay) => sum + pay.amountCentimes, 0);
    check('billing', 'admin ledger total exact centimes', r.status === 200 && r.json.totalCentimes === ledgerSum && ledgerSum >= 4900 + 49000);

    // Admin grant (zero-amount ledger entry)
    const laylaUser = (await req('GET', '/api/admin/users', { cookie: adminCookie })).json.users.find((u) => u.email === 'layla@test.local');
    r = await req('POST', `/api/admin/users/${laylaUser.id}/grant`, { cookie: adminCookie, body: { period: 'monthly' } });
    check('billing', 'admin grant activates Pro, zero-amount ledger payment',
      r.status === 200 && r.json.user.plan === 'pro' && r.json.payment.amountCentimes === 0 &&
      r.json.payment.method === 'manual-grant');

    // Pro limits: 5 sites, logo, 12 photos, no badge
    let proSitesOk = true;
    for (let i = 2; i <= 5; i++) {
      r = await req('POST', '/api/sites', { cookie: buyerCookie, body: { templateId: 'cafe', businessName: 'Buyer ' + i, slug: 'buyer-site-' + i } });
      if (r.status !== 201) proSitesOk = false;
    }
    check('plans', 'pro user creates up to 5 sites', proSitesOk);
    r = await req('POST', '/api/sites', { cookie: buyerCookie, body: { templateId: 'cafe', businessName: 'Sixth', slug: 'buyer-site-6' } });
    check('plans', 'pro 6th site blocked 403 PLAN_LIMIT', r.status === 403 && r.json.code === 'PLAN_LIMIT');
    r = await req('POST', `/api/sites/${buyerSite.id}/photos`, { cookie: buyerCookie, body: { kind: 'logo', dataUrl: PNG_1PX, alt: 'Buyer logo' } });
    check('photos', 'pro logo upload accepted', r.status === 201 && !!r.json.site.logo);
    let galleryOk = true;
    for (let i = 0; i < 12; i++) {
      r = await req('POST', `/api/sites/${buyerSite.id}/photos`, { cookie: buyerCookie, body: { kind: 'gallery', dataUrl: PNG_1PX, alt: 'G' + i } });
      if (r.status !== 201) galleryOk = false;
    }
    check('plans', 'pro gallery up to 12 photos', galleryOk);
    r = await req('POST', `/api/sites/${buyerSite.id}/photos`, { cookie: buyerCookie, body: { kind: 'gallery', dataUrl: PNG_1PX } });
    check('plans', 'pro 13th gallery photo blocked 403', r.status === 403 && r.json.code === 'PLAN_LIMIT');
    await req('POST', `/api/sites/${buyerSite.id}/publish`, { cookie: buyerCookie, body: { published: true } });
    r = await req('GET', '/s/buyer-travel');
    check('plans', 'pro public site: logo rendered, no SiteDar badge',
      r.status === 200 && r.text.includes('<img class="logo-img"') && !r.text.includes('class="sitedar-badge"'));
    check('photos', 'pro public gallery renders 12 photos',
      (r.text.match(/class="photo"/g) || []).length === 12);

    // Admin photo moderation
    const buyerGallery = (await req('GET', '/api/sites/' + buyerSite.id, { cookie: buyerCookie })).json.site.gallery;
    r = await req('DELETE', `/api/admin/sites/${buyerSite.id}/photos/${buyerGallery[0].id}`, { cookie: buyerCookie });
    check('photos', 'non-admin cannot use admin photo removal 403', r.status === 403);
    r = await req('DELETE', `/api/admin/sites/${buyerSite.id}/photos/${buyerGallery[0].id}`, { cookie: adminCookie });
    check('photos', 'admin removes a photo (moderation)', r.status === 200 && r.json.site.gallery.length === 11);
    r = await req('GET', '/s/buyer-travel');
    check('photos', 'public gallery now 11 photos', (r.text.match(/class="photo"/g) || []).length === 11);

    // Expiry + grace pause behaviour (manipulate stored expiry)
    const buyerRec = server.store.data.users.find((u) => u.id === buyerId);
    const realExpiry = buyerRec.planExpiresAt;
    buyerRec.planExpiresAt = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
    server.store.save();
    r = await req('GET', '/api/me', { cookie: buyerCookie });
    check('expiry', 'within 7-day grace: planStatus grace', r.status === 200 && r.json.user.planStatus === 'grace');
    r = await req('GET', '/s/buyer-travel');
    check('expiry', 'within grace: public site stays live', r.status === 200 && r.text.includes('Buyer Travel'));
    buyerRec.planExpiresAt = new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString();
    server.store.save();
    r = await req('GET', '/api/me', { cookie: buyerCookie });
    check('expiry', 'past grace: planStatus expired', r.status === 200 && r.json.user.planStatus === 'expired');
    r = await req('GET', '/s/buyer-travel');
    check('expiry', 'past grace: public site paused, content hidden, not deleted',
      r.status === 200 && r.text.includes('abonnement') && !r.text.includes('<img class="logo-img"'));
    r = await req('GET', '/api/sites/' + buyerSite.id, { cookie: buyerCookie });
    check('expiry', 'past grace: editor still accessible, photos kept',
      r.status === 200 && r.json.site.gallery.length === 11 && !!r.json.site.logo);
    r = await req('GET', '/api/billing', { cookie: buyerCookie });
    check('expiry', 'past grace: billing/renewal still accessible', r.status === 200);
    // Downgrade to Free: over-limit photos hidden (not deleted), badge returns
    buyerRec.plan = 'free'; buyerRec.planExpiresAt = null; server.store.save();
    r = await req('GET', '/s/buyer-travel');
    check('expiry', 'downgrade: gallery hidden beyond 3, badge back, logo hidden',
      r.status === 200 && (r.text.match(/class="photo"/g) || []).length === 3 &&
      r.text.includes('class="sitedar-badge"') && !r.text.includes('<img class="logo-img"'));
    r = await req('GET', '/api/sites/' + buyerSite.id, { cookie: buyerCookie });
    check('expiry', 'downgrade: all 11 photos + logo still stored', r.json.site.gallery.length === 11 && !!r.json.site.logo);
    buyerRec.plan = 'pro'; buyerRec.planExpiresAt = realExpiry; server.store.save();
    r = await req('GET', '/s/buyer-travel');
    check('expiry', 'renewed Pro: site live again with logo, no badge',
      r.status === 200 && r.text.includes('<img class="logo-img"') && !r.text.includes('class="sitedar-badge"'));

    // Trust pages AR/FR
    r = await req('GET', '/pricing');
    check('trust', 'pricing page FR: hypothesis + manual payment, no bank details',
      r.status === 200 && r.text.includes('49 DH') && r.text.includes('manuel') &&
      r.text.includes('hypothèse') && !/IBAN|RIB\s*:/i.test(r.text));
    r = await req('GET', '/pricing?lang=ar');
    check('trust', 'pricing page AR RTL', r.status === 200 && r.text.includes('dir="rtl"') && r.text.includes('فرضية'));
    for (const page of ['terms', 'privacy', 'contact']) {
      r = await req('GET', '/' + page);
      check('trust', page + ' page served FR', r.status === 200 && r.text.includes('SiteDar'));
      r = await req('GET', '/' + page + '?lang=ar');
      check('trust', page + ' page served AR RTL', r.status === 200 && r.text.includes('dir="rtl"'));
    }
    r = await req('GET', '/health');
    check('trust', 'health marks stage 2B, manual payment', r.json.stage === '2B' && r.json.payment === 'manual');
    const home2b = await req('GET', '/');
    check('trust', 'landing links trust pages, no stale 2B-locked copy',
      home2b.text.includes('href="/pricing"') && home2b.text.includes('href="/terms"') &&
      !home2b.text.includes('Photos personnalisées — Phase 2B, pas encore actif'));

    // Persistence: DB file written, password not stored in plain text
    const dbRaw = fs.readFileSync(path.join(tmpDir, 'db.json'), 'utf8');
    check('persistence', 'JSON DB persisted to disk', dbRaw.includes('sara-cafe'));
    check('persistence', 'passwords not stored in plain text',
      !dbRaw.includes('demo1234') && !dbRaw.includes('secret1') && !dbRaw.includes('admin1234'));
  } finally {
    server.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('\n--- Summary by area ---');
  for (const [area, c] of Object.entries(byArea)) console.log(`${area}: ${c.passed} passed, ${c.failed} failed`);
  console.log(`TOTAL: ${passed} passed, ${failed} failed, ${passed + failed} checks`);
  process.exit(failed ? 1 : 0);
}
main().catch((err) => { console.error(err); process.exit(1); });
