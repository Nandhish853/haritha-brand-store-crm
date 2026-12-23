const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('=====================================================================');
  console.log('  HARITHA ENTERPRISES CRM — DATABASE BACKUP & CLEAN RESET SCRIPT');
  console.log('=====================================================================\n');

  // Step 1 & 2: Confirm DB file and environment
  const dbPath = path.join(__dirname, '..', 'prisma', 'dev.db');
  console.log(`[1] Database Environment: SQLite`);
  console.log(`    Active Database File: ${dbPath}`);

  if (!fs.existsSync(dbPath)) {
    console.error(`[ERROR] Database file not found at: ${dbPath}`);
    process.exit(1);
  }

  const dbStats = fs.statSync(dbPath);
  console.log(`    Database Size: ${(dbStats.size / 1024).toFixed(2)} KB`);

  // Step 3: Create dedicated backup folder and copy current database
  const backupDir = path.join(__dirname, '..', 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
    console.log(`[2] Created backup directory: ${backupDir}`);
  } else {
    console.log(`[2] Backup directory exists: ${backupDir}`);
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFileName = `dev.db.backup-${timestamp}.db`;
  const backupFilePath = path.join(backupDir, backupFileName);

  fs.copyFileSync(dbPath, backupFilePath);
  console.log(`[3] Database successfully copied to: ${backupFilePath}`);

  // Step 4: Verify backup exists and is readable
  if (!fs.existsSync(backupFilePath)) {
    throw new Error('Verification failed: Backup file does not exist after copy!');
  }
  const backupStats = fs.statSync(backupFilePath);
  if (backupStats.size === 0 || backupStats.size !== dbStats.size) {
    throw new Error(`Verification failed: Backup size mismatch (${backupStats.size} vs original ${dbStats.size})`);
  }
  console.log(`[4] Verified backup integrity: ${backupStats.size} bytes read successfully.\n`);

  // Step 5: Inspect current records before reset
  console.log('[5] Pre-Reset Table Counts:');
  const preStores = await prisma.store.count();
  const preUsers = await prisma.user.count();
  const preCustomers = await prisma.customer.count();
  const preVisits = await prisma.visit.count();
  const preProducts = await prisma.visitProduct.count();
  const preFollowUps = await prisma.followUp.count();
  const preSales = await prisma.sale.count();
  const preAuditLogs = await prisma.auditLog.count();
  const preAssignments = await prisma.assignmentHistory.count();

  console.log(`    - Stores:             ${preStores}`);
  console.log(`    - Users:              ${preUsers}`);
  console.log(`    - Customers:          ${preCustomers}`);
  console.log(`    - Visits:             ${preVisits}`);
  console.log(`    - Visit Products:     ${preProducts}`);
  console.log(`    - Follow-Ups:         ${preFollowUps}`);
  console.log(`    - Sales:              ${preSales}`);
  console.log(`    - Audit Logs:         ${preAuditLogs}`);
  console.log(`    - Assignment History: ${preAssignments}\n`);

  // Step 6: Perform Clean Reset
  console.log('[6] Cleaning demo/transactional data...');

  // Delete transactional records in correct foreign key order
  const delProducts = await prisma.visitProduct.deleteMany({});
  console.log(`    - Deleted ${delProducts.count} VisitProduct records.`);

  const delFollowUps = await prisma.followUp.deleteMany({});
  console.log(`    - Deleted ${delFollowUps.count} FollowUp records.`);

  const delSales = await prisma.sale.deleteMany({});
  console.log(`    - Deleted ${delSales.count} Sale records.`);

  const delAssignments = await prisma.assignmentHistory.deleteMany({});
  console.log(`    - Deleted ${delAssignments.count} AssignmentHistory records.`);

  const delVisits = await prisma.visit.deleteMany({});
  console.log(`    - Deleted ${delVisits.count} Visit records.`);

  const delCustomers = await prisma.customer.deleteMany({});
  console.log(`    - Deleted ${delCustomers.count} Customer records.`);

  const delAudit = await prisma.auditLog.deleteMany({});
  console.log(`    - Deleted ${delAudit.count} AuditLog records.`);

  // Remove test salesperson accounts (keep admin and baseline accounts: rajesh.s, priya.n, vikram.r, sneha.r)
  const baselineUsernames = ['admin', 'rajesh.s', 'priya.n', 'vikram.r', 'sneha.r'];
  const delTestUsers = await prisma.user.deleteMany({
    where: {
      username: {
        notIn: baselineUsernames,
      },
    },
  });
  console.log(`    - Removed ${delTestUsers.count} test/ephemeral salesperson accounts.`);

  // Step 7: Ensure baseline Stores are preserved
  console.log('\n[7] Verifying & Ensuring Baseline Stores...');
  const storeDefs = [
    {
      name: 'Whitefield',
      code: 'BLR-WF',
      address: 'ITPL Main Rd, Whitefield, Bengaluru, Karnataka 560066',
      phone: '+91 80 4123 4561',
    },
    {
      name: 'Battarahalli',
      code: 'BLR-BH',
      address: 'Old Madras Rd, Battarahalli, KR Puram, Bengaluru, Karnataka 560049',
      phone: '+91 80 4123 4562',
    },
    {
      name: 'Basavanagudi',
      code: 'BLR-BG',
      address: 'Gandhi Bazaar Main Rd, Basavanagudi, Bengaluru, Karnataka 560004',
      phone: '+91 80 4123 4563',
    },
  ];

  const storeMap = {};
  for (const s of storeDefs) {
    const store = await prisma.store.upsert({
      where: { code: s.code },
      update: { name: s.name, address: s.address, phone: s.phone, isActive: true },
      create: s,
    });
    storeMap[s.code] = store;
    console.log(`    ✓ Store: ${store.name} (${store.code}) [ID: ${store.id}]`);
  }

  // Step 8: Ensure Administrator Account
  console.log('\n[8] Verifying Master Administrator Account...');
  const adminHash = await bcrypt.hash('AdminPassword123!', 10);
  const adminUser = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      name: 'Store General Manager',
      email: 'admin@brandstore.internal',
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
      storeId: null,
    },
    create: {
      username: 'admin',
      name: 'Store General Manager',
      email: 'admin@brandstore.internal',
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
      storeId: null,
    },
  });
  console.log(`    ✓ Admin: ${adminUser.username} (${adminUser.name}) - Active`);

  // Step 9: Ensure Baseline Salespeople
  console.log('\n[9] Verifying Baseline Salesperson Accounts...');
  const salesHash = await bcrypt.hash('Sales123!', 10);
  const baselineSalespeople = [
    {
      username: 'rajesh.s',
      name: 'Rajesh Sharma',
      email: 'rajesh@brandstore.internal',
      storeCode: 'BLR-WF',
    },
    {
      username: 'priya.n',
      name: 'Priya Nair',
      email: 'priya@brandstore.internal',
      storeCode: 'BLR-WF',
    },
    {
      username: 'vikram.r',
      name: 'Vikram Reddy',
      email: 'vikram@brandstore.internal',
      storeCode: 'BLR-BH',
    },
    {
      username: 'sneha.r',
      name: 'Sneha Rao',
      email: 'sneha@brandstore.internal',
      storeCode: 'BLR-BG',
    },
  ];

  for (const sp of baselineSalespeople) {
    const user = await prisma.user.upsert({
      where: { username: sp.username },
      update: {
        name: sp.name,
        email: sp.email,
        passwordHash: salesHash,
        role: 'SALESPERSON',
        storeId: storeMap[sp.storeCode].id,
        isActive: true,
      },
      create: {
        username: sp.username,
        name: sp.name,
        email: sp.email,
        passwordHash: salesHash,
        role: 'SALESPERSON',
        storeId: storeMap[sp.storeCode].id,
        isActive: true,
      },
      include: { store: true },
    });
    console.log(`    ✓ Salesperson: ${user.username} (${user.name}) -> Store: ${user.store.name}`);
  }

  // Step 10: Post-Reset Verification
  console.log('\n[10] Post-Reset Table Counts:');
  const postStores = await prisma.store.count();
  const postUsers = await prisma.user.count();
  const postCustomers = await prisma.customer.count();
  const postVisits = await prisma.visit.count();
  const postProducts = await prisma.visitProduct.count();
  const postFollowUps = await prisma.followUp.count();
  const postSales = await prisma.sale.count();
  const postAuditLogs = await prisma.auditLog.count();
  const postAssignments = await prisma.assignmentHistory.count();

  console.log(`    - Stores:             ${postStores} (Expected: 3)`);
  console.log(`    - Users:              ${postUsers} (1 Admin + 4 Salespeople = 5)`);
  console.log(`    - Customers:          ${postCustomers} (Expected: 0)`);
  console.log(`    - Visits:             ${postVisits} (Expected: 0)`);
  console.log(`    - Visit Products:     ${postProducts} (Expected: 0)`);
  console.log(`    - Follow-Ups:         ${postFollowUps} (Expected: 0)`);
  console.log(`    - Sales:              ${postSales} (Expected: 0)`);
  console.log(`    - Audit Logs:         ${postAuditLogs} (Expected: 0)`);
  console.log(`    - Assignment History: ${postAssignments} (Expected: 0)`);

  if (postCustomers !== 0 || postVisits !== 0 || postProducts !== 0) {
    throw new Error('Post-reset verification failed: Transactional tables are not empty!');
  }

  console.log('\n=====================================================================');
  console.log('  ✔ DATABASE RESET COMPLETED SUCCESSFULLY');
  console.log(`  Backup location: ${backupFilePath}`);
  console.log('=====================================================================\n');
}

main()
  .catch((err) => {
    console.error('[FATAL] Database reset failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
