/**
 * Quick smoke test for gateway proxy + RBAC
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const BASE = 'http://localhost:3000/api';

async function req(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function login(email, password) {
  const r = await req('POST', '/auth/login', { email, password });
  return r.data?.data?.accessToken;
}

async function main() {
  console.log('Smoke test against', BASE);

  const admin = await login('admin@tzw.ltd', 'Admin@123');
  const user = await login('user@tzw.ltd', 'User@1234');
  if (!admin || !user) {
    console.error('Login failed — run npm run seed and ensure services are up');
    process.exit(1);
  }

  const tests = [
    ['GET /inspections (admin)', () => req('GET', '/inspections?page=1', null, admin), 200],
    ['GET /inspections (user)', () => req('GET', '/inspections?page=1', null, user), 200],
    ['GET /reports/inventory (user forbidden)', () => req('GET', '/reports/inventory', null, user), 403],
    ['GET /reports/inventory (admin)', () => req('GET', '/reports/inventory', null, admin), 200],
    ['GET /extinguishers paginated', () => req('GET', '/extinguishers?page=1&search=FE', null, admin), 200],
    ['POST /extinguishers (user forbidden)', () =>
      req('POST', '/extinguishers', { serialNumber: 'X', location: 'X', type: 'CO2', size: '5 lb', installationDate: '2024-01-01', expiryDate: '2026-01-01' }, user), 403],
  ];

  let failed = 0;
  for (const [name, fn, expect] of tests) {
    const { status } = await fn();
    const ok = status === expect;
    console.log(`${ok ? '✓' : '✗'} ${name} — ${status} (expected ${expect})`);
    if (!ok) failed++;
  }

  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
