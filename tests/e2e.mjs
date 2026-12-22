#!/usr/bin/env node
/**
 * End-to-end checks against a running app with local demo data:
 *
 *   npm run db:migrate:local && npm run db:seed:local
 *   npm run preview                      # in another terminal
 *   npm run test:e2e
 *
 * BASE_URL overrides http://localhost:8787.
 */
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';

const BASE = (process.env.BASE_URL ?? 'http://localhost:8787').replace(/\/$/, '');
const run = String(Date.now()).slice(-8);

/** A browser-like client with its own cookie jar and client IP. */
function client(ip = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.1`) {
  const cookies = new Map();
  return async function request(path, { method = 'GET', body, form, headers = {}, raw = false } = {}) {
    const response = await fetch(BASE + path, {
      method,
      redirect: 'manual',
      headers: {
        'CF-Connecting-IP': ip,
        ...(cookies.size ? { Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
    for (const line of response.headers.getSetCookie()) {
      const [pair] = line.split(';');
      const index = pair.indexOf('=');
      const value = pair.slice(index + 1);
      if (value) cookies.set(pair.slice(0, index), value);
      else cookies.delete(pair.slice(0, index));
    }
    if (raw) return response;
    const type = response.headers.get('content-type') ?? '';
    const data = type.includes('json') ? await response.json() : await response.text();
    return { status: response.status, data, headers: response.headers };
  };
}

/** Opens a page as if the server were reached through another domain (fetch cannot set Host). */
function visit(host, path) {
  return new Promise((resolve, reject) => {
    const { request } = BASE.startsWith('https:') ? https : http;
    request(BASE + path, { headers: { Host: host } }, (response) => {
      let body = '';
      response.setEncoding('utf8').on('data', (chunk) => (body += chunk));
      response.on('end', () => resolve({ status: response.statusCode, body }));
    }).on('error', reject).end();
  });
}

const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push(true);
    console.log(`  ✓ ${name}`);
  } catch (error) {
    results.push(false);
    console.log(`  ✗ ${name}\n    ${error.message.split('\n').join('\n    ')}`);
  }
}

const anon = client();
const admin = client();
const owner = client();
const shop = client();

const newShop = {
  name: `E2E Medicos ${run}`,
  subdomain: `e2e-${run}`,
  drug_license_no: `UP-E2E-${run}`,
  license_forms: ['20', '21'],
  license_holder_name: 'E2E Holder',
  address: '5 Test Nagar, Varanasi, Uttar Pradesh',
  pharmacist_name: 'E2E Pharmacist',
  pharmacist_reg_no: `REG-${run}`,
  owner_phone: `9${run}1`.slice(0, 10),
};
let shopId;
let tempPassword;
const shopPassword = 'Shop-Pass-4821';

await check('landing page and security headers', async () => {
  const res = await anon('/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-security-policy'), /frame-ancestors/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.doesNotMatch(res.data, /superadmin/);
});

await check('tenant, legal and robots pages load', async () => {
  for (const path of ['/tenant/demo-medical', '/privacy', '/terms', '/robots.txt', '/admin/login', '/superadmin/login']) {
    assert.equal((await anon(path)).status, 200, path);
  }
  assert.equal((await anon('/tenant-domain/demo.example.com')).status, 404);
  assert.equal((await anon('/nope')).status, 404);
});

await check('public data hides quantities, prices and private fields', async () => {
  const res = await anon('/api/public/pharmacy?subdomain=demo-medical');
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal(res.data.paused, false);
  assert.equal(res.data.pharmacy.license_forms, '20,21');
  assert.ok(res.data.stock.length >= 5);
  for (const field of ['quantity', 'ptr', 'ptc', 'mrp']) assert.ok(!(field in res.data.stock[0]), field);
  for (const field of ['import_preset', 'plan', 'password_hash']) assert.ok(!(field in res.data.pharmacy), field);
});

await check('hospital page shows generics, PTR and PTC', async () => {
  const res = await anon('/api/public/pharmacy?subdomain=demo-hospital');
  assert.equal(res.status, 200);
  assert.ok('ptr' in res.data.stock[0] && 'generic_name' in res.data.stock[0]);
  assert.ok(!('quantity' in res.data.stock[0]));
});

await check('public search and pagination', async () => {
  const id = (await anon('/api/public/pharmacy?subdomain=demo-medical')).data.pharmacy.id;
  const res = await anon(`/api/public/stock?id=${id}&search=dolo`);
  assert.equal(res.data.stock.length, 1);
  assert.equal((await anon(`/api/public/stock?id=${id}&search=%25`)).data.stock.length, 0, 'wildcards are literal');
  assert.equal((await anon('/api/public/stock?id=999999')).status, 404);
  assert.equal((await anon('/api/public/stock?id=1%20OR%201=1')).status, 404);
});

await check('private APIs reject visitors; the open register endpoint is gone', async () => {
  for (const path of ['/api/pharmacy', '/api/stock', '/api/superadmin/pharmacies', '/api/auth/me?portal=owner']) {
    assert.equal((await anon(path)).status, 401, path);
  }
  const res = await anon('/api/auth/register', { method: 'POST', body: { pharmacy_id: 1, password: 'x' } });
  assert.equal(res.status, 404);
});

await check('cross-site writes are blocked', async () => {
  const attempt = (headers) =>
    anon('/api/auth/login', {
      method: 'POST',
      headers,
      body: { portal: 'superadmin', identifier: 'admin@demo.test', password: 'Demo-Admin-2026' },
    });
  assert.equal((await attempt({ Origin: 'https://evil.example' })).status, 403);
  // Another pharmacy's subdomain is "same-site" but must not be trusted.
  assert.equal((await attempt({ Origin: 'https://other.example', 'Sec-Fetch-Site': 'same-site' })).status, 403);
});

await check('super admin signs in with an HttpOnly cookie', async () => {
  const wrongPortal = await admin('/api/auth/login', {
    method: 'POST',
    body: { portal: 'owner', identifier: 'admin@demo.test', password: 'Demo-Admin-2026' },
  });
  assert.equal(wrongPortal.status, 401);
  const res = await admin('/api/auth/login', {
    method: 'POST',
    body: { portal: 'superadmin', identifier: ' Admin@Demo.test ', password: 'Demo-Admin-2026' },
  });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.match(res.headers.get('set-cookie'), /fsda_admin=.+HttpOnly; Secure; SameSite=Lax/);
  assert.equal((await admin('/api/auth/me?portal=superadmin')).data.user.role, 'superadmin');
});

await check('onboarding validates input', async () => {
  const res = await admin('/api/superadmin/pharmacies', {
    method: 'POST',
    body: { ...newShop, subdomain: 'admin', owner_phone: '12345' },
  });
  assert.equal(res.status, 400);
  assert.ok(res.data.fields.subdomain && res.data.fields.owner_phone, JSON.stringify(res.data.fields));
});

await check('onboarding creates the pharmacy and a one-time password', async () => {
  const res = await admin('/api/superadmin/pharmacies', { method: 'POST', body: newShop });
  assert.equal(res.status, 201, JSON.stringify(res.data));
  shopId = res.data.pharmacy.id;
  tempPassword = res.data.temporaryPassword;
  assert.ok(tempPassword.length >= 12);
  const duplicate = await admin('/api/superadmin/pharmacies', { method: 'POST', body: newShop });
  assert.equal(duplicate.status, 400);
  const list = await admin(`/api/superadmin/pharmacies?search=${newShop.subdomain}`);
  assert.equal(list.data.pharmacies[0].owner_phone, newShop.owner_phone);
  assert.ok(list.data.stats.total >= 3 && list.data.stats.active >= 3);
});

await check('new owner must replace the temporary password', async () => {
  const login = await shop('/api/auth/login', {
    method: 'POST',
    body: { portal: 'owner', identifier: `+91 ${newShop.owner_phone}`, password: tempPassword },
  });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  assert.equal(login.data.mustChangePassword, true);
  const blocked = await shop('/api/pharmacy');
  assert.equal(blocked.status, 403);
  assert.equal(blocked.data.code, 'password_change_required');
  const weak = await shop('/api/auth/password', {
    method: 'POST',
    body: { portal: 'owner', currentPassword: tempPassword, newPassword: 'Pharma@123' },
  });
  assert.equal(weak.status, 400);
  const changed = await shop('/api/auth/password', {
    method: 'POST',
    body: { portal: 'owner', currentPassword: tempPassword, newPassword: shopPassword },
  });
  assert.equal(changed.status, 200, JSON.stringify(changed.data));
  const me = await shop('/api/pharmacy');
  assert.equal(me.status, 200);
  assert.equal(me.data.pharmacy.subdomain, newShop.subdomain);
});

await check('owner edits the profile but not admin-only fields', async () => {
  const res = await shop('/api/pharmacy', {
    method: 'PUT',
    body: { proprietor_name: 'New Proprietor', subdomain: 'hijack', status: 'paused', is_hospital: true },
  });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal(res.data.pharmacy.proprietor_name, 'New Proprietor');
  assert.equal(res.data.pharmacy.subdomain, newShop.subdomain);
  assert.equal(res.data.pharmacy.status, 'active');
  assert.equal(res.data.pharmacy.is_hospital, 0);
  const bad = await shop('/api/pharmacy', { method: 'PUT', body: { license_expiry_date: '2026-13-45' } });
  assert.equal(bad.status, 400);
});

await check('confirming an empty stock list is refused', async () => {
  assert.equal((await shop('/api/stock/confirm', { method: 'POST', body: {} })).status, 409);
});

await check('stock add, update, toggle, search and delete', async () => {
  const add = await shop('/api/stock', { method: 'POST', body: { brand_name: 'Crocin', manufacturer: 'GSK', quantity: 5 } });
  assert.equal(add.status, 201, JSON.stringify(add.data));
  const again = await shop('/api/stock', { method: 'POST', body: { brand_name: 'crocin', manufacturer: 'gsk', quantity: 9 } });
  assert.equal(again.data.updated, true);
  const list = await shop('/api/stock?search=CROC');
  assert.equal(list.data.pagination.total, 1);
  const item = list.data.stock[0];
  assert.equal(item.quantity, 9);
  assert.equal((await shop(`/api/stock/${item.id}`, { method: 'PUT', body: { stock_status: 'Out of Stock' } })).status, 200);
  assert.equal((await shop('/api/stock')).data.stock[0].stock_status, 'Out of Stock');
  assert.equal((await shop(`/api/stock/${item.id}`, { method: 'PUT', body: { quantity: -1 } })).status, 400);
  assert.equal((await shop(`/api/stock/${item.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await shop(`/api/stock/${item.id}`, { method: 'DELETE' })).status, 404);
});

