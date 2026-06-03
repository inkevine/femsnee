/**
 * API Integration Tests — TZW LTD FEMS
 * Run with: npm test (requires all services + MySQL running)
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const BASE = process.env.TEST_API_URL || 'http://localhost:3000/api';
let accessToken = '';
let extinguisherId = null;
const results = [];

async function request(method, path, body = null, auth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function assert(name, condition, detail = '') {
  results.push({ name, pass: !!condition, detail });
  const icon = condition ? '✓' : '✗';
  console.log(`  ${icon} ${name}${detail ? ` — ${detail}` : ''}`);
}

async function runTests() {
  console.log('\n=== FEMS API Tests ===\n');
  console.log(`Target: ${BASE}\n`);

  // Health
  let r = await request('GET', '/../health'.replace('/api/../', '/'), null, false);
  try {
    const health = await fetch('http://localhost:3000/health');
    const h = await health.json();
    assert('Gateway health', health.ok && h.success);
  } catch (e) {
    assert('Gateway health', false, e.message);
  }

  // Login
  r = await request('POST', '/auth/login', { email: 'admin@tzw.ltd', password: 'Admin@123' }, false);
  assert('Admin login', r.status === 200 && r.data?.data?.accessToken);
  if (r.data?.data?.accessToken) accessToken = r.data.data.accessToken;

  // Profile
  r = await request('GET', '/users/profile');
  assert('Get profile', r.status === 200 && r.data?.data?.email === 'admin@tzw.ltd');

  // List extinguishers (paginated)
  r = await request('GET', '/extinguishers?page=1&limit=10');
  assert('List extinguishers', r.status === 200 && Array.isArray(r.data?.data?.items));
  if (r.data?.data?.items?.length) extinguisherId = r.data.data.items[0].id;

  // Inspections via gateway (fixes 404 path rewrite)
  r = await request('GET', '/inspections?page=1&limit=10');
  assert('List inspections (gateway)', r.status === 200 && Array.isArray(r.data?.data?.items));

  // Create extinguisher
  const serial = `TEST-${Date.now()}`;
  r = await request('POST', '/extinguishers', {
    serialNumber: serial,
    location: 'Test Building',
    type: 'CO2',
    size: '5 lb',
    installationDate: '2024-01-01',
    expiryDate: '2026-01-01',
    status: 'active',
  });
  assert('Create extinguisher', r.status === 201);
  const newId = r.data?.data?.id;
  if (newId) extinguisherId = newId;

  // Schedule inspection
  if (extinguisherId) {
    r = await request('POST', '/inspections', {
      extinguisherId,
      inspectionDate: '2026-06-15',
      inspectionTime: '10:00',
    });
    assert('Schedule inspection', r.status === 201);
  }

  // Reports
  r = await request('GET', '/reports/inventory');
  assert('Inventory report', r.status === 200 && r.data?.data?.total !== undefined);

  r = await request('GET', '/reports/compliance');
  assert('Compliance report', r.status === 200);

  r = await request('GET', '/reports/inspections');
  assert('Inspection report', r.status === 200);

  // Registration OTP flow
  const testEmail = `test-${Date.now()}@example.com`;
  r = await request(
    'POST',
    '/users/register/send-otp',
    {
      firstName: 'Test',
      lastName: 'User',
      email: testEmail,
      password: 'Test@1234',
    },
    false
  );
  assert('Send registration OTP', r.status === 200);
  const devOtp = r.data?.data?.devOtp;
  if (devOtp) {
    r = await request(
      'POST',
      '/users/register',
      {
        firstName: 'Test',
        lastName: 'User',
        email: testEmail,
        password: 'Test@1234',
        otp: devOtp,
      },
      false
    );
    assert('Register with OTP', r.status === 201);
  }

  r = await request(
    'POST',
    '/users/register',
    {
      firstName: 'Test',
      lastName: 'User',
      email: testEmail,
      password: 'weak',
      otp: '000000',
    },
    false
  );
  assert('Weak password validation', r.status === 400 && r.data?.message);

  r = await request(
    'POST',
    '/users/register/send-otp',
    {
      firstName: 'Test',
      lastName: 'User',
      email: 'admin@tzw.ltd',
      password: 'Test@1234',
    },
    false
  );
  assert('Duplicate registration blocked', r.status === 409);

  // Summary
  const passed = results.filter((x) => x.pass).length;
  const total = results.length;
  console.log(`\n=== Results: ${passed}/${total} passed ===\n`);
  process.exit(passed === total ? 0 : 1);
}

runTests().catch((err) => {
  console.error('Test run failed:', err.message);
  process.exit(1);
});
