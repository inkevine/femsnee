/**
 * Quick check that gateway + auth (and other services) are reachable.
 * Usage: npm run check:backend
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const services = [
  { name: 'api-gateway', url: `http://localhost:${process.env.GATEWAY_PORT || 3000}` },
  { name: 'auth-service', url: process.env.AUTH_SERVICE_URL || 'http://localhost:3001' },
  { name: 'user-service', url: process.env.USER_SERVICE_URL || 'http://localhost:3002' },
];

async function probe(label, baseUrl) {
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/health`);
    const body = await res.json().catch(() => ({}));
    const ok = res.ok && (body?.data?.status === 'ok' || body?.success);
    console.log(`${ok ? 'OK' : 'FAIL'}  ${label}  ${baseUrl}/health`);
    return ok;
  } catch (e) {
    console.log(`DOWN  ${label}  ${baseUrl}  (${e.cause?.code || e.message})`);
    return false;
  }
}

async function main() {
  console.log('Checking backend services...\n');
  const results = await Promise.all(services.map((s) => probe(s.name, s.url)));
  const authOk = results[1];
  if (!authOk) {
    console.log('\nLogin will fail until auth-service is running.');
    console.log('From the project root: npm run dev');
    process.exit(1);
  }
  if (!results[0]) {
    console.log('\nStart the API gateway (included in npm run dev).');
    process.exit(1);
  }
  console.log('\nBackend ready for login.');
}

main();