await check('owners cannot touch another pharmacy’s stock', async () => {
  await owner('/api/auth/login', {
    method: 'POST',
    body: { portal: 'owner', identifier: '9000000001', password: 'Demo-Owner-2026' },
  });
  const other = (await owner('/api/stock?search=Dolo')).data.stock[0];
  assert.equal((await shop(`/api/stock/${other.id}`, { method: 'PUT', body: { quantity: 0 } })).status, 404);
  assert.equal((await shop(`/api/stock/${other.id}`, { method: 'DELETE' })).status, 404);
});

await check('chunked import: merge keeps data, replace removes the rest, 5,000 rows', async () => {
  const bulk = (body) => shop('/api/stock/bulk', { method: 'POST', body });
  const rows = (from, to) =>
    Array.from({ length: to - from }, (_, i) => ({ brand_name: `Med ${from + i}`, manufacturer: 'Acme', quantity: i % 3 }));
  await shop('/api/stock', { method: 'POST', body: { brand_name: 'Keep Me', manufacturer: 'Acme', mrp: 10 } });

  const merge = await bulk({ mode: 'merge', importId: `merge-${run}`, items: rows(0, 500), finalize: true });
  assert.equal(merge.status, 200, JSON.stringify(merge.data));
  assert.equal(merge.data.saved, 500);
  assert.equal((await shop('/api/stock')).data.pagination.total, 501);
  const noPrice = [{ brand_name: 'KEEP ME', manufacturer: 'acme', quantity: 3 }];
  await bulk({ mode: 'merge', importId: `price-${run}`, items: noPrice, finalize: true });
  const [kept] = (await shop('/api/stock?search=keep')).data.stock;
  assert.deepEqual([kept.mrp, kept.quantity], [10, 3], 'a merge without a price column keeps the price');

  const importId = `replace-${run}`;
  for (let start = 0; start < 5000; start += 500) {
    const res = await bulk({ mode: 'replace', importId, items: rows(start, start + 500), finalize: start === 4500 });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    if (start === 4500) assert.equal(res.data.removed, 1, 'only "Keep Me" was missing from the file');
  }
  const after = await shop('/api/stock?page=2');
  assert.equal(after.data.pagination.total, 5000);
  assert.equal(after.data.stock.length, 50);
  assert.equal((await bulk({ mode: 'replace', importId: `empty-${run}`, items: [{}], finalize: true })).data.removed, 0);
  assert.equal((await shop('/api/stock')).data.pagination.total, 5000, 'an import with no valid rows deletes nothing');
  assert.equal((await bulk({ mode: 'replace', importId, items: rows(0, 501), finalize: false })).status, 400);
});

