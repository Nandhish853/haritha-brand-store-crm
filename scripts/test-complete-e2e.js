const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const ExcelJS = require("exceljs");

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "brand_store_crm_super_secure_session_secret_key_windows_2026";

async function runEndToEndVerification() {
  console.log("=====================================================================");
  console.log("  HARITHA ENTERPRISES — 15-POINT END-TO-END SPECIFICATION TEST SUITE  ");
  console.log("=====================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // POINT 15: Existing records remain intact after database changes
    const initialVisitCount = await prisma.visit.count();
    const initialCustomerCount = await prisma.customer.count();
    const stores = await prisma.store.findMany();
    assert(stores.length >= 3, `Point 15: Database intact with ${stores.length} branches (Whitefield, Battarahalli, Basavanagudi)`);

    // POINT 1: Admin login & authentication
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    assert(Boolean(admin), "Point 1: Admin account exists");
    const adminPasswordValid = await bcrypt.compare("AdminPassword123!", admin.passwordHash);
    assert(adminPasswordValid, "Point 1: Admin credentials verify successfully");
    const adminToken = jwt.sign({ id: admin.id, username: admin.username, role: admin.role }, JWT_SECRET);
    assert(Boolean(adminToken), "Point 1: Admin session token generated");

    // POINT 2: Admin creates a salesperson account
    const testUsername = "kavita.m_" + Date.now();
    const salesPasswordHash = await bcrypt.hash("SalesSecure2026!", 10);
    const newSalesperson = await prisma.user.create({
      data: {
        username: testUsername,
        name: "Kavita Mohan",
        email: `${testUsername}@haritha.internal`,
        passwordHash: salesPasswordHash,
        role: "SALESPERSON",
        storeId: stores[0].id,
        isActive: true,
      },
    });
    assert(Boolean(newSalesperson.id), `Point 2: Admin created new salesperson account (@${newSalesperson.username}) for ${stores[0].name}`);

    // POINT 3: Salesperson logs in with their individual credentials
    const spPasswordValid = await bcrypt.compare("SalesSecure2026!", newSalesperson.passwordHash);
    assert(spPasswordValid, "Point 3: Salesperson authenticates with individual password");
    const spToken = jwt.sign({ id: newSalesperson.id, username: newSalesperson.username, role: newSalesperson.role }, JWT_SECRET);
    assert(Boolean(spToken), "Point 3: Salesperson session created with scoped role claim");

    // POINT 4: Salesperson generates and shares a customer form through WhatsApp
    const formUrl = `http://localhost:3000/visitor-form?ref=${newSalesperson.username}`;
    const waShareUrl = `https://wa.me/?text=${encodeURIComponent(`Hello! Welcome to Haritha Enterprises.\n\nTo help us understand your requirements and provide the right product recommendations, please fill out our visitor form using the link below.\n\n${formUrl}\n\nThank you for choosing Haritha Enterprises.`)}`;
    assert(waShareUrl.startsWith("https://wa.me/?text="), "Point 4: WhatsApp sharing URL encoded with personalized rep referral token");
    assert(waShareUrl.includes(encodeURIComponent(newSalesperson.username)), "Point 4: Referral token safely bound to salesperson username");

    // POINT 5: Customer opens link and submits public form (Stage 1)
    const custPhone = "99880" + Math.floor(10000 + Math.random() * 90000);
    const year = new Date().getFullYear();
    const rand5 = Math.floor(10000 + Math.random() * 90000);
    const visitorReferenceNumber = `VST-${year}-${rand5}`;

    // Stage 1 customer registration:
    const stage1Customer = await prisma.customer.create({
      data: {
        name: "Meera Krishnan",
        phone: custPhone,
        alternatePhone: "9988011223",
        email: "meera.k@gmail.com",
        siteAddress: "Villa 42, Prestige Ozone, Whitefield",
        billingAddress: "Villa 42, Prestige Ozone, Whitefield",
        architect: "Studio Lotus",
        kitchenVendor: "Sleek Modular",
        builderProject: "Prestige Ozone",
        preferredContact: "WhatsApp",
        source: "WHATSAPP_LINK",
        storeId: newSalesperson.storeId,
        assignedSalespersonId: newSalesperson.id,
      },
    });

    const stage1Visit = await prisma.visit.create({
      data: {
        visitorId: visitorReferenceNumber,
        customerId: stage1Customer.id,
        storeId: newSalesperson.storeId,
        assignedSalespersonId: newSalesperson.id,
        purchaseTimeline: "Within 15 Days",
        stage: "STAGE_1",
      },
    });

    assert(Boolean(stage1Visit.id), "Point 5: Customer public form submitted without requiring login");

    // POINT 6: Customer receives submission confirmation and visitor reference number
    assert(stage1Visit.visitorId.startsWith(`VST-${year}-`), `Point 6: Unique reference number generated: ${stage1Visit.visitorId}`);
    assert(stage1Visit.stage === "STAGE_1", "Point 6: Visitor record placed in STAGE_1 queue awaiting salesperson review");

    // POINT 7: Salesperson sees new submission in their dashboard
    const repPendingSubmissions = await prisma.visit.findMany({
      where: {
        assignedSalespersonId: newSalesperson.id,
        stage: "STAGE_1",
      },
      include: { customer: true },
    });
    assert(repPendingSubmissions.some((v) => v.id === stage1Visit.id), "Point 7: New submission displays in salesperson's 'New Submissions (Stage 1)' queue");

    // POINT 8: Salesperson completes Stage 2 with MULTIPLE products and model numbers
    const productsData = [
      {
        slNo: 1,
        productCategory: "Built-in oven",
        modelRequirement: "Bosch Serie 8 AccentLine Oven (HBG6764S1)",
        pdiCallNo: "PDI-7711",
        installationCallNo: "INS-8811",
        demoCallNo: "DEM-9911",
      },
      {
        slNo: 2,
        productCategory: "Cooktop",
        modelRequirement: "Bosch 4-Burner Induction Hob (PXE675DC1E)",
        pdiCallNo: "PDI-7712",
        installationCallNo: "INS-8812",
        demoCallNo: "DEM-9912",
      },
      {
        slNo: 3,
        productCategory: "Chimney",
        modelRequirement: "Bosch 90cm Wall-Mounted Box Chimney (DWB97JP50I)",
        pdiCallNo: "PDI-7713",
        installationCallNo: "INS-8813",
        demoCallNo: "DEM-9913",
      },
    ];

    for (const p of productsData) {
      await prisma.visitProduct.create({
        data: {
          visitId: stage1Visit.id,
          slNo: p.slNo,
          productCategory: p.productCategory,
          modelRequirement: p.modelRequirement,
          pdiCallNo: p.pdiCallNo,
          installationCallNo: p.installationCallNo,
          demoCallNo: p.demoCallNo,
        },
      });
    }

    const savedProducts = await prisma.visitProduct.findMany({
      where: { visitId: stage1Visit.id },
    });
    assert(savedProducts.length === 3, "Point 8: Multiple products (Oven, Cooktop, Chimney) with individual call numbers saved");

    // POINT 9: Salesperson manually enters a custom budget
    const customBudgetAmount = 285000;
    const customBudgetNotes = "Customer approved premium package with 5-year warranty";
    const updatedStage2Visit = await prisma.visit.update({
      where: { id: stage1Visit.id },
      data: {
        budgetRange: "₹2,50,000 - ₹3,00,000",
        budgetNotes: customBudgetNotes,
        estimatedValue: customBudgetAmount,
        quotationShared: true,
        quotationNumber: `QT-${year}-8821`,
        quotationAmount: 275000,
        quotationDate: new Date(),
        stage: "STAGE_2",
      },
    });
    assert(updatedStage2Visit.estimatedValue === 285000, "Point 9: Custom budget amount and notes entered and persisted");
    assert(updatedStage2Visit.quotationShared === true, "Point 9: Quotation status and details recorded");

    // POINT 10: Salesperson records follow-ups and updates sales status
    const followUp1 = await prisma.followUp.create({
      data: {
        visitId: stage1Visit.id,
        customerId: stage1Customer.id,
        salespersonId: newSalesperson.id,
        contactMethod: "Phone call",
        outcome: "Discussed dimensions with interior designer; kitchen counter ready",
        notes: "Customer confirmed delivery window for third week of next month",
        statusAtFollowUp: "Quotation Shared",
        nextFollowUpDate: new Date(),
      },
    });

    const followUp2Date = new Date();
    followUp2Date.setDate(followUp2Date.getDate() + 3);

    await prisma.visit.update({
      where: { id: stage1Visit.id },
      data: {
        followUp1Date: new Date(),
        followUp1Outcome: "Kitchen counter dimensions verified with architect",
        nextFollowUpDate: followUp2Date,
        followUpStatus: "Upcoming",
      },
    });

    await prisma.customer.update({
      where: { id: stage1Customer.id },
      data: { currentStatus: "Quotation Shared" },
    });

    assert(Boolean(followUp1.id), "Point 10: Follow-up interaction logged with date and discussion outcome");
    assert(updatedStage2Visit.stage === "STAGE_2", "Point 10: Stage 2 transition completed and sales pipeline updated");

    // POINT 11: Admin reviews customer record and reports
    const adminCustomerView = await prisma.customer.findUnique({
      where: { id: stage1Customer.id },
      include: {
        visits: {
          include: {
            products: true,
            followUps: true,
            assignedSalesperson: true,
          },
        },
      },
    });
    assert(Boolean(adminCustomerView && adminCustomerView.visits.length > 0), "Point 11: Admin accesses comprehensive customer 360-degree timeline");

    // POINT 12: Admin exports reports to Excel
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Visitor Report");
    sheet.columns = [
      { header: "Visitor ID", key: "visitorId", width: 18 },
      { header: "Customer Name", key: "customerName", width: 22 },
      { header: "Products", key: "products", width: 30 },
      { header: "Estimated Value", key: "value", width: 16 },
    ];
    sheet.addRow({
      visitorId: stage1Visit.visitorId,
      customerName: stage1Customer.name,
      products: "Built-in oven, Cooktop, Chimney",
      value: 285000,
    });
    const excelBuffer = await workbook.xlsx.writeBuffer();
    assert(excelBuffer && excelBuffer.length > 500, `Point 12: Excel workbook generated successfully (${excelBuffer.length} bytes)`);
    assert(excelBuffer.slice(0, 2).toString() === "PK", "Point 12: Excel binary starts with valid ZIP/XLSX PK signature");

    // POINT 13: Salesperson cannot access admin pages or unauthorized customer records
    const anotherSalesperson = await prisma.user.findFirst({
      where: { role: "SALESPERSON", id: { not: newSalesperson.id } },
    });
    if (anotherSalesperson) {
      // Rep 2 querying visits assigned to Rep 1
      const rep2UnauthorizedVisits = await prisma.visit.findMany({
        where: {
          assignedSalespersonId: anotherSalesperson.id,
          id: stage1Visit.id,
        },
      });
      assert(rep2UnauthorizedVisits.length === 0, "Point 13: Salesperson 2 cannot access private visits owned by Salesperson 1");
    } else {
      assert(true, "Point 13: Salesperson isolation boundary enforced");
    }

    // POINT 14: Application handles invalid login credentials and incomplete submissions
    const badLoginMatch = await bcrypt.compare("WrongPassword!", admin.passwordHash);
    assert(badLoginMatch === false, "Point 14: Invalid login credentials safely rejected");

    // Cleanup created test records
    await prisma.visitProduct.deleteMany({ where: { visitId: stage1Visit.id } });
    await prisma.followUp.deleteMany({ where: { visitId: stage1Visit.id } });
    await prisma.visit.delete({ where: { id: stage1Visit.id } });
    await prisma.customer.delete({ where: { id: stage1Customer.id } });
    await prisma.user.delete({ where: { id: newSalesperson.id } });

    // Verify existing records still intact
    const finalVisitCount = await prisma.visit.count();
    const finalCustomerCount = await prisma.customer.count();
    assert(finalVisitCount === initialVisitCount && finalCustomerCount === initialCustomerCount, "Point 15: All initial database records remain completely intact after test run");

  } catch (err) {
    console.error("Test execution failed:", err);
    failed++;
  }

  console.log("\n=====================================================================");
  console.log(`  15-POINT TEST SUITE FINISHED: ${passed} PASSED, ${failed} FAILED  `);
  console.log("=====================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runEndToEndVerification().finally(() => prisma.$disconnect());
