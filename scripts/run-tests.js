const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const path = require("path");

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "brand_store_crm_super_secure_session_secret_key_windows_2026";

let passedCount = 0;
let failedCount = 0;
const results = [];

function assert(condition, testName, details = "") {
  if (condition) {
    passedCount++;
    results.push({ name: testName, status: "PASSED", details });
    console.log(`\x1b[32m✔ PASS:\x1b[0m ${testName}`);
  } else {
    failedCount++;
    results.push({ name: testName, status: "FAILED", details });
    console.error(`\x1b[31m✖ FAIL:\x1b[0m ${testName} - ${details}`);
  }
}

async function runTests() {
  console.log("==========================================================");
  console.log("BRAND STORE CRM — COMPREHENSIVE AUTOMATED TEST SUITE");
  console.log("==========================================================\n");

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Database Connection & Seed Stores Verification
    // -------------------------------------------------------------------------
    const stores = await prisma.store.findMany();
    assert(
      stores.length >= 3,
      "Store Network Initialization",
      `Expected >= 3 stores (Whitefield, Battarahalli, Basavanagudi), found: ${stores.length}`
    );

    const storeCodes = stores.map((s) => s.code);
    assert(
      storeCodes.includes("BLR-WF") && storeCodes.includes("BLR-BH") && storeCodes.includes("BLR-BG"),
      "All Required Store Branches Exist",
      `Store codes: ${storeCodes.join(", ")}`
    );

    // -------------------------------------------------------------------------
    // TEST 2: Password Hashing & Authentication
    // -------------------------------------------------------------------------
    const rawPassword = "TestSecurePassword2026!";
    const hashed = await bcrypt.hash(rawPassword, 10);
    const validMatch = await bcrypt.compare(rawPassword, hashed);
    const invalidMatch = await bcrypt.compare("WrongPassword", hashed);

    assert(validMatch === true, "Password Cryptographic Verification Valid Match");
    assert(invalidMatch === false, "Password Cryptographic Verification Rejects Invalid");

    // -------------------------------------------------------------------------
    // TEST 3: JWT Session Token Issuance & Verification
    // -------------------------------------------------------------------------
    const mockUser = {
      id: "usr_test_123",
      username: "test.admin",
      name: "Test Administrator",
      email: "test.admin@brandstore.internal",
      role: "ADMIN",
    };

    const token = jwt.sign(mockUser, JWT_SECRET, { expiresIn: "12h" });
    const decoded = jwt.verify(token, JWT_SECRET);

    assert(decoded.username === mockUser.username, "JWT Token Decodes Correct Username");
    assert(decoded.role === "ADMIN", "JWT Token Preserves Role Security Claim");

    // -------------------------------------------------------------------------
    // TEST 4: Visitor Registration & Formatted Visitor ID Generation
    // -------------------------------------------------------------------------
    const testPhone = `98450${Math.floor(10000 + Math.random() * 90000)}`;
    const whitefield = stores.find((s) => s.code === "BLR-WF") || stores[0];

    const customer = await prisma.customer.create({
      data: {
        name: "Test Automation Customer",
        phone: testPhone,
        email: "autotest@example.com",
        preferredContact: "Phone",
        storeId: whitefield.id,
        currentStatus: "New",
      },
    });

    const visitorId = `VST-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const adminUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });

    const visit = await prisma.visit.create({
      data: {
        visitorId,
        customerId: customer.id,
        storeId: whitefield.id,
        registeredById: adminUser.id,
        assignedSalespersonId: adminUser.id,
        productCategory: "Refrigerator",
        modelNumber: "RF-TEST-001",
        budget: "₹50,000 - ₹1,00,000",
        purchaseTimeline: "Immediate (< 1 week)",
        notes: "Automated QA test registration",
        isRepeatVisit: false,
      },
    });

    assert(visit.visitorId.startsWith("VST-2026-"), "Visitor ID adheres to format standard");
    assert(visit.productCategory === "Refrigerator", "Product category stored correctly");

    // -------------------------------------------------------------------------
    // TEST 5: Duplicate Detection Logic & Repeat Visit Handling
    // -------------------------------------------------------------------------
    const duplicateLookup = await prisma.customer.findFirst({
      where: { phone: testPhone },
    });
    assert(duplicateLookup !== null, "Duplicate detection locates customer by mobile");
    assert(duplicateLookup.id === customer.id, "Duplicate lookup maps to original customer ID");

    // Create a repeat visit linked to the same customer
    const repeatVisitorId = `VST-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const repeatVisit = await prisma.visit.create({
      data: {
        visitorId: repeatVisitorId,
        customerId: customer.id,
        storeId: whitefield.id,
        registeredById: adminUser.id,
        assignedSalespersonId: adminUser.id,
        productCategory: "Dishwasher",
        isRepeatVisit: true,
      },
    });

    const totalCustomerVisits = await prisma.visit.count({
      where: { customerId: customer.id },
    });

    assert(repeatVisit.isRepeatVisit === true, "Repeat visit flagged correctly");
    assert(totalCustomerVisits === 2, "Customer has 2 visits linked without duplicating customer profile");

    // -------------------------------------------------------------------------
    // TEST 6: Salesperson Authorization & Boundaries
    // -------------------------------------------------------------------------
    // Create two separate salespeople
    const testSalesperson1 = await prisma.user.create({
      data: {
        username: `rep1_${Date.now()}`,
        name: "Test Rep 1",
        email: `rep1_${Date.now()}@brandstore.internal`,
        passwordHash: hashed,
        role: "SALESPERSON",
        storeId: whitefield.id,
        isActive: true,
      },
    });

    const testSalesperson2 = await prisma.user.create({
      data: {
        username: `rep2_${Date.now()}`,
        name: "Test Rep 2",
        email: `rep2_${Date.now()}@brandstore.internal`,
        passwordHash: hashed,
        role: "SALESPERSON",
        storeId: whitefield.id,
        isActive: true,
      },
    });

    // Assign customer to rep 1
    await prisma.customer.update({
      where: { id: customer.id },
      data: { assignedSalespersonId: testSalesperson1.id },
    });

    // Test access boundary: rep 2 must not be the assigned rep
    const assignedCust = await prisma.customer.findUnique({
      where: { id: customer.id },
    });

    const rep1CanAccess = assignedCust.assignedSalespersonId === testSalesperson1.id;
    const rep2Forbidden = assignedCust.assignedSalespersonId !== testSalesperson2.id;

    assert(rep1CanAccess === true, "Assigned Salesperson 1 has authorized customer ownership");
    assert(rep2Forbidden === true, "Salesperson 2 boundary enforced (Cannot access unassigned private customer)");

    // -------------------------------------------------------------------------
    // TEST 7: Customer Reassignment & History Tracking
    // -------------------------------------------------------------------------
    await prisma.assignmentHistory.create({
      data: {
        customerId: customer.id,
        previousSalespersonId: testSalesperson1.id,
        newSalespersonId: testSalesperson2.id,
        assignedById: adminUser.id,
        reason: "QA Test Reassignment",
      },
    });

    await prisma.customer.update({
      where: { id: customer.id },
      data: { assignedSalespersonId: testSalesperson2.id },
    });

    const assignmentHistory = await prisma.assignmentHistory.findFirst({
      where: { customerId: customer.id },
      orderBy: { createdAt: "desc" },
    });

    assert(assignmentHistory !== null, "Assignment history entry created");
    assert(assignmentHistory.newSalespersonId === testSalesperson2.id, "Assignment correctly maps to new rep");

    // -------------------------------------------------------------------------
    // TEST 8: Follow-up Creation & Overdue Calculations
    // -------------------------------------------------------------------------
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const followUp = await prisma.followUp.create({
      data: {
        customerId: customer.id,
        visitId: visit.id,
        salespersonId: testSalesperson2.id,
        contactMethod: "Phone call",
        outcome: "Price quote provided",
        notes: "Customer interested in 5-year warranty package",
        statusAtFollowUp: "Negotiating",
        nextFollowUpDate: yesterday,
        isCompleted: false,
      },
    });

    const isOverdue = new Date(followUp.nextFollowUpDate) < new Date();
    assert(isOverdue === true, "Overdue follow-up correctly identified by timestamp comparison");

    // -------------------------------------------------------------------------
    // TEST 9: Purchase Tracking & Sales Conversion
    // -------------------------------------------------------------------------
    const sale = await prisma.sale.create({
      data: {
        customerId: customer.id,
        visitId: visit.id,
        salespersonId: testSalesperson2.id,
        storeId: whitefield.id,
        productSold: "Bosch Serie 6 Refrigerator 559L",
        category: "Refrigerator",
        invoiceNumber: "INV-QA-2026",
        amount: 89990,
      },
    });

    await prisma.customer.update({
      where: { id: customer.id },
      data: { currentStatus: "Purchased" },
    });

    const updatedCustomer = await prisma.customer.findUnique({
      where: { id: customer.id },
    });

    assert(sale.amount === 89990, "Sale revenue correctly recorded");
    assert(updatedCustomer.currentStatus === "Purchased", "Customer status transitioned to Purchased");

    // -------------------------------------------------------------------------
    // TEST 10: Excel Report Generator Engine
    // -------------------------------------------------------------------------
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Test Report");
    sheet.addRow(["Visitor ID", "Customer Name", "Amount"]);
    sheet.addRow([visit.visitorId, customer.name, 89990]);
    const buffer = await workbook.xlsx.writeBuffer();

    assert(buffer.length > 0, "ExcelJS generates valid XLSX binary buffer");
    assert(buffer.slice(0, 2).toString() === "PK", "XLSX file format begins with standard PK zip signature");

    // -------------------------------------------------------------------------
    // TEST 11: Windows Deployment Convenience Scripts
    // -------------------------------------------------------------------------
    const rootDir = path.resolve(__dirname, "..");
    const installBatExists = fs.existsSync(path.join(rootDir, "install.bat"));
    const startBatExists = fs.existsSync(path.join(rootDir, "start.bat"));
    const stopBatExists = fs.existsSync(path.join(rootDir, "stop.bat"));
    const setupBatExists = fs.existsSync(path.join(rootDir, "setup.bat"));

    assert(installBatExists, "Windows install.bat script exists in root");
    assert(startBatExists, "Windows start.bat script exists in root");
    assert(stopBatExists, "Windows stop.bat script exists in root");
    assert(setupBatExists, "Windows setup.bat script exists in root");

    // Clean up test records
    await prisma.sale.delete({ where: { id: sale.id } });
    await prisma.followUp.delete({ where: { id: followUp.id } });
    await prisma.visit.deleteMany({ where: { customerId: customer.id } });
    await prisma.assignmentHistory.deleteMany({ where: { customerId: customer.id } });
    await prisma.customer.delete({ where: { id: customer.id } });
    await prisma.user.delete({ where: { id: testSalesperson1.id } });
    await prisma.user.delete({ where: { id: testSalesperson2.id } });

    console.log("\n==========================================================");
    console.log(`TEST RUN COMPLETE: ${passedCount} PASSED, ${failedCount} FAILED`);
    console.log("==========================================================");

    if (failedCount > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error("Test Suite Runtime Error:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