await check('confirming stock updates the public date', async () => {
  assert.equal((await shop('/api/stock/confirm', { method: 'POST', body: {} })).status, 200);
  const res = await anon(`/api/public/pharmacy?subdomain=${newShop.subdomain}`);
  assert.ok(res.data.pharmacy.last_stock_updated_at);
});

await check('photo upload accepts images only and serves them safely', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  );
  const upload = (bytes, type) => {
    const form = new FormData();
    form.append('file', new Blob([bytes], { type }), 'photo.png');
    return shop('/api/upload', { method: 'POST', form });
  };
  const fake = await upload(Buffer.from('<script>alert(1)</script>'), 'image/png');
  assert.equal(fake.status, 415);
  const ok = await upload(png, 'image/png');
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
  const served = await anon(ok.data.url, { raw: true });
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), png);
  assert.equal((await anon('/api/upload?path=../wrangler.toml')).status, 404);
  const next = await upload(png, 'image/png');
  assert.equal((await anon(ok.data.url)).status, 404, 'the previous photo is deleted');
  assert.equal((await anon(next.data.url, { raw: true })).status, 200);
});

await check('a pharmacy can add its own domain and return to the free address', async () => {
  const domain = `rx.e2e-${run}.in`;
  const page = `/tenant/${newShop.subdomain}`;
  const set = (method, body) => admin('/api/superadmin/custom-domain', { method, body: { pharmacy_id: shopId, ...body } });
  const at = (path) => visit(domain, path);
  const superadminLogin = '/superadmin/login';

  assert.equal((await anon('/api/superadmin/custom-domain')).status, 401);
  assert.equal((await admin('/api/superadmin/custom-domain')).data.app_domain, null, 'run these tests without APP_DOMAIN');
  assert.equal((await shop('/api/pharmacy')).data.publicUrl, null, 'starts on the free address');
  assert.equal((await at(superadminLogin)).status, 200, 'an unassigned domain shows the platform');
  assert.equal((await set('POST', { custom_domain: new URL(BASE).hostname })).status, 400);

  const added = await set('POST', { custom_domain: `https://${domain}/` });
  assert.equal(added.status, 200, JSON.stringify(added.data));
  const home = await at('/');
  assert.equal(home.status, 200);
  assert.match(home.body, /<title>Pharmacy information/);
  assert.equal((await at(superadminLogin)).status, 404);
  assert.equal((await at('/admin/login')).status, 200);
  assert.equal((await anon(`/api/public/pharmacy?domain=${domain}`)).data.pharmacy.id, shopId);
  assert.equal((await shop('/api/pharmacy')).data.publicUrl, `https://${domain}`);
  assert.equal((await anon(page)).status, 200, 'the free address keeps working');

  assert.equal((await set('DELETE')).status, 200);
  assert.equal((await shop('/api/pharmacy')).data.publicUrl, null);
  assert.equal((await at(superadminLogin)).status, 200);
  assert.equal((await anon(page)).status, 200);
});

