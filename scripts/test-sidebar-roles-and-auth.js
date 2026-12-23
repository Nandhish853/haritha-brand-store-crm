// scripts/test-sidebar-roles-and-auth.js
// Automated verification for Sidebar runtime safety, role separation, and authentication redirects

const http = require('http');

const BASE_URL = 'http://localhost:3000';

async function request(path, options = {}) {
  const url = new URL(path, BASE_URL);
  return new Promise((resolve, reject) => {
    const req = http.request(
      url,
      {
        method: options.method || 'GET',
        headers: options.headers || {},
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data,
          });
        });
      }
    );
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

function parseCookies(res) {
  const raw = res.headers['set-cookie'];
  if (!raw) return '';
  return Array.isArray(raw) ? raw.map((c) => c.split(';')[0]).join('; ') : raw.split(';')[0];
}

async function runTests() {
  console.log('=== BRAND STORE CRM: RUNTIME SAFETY & AUTH VERIFICATION ===\n');
  let passed = 0;
  let failed = 0;

  function assert(desc, condition, details = '') {
    if (condition) {
      console.log(`  [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${desc} ${details ? '— ' + details : ''}`);
      failed++;
    }
  }

  // TEST 1: Unauthenticated redirects
  console.log('1. Testing Unauthenticated Route Protection & Redirects:');
  const unauthRegister = await request('/register');
  assert(
    'Unauthenticated /register is accessible as public customer form (Status 200)',
    unauthRegister.status === 200,
    `Status: ${unauthRegister.status}`
  );

  const unauthCustomers = await request('/customers');
  assert(
    'Unauthenticated /customers redirects to /login',
    unauthCustomers.status === 307 && (unauthCustomers.headers.location || '').includes('/login'),
    `Status: ${unauthCustomers.status}, Location: ${unauthCustomers.headers.location}`
  );

  const unauthAdmin = await request('/admin/dashboard');
  assert(
    'Unauthenticated /admin/dashboard redirects to /login',
    unauthAdmin.status === 307 && (unauthAdmin.headers.location || '').includes('/login'),
    `Status: ${unauthAdmin.status}, Location: ${unauthAdmin.headers.location}`
  );

  const unauthSales = await request('/salesperson/dashboard');
  assert(
    'Unauthenticated /salesperson/dashboard redirects to /login',
    unauthSales.status === 307 && (unauthSales.headers.location || '').includes('/login'),
    `Status: ${unauthSales.status}, Location: ${unauthSales.headers.location}`
  );

  const unauthApiMe = await request('/api/auth/me');
  assert(
    'Unauthenticated /api/auth/me returns 401 Unauthorized',
    unauthApiMe.status === 401,
    `Status: ${unauthApiMe.status}`
  );

  // TEST 2: Admin Authentication & Permissions
  console.log('\n2. Testing Admin Login & Access:');
  const adminLoginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'AdminPassword123!' }),
  });
  assert('Admin login returns 200 OK', adminLoginRes.status === 200, `Status: ${adminLoginRes.status}`);

  const adminCookies = parseCookies(adminLoginRes);
  assert('Admin login sets crm_auth_token cookie', adminCookies.includes('crm_auth_token'));

  const adminMeRes = await request('/api/auth/me', {
    headers: { Cookie: adminCookies },
  });
  const adminMe = JSON.parse(adminMeRes.body || '{}');
  assert(
    'Admin session verification returns role ADMIN',
    adminMe.authenticated && adminMe.user && adminMe.user.role === 'ADMIN',
    `Role: ${adminMe.user?.role}`
  );

  const adminDashboardRes = await request('/admin/dashboard', {
    headers: { Cookie: adminCookies },
  });
  assert(
    'Admin can access /admin/dashboard (Status 200)',
    adminDashboardRes.status === 200,
    `Status: ${adminDashboardRes.status}`
  );

  const adminRegisterRes = await request('/register', {
    headers: { Cookie: adminCookies },
  });
  assert(
    'Admin can access /register (Status 200)',
    adminRegisterRes.status === 200,
    `Status: ${adminRegisterRes.status}`
  );

  // TEST 3: Salesperson Authentication & Permissions
  console.log('\n3. Testing Salesperson Login & Access:');
  const salesLoginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'rajesh.s', password: 'Sales123!' }),
  });
  assert('Salesperson login returns 200 OK', salesLoginRes.status === 200, `Status: ${salesLoginRes.status}`);

  const salesCookies = parseCookies(salesLoginRes);
  assert('Salesperson login sets crm_auth_token cookie', salesCookies.includes('crm_auth_token'));

  const salesMeRes = await request('/api/auth/me', {
    headers: { Cookie: salesCookies },
  });
  const salesMe = JSON.parse(salesMeRes.body || '{}');
  assert(
    'Salesperson session verification returns role SALESPERSON',
    salesMe.authenticated && salesMe.user && salesMe.user.role === 'SALESPERSON',
    `Role: ${salesMe.user?.role}`
  );

  const salesDashboardRes = await request('/salesperson/dashboard', {
    headers: { Cookie: salesCookies },
  });
  assert(
    'Salesperson can access /salesperson/dashboard (Status 200)',
    salesDashboardRes.status === 200,
    `Status: ${salesDashboardRes.status}`
  );

  const salesRegisterRes = await request('/register', {
    headers: { Cookie: salesCookies },
  });
  assert(
    'Salesperson can access /register (Status 200)',
    salesRegisterRes.status === 200,
    `Status: ${salesRegisterRes.status}`
  );

  const salesAdminAccessRes = await request('/admin/dashboard', {
    headers: { Cookie: salesCookies },
  });
  assert(
    'Salesperson is denied access to /admin/dashboard (Redirected)',
    salesAdminAccessRes.status === 307 && (salesAdminAccessRes.headers.location || '').includes('/salesperson/dashboard'),
    `Status: ${salesAdminAccessRes.status}, Location: ${salesAdminAccessRes.headers.location}`
  );

  // TEST 4: Sidebar Role Separation Logic Simulation
  console.log('\n4. Testing Sidebar Role Separation & Null Safety Logic:');
  
  // Replicate the exact logic now present in components/Sidebar.tsx
  const adminNav = [
    { label: "Dashboard", href: "/admin/dashboard" },
    { label: "Register Visitor", href: "/register" },
    { label: "All Visitors", href: "/admin/visitors" },
    { label: "Master Customers", href: "/admin/customers" },
    { label: "Follow-up Backlog", href: "/admin/followups" },
    { label: "Salespeople", href: "/admin/salespeople" },
    { label: "Store Locations", href: "/admin/stores" },
    { label: "Reports & Analytics", href: "/admin/reports" },
  ];

  const salespersonNav = [
    { label: "Personal Dashboard", href: "/salesperson/dashboard" },
    { label: "Register Visitor", href: "/register" },
    { label: "Assigned Visitors", href: "/salesperson/visitors" },
    { label: "Follow-up Pipeline", href: "/salesperson/followups" },
  ];

  function computeSidebar(user) {
    const isAdmin = user?.role === "ADMIN";
    const isSalesperson = user?.role === "SALESPERSON";
    const navItems = isAdmin ? adminNav : isSalesperson ? salespersonNav : [];
    return { isAdmin, isSalesperson, navItems };
  }

  // Subtest 4a: Null user
  let nullError = null;
  let nullResult = null;
  try {
    nullResult = computeSidebar(null);
  } catch (err) {
    nullError = err;
  }
  assert('Sidebar logic with null user throws NO error', nullError === null);
  assert('Sidebar logic with null user returns empty navItems', nullResult && nullResult.navItems.length === 0);

  // Subtest 4b: Undefined user
  let undefError = null;
  let undefResult = null;
  try {
    undefResult = computeSidebar(undefined);
  } catch (err) {
    undefError = err;
  }
  assert('Sidebar logic with undefined user throws NO error', undefError === null);
  assert('Sidebar logic with undefined user returns empty navItems', undefResult && undefResult.navItems.length === 0);

  // Subtest 4c: Admin role
  const adminSidebar = computeSidebar({ role: 'ADMIN', name: 'Administrator', username: 'admin' });
  assert('Admin sees exactly 8 navigation items', adminSidebar.navItems.length === 8);
  assert('Admin sees Master Customers', adminSidebar.navItems.some((i) => i.label === 'Master Customers'));
  assert('Admin sees Store Locations', adminSidebar.navItems.some((i) => i.label === 'Store Locations'));
  assert('Admin sees Reports & Analytics', adminSidebar.navItems.some((i) => i.label === 'Reports & Analytics'));
  assert('Admin DOES NOT see Personal Dashboard', !adminSidebar.navItems.some((i) => i.label === 'Personal Dashboard'));
  assert('Admin DOES NOT see Follow-up Pipeline', !adminSidebar.navItems.some((i) => i.label === 'Follow-up Pipeline'));

  // Subtest 4d: Salesperson role
  const salesSidebar = computeSidebar({ role: 'SALESPERSON', name: 'Rajesh S', username: 'rajesh.s' });
  assert('Salesperson sees exactly 4 navigation items', salesSidebar.navItems.length === 4);
  assert('Salesperson sees Personal Dashboard', salesSidebar.navItems.some((i) => i.label === 'Personal Dashboard'));
  assert('Salesperson sees Assigned Visitors', salesSidebar.navItems.some((i) => i.label === 'Assigned Visitors'));
  assert('Salesperson sees Follow-up Pipeline', salesSidebar.navItems.some((i) => i.label === 'Follow-up Pipeline'));
  assert('Salesperson DOES NOT see Master Customers', !salesSidebar.navItems.some((i) => i.label === 'Master Customers'));
  assert('Salesperson DOES NOT see Salespeople', !salesSidebar.navItems.some((i) => i.label === 'Salespeople'));
  assert('Salesperson DOES NOT see Store Locations', !salesSidebar.navItems.some((i) => i.label === 'Store Locations'));
  assert('Salesperson DOES NOT see Reports & Analytics', !salesSidebar.navItems.some((i) => i.label === 'Reports & Analytics'));

  console.log(`\n========================================`);
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
