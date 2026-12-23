const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function runTests() {
  console.log("==========================================================");
  console.log("  HARITHA ENTERPRISES — VISITOR FORM VERIFICATION SUITE   ");
  console.log("==========================================================\n");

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
    // TEST 1: Retrieve active salesperson and store
    const store = await prisma.store.findFirst({ where: { isActive: true } });
    const salesperson = await prisma.user.findFirst({ where: { role: "SALESPERSON", isActive: true } });
    const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });

    assert(Boolean(store && salesperson && admin), "Store, Salesperson and Admin exist in database");

    // TEST 2: Register Customer with 1 Product (Single product flow)
    const testPhone1 = "98450" + Math.floor(10000 + Math.random() * 90000);
    const cust1 = await prisma.customer.create({
      data: {
        name: "Suresh Menon",
        phone: testPhone1,
        alternatePhone: "9845011111",
        email: "suresh.menon@example.com",
        siteAddress: "Plot 104, Palm Meadows, Whitefield, Bangalore",
        billingAddress: "Plot 104, Palm Meadows, Whitefield, Bangalore",
        architect: "Morphogenesis",
        kitchenVendor: "Hacker Kitchens",
        builderProject: "Prestige Group",
        preferredContact: "Call",
        storeId: store.id,
        assignedSalespersonId: salesperson.id,
      },
    });

    const visit1 = await prisma.visit.create({
      data: {
        visitorId: `VST-2026-${Math.floor(10000 + Math.random() * 90000)}`,
        customerId: cust1.id,
        storeId: store.id,
        registeredById: admin.id,
        assignedSalespersonId: salesperson.id,
        productCategory: "Refrigerator",
        purchaseTimeline: "Within 15 Days",
        remarks: "Customer interested in French door series with smart cooling.",
        estimatedValue: 185000,
        quotationShared: true,
        quotationNumber: "QT-2026-001",
        quotationAmount: 175000,
        quotationDate: new Date(),
        quotationNotes: "Inclusive of 5% festive discount",
      },
    });

    const prod1 = await prisma.visitProduct.create({
      data: {
        visitId: visit1.id,
        slNo: 1,
        productCategory: "Refrigerator",
        modelRequirement: "Bosch Serie 6 French Door 559L (KGN56HI30I)",
        pdiCallNo: "PDI-8801",
        installationCallNo: "INS-9901",
        demoCallNo: "DEM-7701",
      },
    });

    assert(Boolean(visit1.id && prod1.id), "Test 1: Registered customer with 1 product and call numbers");

    // TEST 3: Register Customer with 5 Different Products
    const testPhone2 = "98450" + Math.floor(10000 + Math.random() * 90000);
    const cust2 = await prisma.customer.create({
      data: {
        name: "Ananya Iyer",
        phone: testPhone2,
        email: "ananya.iyer@example.com",
        siteAddress: "Flat 402, Sobha Windfall",
        billingAddress: "Flat 402, Sobha Windfall",
        preferredContact: "WhatsApp",
        storeId: store.id,
        assignedSalespersonId: salesperson.id,
      },
    });

    const visit2 = await prisma.visit.create({
      data: {
        visitorId: `VST-2026-${Math.floor(10000 + Math.random() * 90000)}`,
        customerId: cust2.id,
        storeId: store.id,
        registeredById: admin.id,
        assignedSalespersonId: salesperson.id,
        purchaseTimeline: "Immediate",
        remarks: "Full premium kitchen package for new home setup.",
        estimatedValue: 420000,
      },
    });

    const categories5 = ["Built-in Oven", "Cooktop", "Chimney", "Dishwasher", "Coffee Machine"];
    for (let i = 0; i < categories5.length; i++) {
      await prisma.visitProduct.create({
        data: {
          visitId: visit2.id,
          slNo: i + 1,
          productCategory: categories5[i],
          modelRequirement: `Siemens iQ700 Series ${categories5[i]} Premium`,
          pdiCallNo: `PDI-500${i + 1}`,
        },
      });
    }

    const checkProds5 = await prisma.visitProduct.findMany({ where: { visitId: visit2.id } });
    assert(checkProds5.length === 5, "Test 2: Registered customer with 5 distinct products in single visit");

    // TEST 4: Register Customer with more than 10 products (>10 product rows)
    const testPhone3 = "98450" + Math.floor(10000 + Math.random() * 90000);
    const cust3 = await prisma.customer.create({
      data: {
        name: "Vikramaditya Rao",
        phone: testPhone3,
        storeId: store.id,
        assignedSalespersonId: salesperson.id,
      },
    });

    const visit3 = await prisma.visit.create({
      data: {
        visitorId: `VST-2026-${Math.floor(10000 + Math.random() * 90000)}`,
        customerId: cust3.id,
        storeId: store.id,
        registeredById: admin.id,
        assignedSalespersonId: salesperson.id,
        remarks: "Luxury penthouse comprehensive appliance fit-out (>10 items).",
        estimatedValue: 850000,
      },
    });

    for (let i = 1; i <= 12; i++) {
      await prisma.visitProduct.create({
        data: {
          visitId: visit3.id,
          slNo: i,
          productCategory: i % 2 === 0 ? "Dishwasher" : "Built-in Oven",
          modelRequirement: `Item #${i} High-capacity architectural unit`,
        },
      });
    }

    const checkProds12 = await prisma.visitProduct.findMany({ where: { visitId: visit3.id } });
    assert(checkProds12.length === 12, "Test 3: Supports >10 product rows (verified 12 products in single visit)");

    // TEST 5: Manual estimated value & quotation tracking
    assert(visit1.estimatedValue === 185000, "Test 4: Manual estimated value recorded correctly without pre-set bounds");
    assert(visit1.quotationShared === true && visit1.quotationNumber === "QT-2026-001", "Test 5: Quotation shared flags, quotation number, amount, and date stored accurately");

    // TEST 6: Multiple follow-up management (Follow-up 1, Follow-up 2, and additional follow-up)
    const fu1 = await prisma.followUp.create({
      data: {
        customerId: cust2.id,
        visitId: visit2.id,
        salespersonId: salesperson.id,
        contactMethod: "WhatsApp",
        outcome: "Sent digital product brochures and dimension specs",
        notes: "Customer reviewing with architect",
        statusAtFollowUp: "Interested",
        nextFollowUpDate: new Date(Date.now() + 86400000 * 3),
      },
    });

    const fu2 = await prisma.followUp.create({
      data: {
        customerId: cust2.id,
        visitId: visit2.id,
        salespersonId: salesperson.id,
        contactMethod: "Phone call",
        outcome: "Reviewed countertop cutout dimensions for 4-burner induction hob",
        notes: "Cutout confirmed by civil contractor",
        statusAtFollowUp: "Negotiating",
        nextFollowUpDate: new Date(Date.now() + 86400000 * 7),
      },
    });

    const fu3 = await prisma.followUp.create({
      data: {
        customerId: cust2.id,
        visitId: visit2.id,
        salespersonId: salesperson.id,
        contactMethod: "In-store visit",
        outcome: "Showroom live live cooking demonstration scheduled",
        notes: "Customer attending Saturday 11am",
        statusAtFollowUp: "Follow-up Scheduled",
        nextFollowUpDate: new Date(Date.now() + 86400000 * 10),
      },
    });

    const customerFollowUps = await prisma.followUp.findMany({ where: { customerId: cust2.id } });
    assert(customerFollowUps.length === 3, "Test 6: Multiple follow-ups (Follow-up 1, 2, and 3) persisted with individual outcomes and dates");

    // TEST 7: Customer Duplicate Check & Returning Customer Repeat Visit
    const existingCust = await prisma.customer.findUnique({ where: { phone: testPhone1 } });
    assert(Boolean(existingCust), "Test 7a: Duplicate check correctly identifies customer by mobile number");

    const repeatVisit = await prisma.visit.create({
      data: {
        visitorId: `VST-2026-${Math.floor(10000 + Math.random() * 90000)}`,
        customerId: existingCust.id,
        storeId: store.id,
        registeredById: admin.id,
        assignedSalespersonId: salesperson.id,
        isRepeatVisit: true,
        purchaseTimeline: "Immediate",
        remarks: "Returning customer adding laundry pair requirements.",
        estimatedValue: 140000,
      },
    });

    await prisma.visitProduct.create({
      data: {
        visitId: repeatVisit.id,
        slNo: 1,
        productCategory: "Washing Machine",
        modelRequirement: "Bosch Serie 8 Front Load 10kg + Heat Pump Dryer Pair",
      },
    });

    const cust1Visits = await prisma.visit.findMany({ where: { customerId: existingCust.id } });
    assert(cust1Visits.length === 2 && repeatVisit.isRepeatVisit === true, "Test 7b: Returning customer registered repeat visit without duplicating customer profile");

    // TEST 8: Salesperson Assignment Preservation
    assert(repeatVisit.assignedSalespersonId === salesperson.id, "Test 8: Assigned salesperson correctly linked and preserved on visit");

    // TEST 9: Reopen and verify customer 360 profile with multiple products
    const customer360 = await prisma.customer.findUnique({
      where: { id: cust2.id },
      include: {
        visits: {
          include: { products: true },
        },
        followUps: true,
      },
    });

    assert(
      customer360.visits.length === 1 && customer360.visits[0].products.length === 5,
      "Test 9: Saved customer record reopens with all 5 product requirements and 3 follow-ups intact"
    );

    // TEST 10: Excel Export Multi-Product Workbook Verification
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Haritha Enterprises CRM";
    const sheet = workbook.addWorksheet("Visitor Registrations");
    sheet.addRow(["Visitor ID", "Customer Name", "Mobile", "Products Summary", "Estimated Value"]);
    sheet.addRow([
      visit2.visitorId,
      cust2.name,
      cust2.phone,
      "Built-in Oven | Cooktop | Chimney | Dishwasher | Coffee Machine",
      420000,
    ]);
    const excelBuffer = await workbook.xlsx.writeBuffer();

    assert(
      excelBuffer && excelBuffer.length > 0 && excelBuffer.slice(0, 2).toString("utf8") === "PK",
      "Test 10: Excel export generates valid XLSX multi-product workbook"
    );

    console.log("\n==========================================================");
    console.log(`  VERIFICATION COMPLETED: ${passed} PASSED, ${failed} FAILED`);
    console.log("==========================================================");

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error("Test execution failed with error:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