await check('pausing hides the public page', async () => {
  assert.equal((await admin(`/api/superadmin/pharmacies/${shopId}`, { method: 'PUT', body: { status: 'paused' } })).status, 200);
  const res = await anon(`/api/public/pharmacy?subdomain=${newShop.subdomain}`);
  assert.equal(res.data.paused, true);
  assert.ok(!res.data.stock);
  assert.equal((await anon(`/api/public/stock?id=${shopId}`)).status, 404);
  await admin(`/api/superadmin/pharmacies/${shopId}`, { method: 'PUT', body: { status: 'active' } });
});

await check('password reset signs the owner out', async () => {
  const res = await admin(`/api/superadmin/pharmacies/${shopId}/owner`, { method: 'POST', body: {} });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  tempPassword = res.data.temporaryPassword;
  assert.equal((await shop('/api/pharmacy')).status, 401);
});

await check('five wrong passwords lock the account', async () => {
  const attempt = (password) =>
    client()('/api/auth/login', { method: 'POST', body: { portal: 'owner', identifier: newShop.owner_phone, password } });
  for (let i = 0; i < 5; i++) assert.equal((await attempt('Wrong-Pass-1')).status, 401);
  assert.equal((await attempt(tempPassword)).status, 401, 'locked even with the right password');
});

await check('login attempts are rate limited per visitor', async () => {
  const flooder = client('203.0.113.77');
  let status = 0;
  for (let i = 0; i < 15 && status !== 429; i++) {
    status = (await flooder('/api/auth/login', { method: 'POST', body: { portal: 'owner', identifier: '9111111111', password: 'Nope-123456' } })).status;
  }
  assert.equal(status, 429);
});

await check('deleting a pharmacy removes its page and login', async () => {
  const wrong = await admin(`/api/superadmin/pharmacies/${shopId}`, { method: 'DELETE', body: { confirm: 'no' } });
  assert.equal(wrong.status, 400);
  const res = await admin(`/api/superadmin/pharmacies/${shopId}`, { method: 'DELETE', body: { confirm: newShop.subdomain } });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal((await anon(`/api/public/pharmacy?subdomain=${newShop.subdomain}`)).status, 404);
  assert.equal((await admin(`/api/superadmin/pharmacies/${shopId}`)).status, 404);
});

await check('logout ends the session', async () => {
  assert.equal((await admin('/api/auth/logout', { method: 'POST', body: { portal: 'superadmin' } })).status, 200);
  assert.equal((await admin('/api/auth/me?portal=superadmin')).status, 401);
});

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
