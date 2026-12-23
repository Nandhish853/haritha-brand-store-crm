const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const prisma = new PrismaClient();
const BASE_URL = "http://localhost:3000";
const JWT_SECRET = process.env.JWT_SECRET || "brand_store_crm_super_secure_session_secret_key_windows_2026";

async function runTests() {
  console.log("=====================================================================");
  console.log("  TEST SUITE: VISITOR FORM SALESPERSON SELECTION & PRIVACY ISOLATION ");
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
    // 0. Verify initial counts
    const initialVisitCount = await prisma.visit.count();
    const initialCustomerCount = await prisma.customer.count();

    // 1. Dropdown displays active salespeople from all supported stores
    const publicFormRes = await fetch(`${BASE_URL}/api/public/visitor-form`);
    const publicFormData = await publicFormRes.json();

    assert(publicFormRes.ok, "API: /api/public/visitor-form returns 200 OK");
    assert(Array.isArray(publicFormData.salespeople) && publicFormData.salespeople.length >= 4, `Salespeople list populated (${publicFormData.salespeople.length} active consultants)`);
    assert(Array.isArray(publicFormData.stores) && publicFormData.stores.length >= 3, `Stores list populated (${publicFormData.stores.length} branches)`);

    const rajeshInList = publicFormData.salespeople.find(s => s.name.includes("Rajesh"));
    const priyaInList = publicFormData.salespeople.find(s => s.name.includes("Priya"));
    const vikramInList = publicFormData.salespeople.find(s => s.name.includes("Vikram"));
    const snehaInList = publicFormData.salespeople.find(s => s.name.includes("Sneha"));

    assert(Boolean(rajeshInList && priyaInList && vikramInList && snehaInList), "Active salespeople from all 3 branches present (Whitefield, Battarahalli, Basavanagudi)");
    assert(rajeshInList.displayText.includes("Whitefield"), "Rajesh displayed with branch label: " + rajeshInList.displayText);
    assert(!rajeshInList.password && !rajeshInList.passwordHash && !rajeshInList.email, "Confidential fields (password, email) strictly excluded from public dropdown");

    // 2. Search and select salesperson
    const whitefieldReps = publicFormData.salespeople.filter(s => s.storeName === "Whitefield");
    assert(whitefieldReps.length >= 2, "Filtering by Whitefield branch returns Whitefield consultants");

    // 3. Submission without a salesperson is rejected
    const badSubmitRes = await fetch(`${BASE_URL}/api/public/visitor-form`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Customer",
        phone: "9845012345",
      }),
    });
    const badSubmitData = await badSubmitRes.json();
    assert(badSubmitRes.status === 400, "Submission without salesperson rejected with HTTP 400");
    assert(badSubmitData.error.toLowerCase().includes("salesperson"), "Clear error message returned: " + badSubmitData.error);

    // Submission with invalid/inactive salesperson ID is rejected
    const invalidSpRes = await fetch(`${BASE_URL}/api/public/visitor-form`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        salespersonId: "non_existent_id_9999",
        name: "Test Customer",
        phone: "9845012345",
      }),
    });
    assert(invalidSpRes.status === 400, "Submission with invalid salesperson ID rejected with HTTP 400");

    // 4. Selecting Rajesh assigns complete visitor record to Rajesh
    const testPhone = "98" + Math.floor(10000000 + Math.random() * 90000000);
    const validSubmitRes = await fetch(`${BASE_URL}/api/public/visitor-form`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        salespersonId: rajeshInList.id,
        name: "Ananya Sharma",
        phone: testPhone,
        alternatePhone: "9845099999",
        email: "ananya.sharma@example.com",
        siteAddress: "402 Palm Meadows, Whitefield",
        billingAddress: "402 Palm Meadows, Whitefield",
        architect: "Studio D",
        kitchenVendor: "Veneta Cucine",
        builderProject: "Palm Meadows",
        purchaseTimeline: "Within 15 Days",
        preferredContact: "WhatsApp",
      }),
    });
    const validSubmitData = await validSubmitRes.json();
    assert(validSubmitRes.ok, "Visitor form submission with selected salesperson succeeds");
    assert(Boolean(validSubmitData.visitorId), "Generated Visitor Reference ID: " + validSubmitData.visitorId);
    assert(validSubmitData.assignedSalespersonName === rajeshInList.name, "Response confirms consultant assignment to " + rajeshInList.name);
    assert(validSubmitData.storeName === "Whitefield", "Response confirms branch assignment: Whitefield");

    // Database verification of assignment
    const savedVisit = await prisma.visit.findUnique({
      where: { visitorId: validSubmitData.visitorId },
      include: { customer: true, store: true, assignedSalesperson: true },
    });
    assert(Boolean(savedVisit), "Visit record created in database");
    assert(savedVisit.assignedSalespersonId === rajeshInList.id, "Visit assignedSalespersonId matches Rajesh's ID");
    assert(savedVisit.customer.assignedSalespersonId === rajeshInList.id, "Customer assignedSalespersonId matches Rajesh's ID");
    assert(savedVisit.store.name === "Whitefield", "Visit store matches Rajesh's Whitefield branch");

    // 5. Rajesh can view and update his assigned visitor
    const rajeshUser = await prisma.user.findUnique({ where: { id: rajeshInList.id } });
    const rajeshToken = jwt.sign({ id: rajeshUser.id, username: rajeshUser.username, role: rajeshUser.role, storeId: rajeshUser.storeId }, JWT_SECRET);
    const rajeshCookie = `crm_auth_token=${rajeshToken}`;

    const rajeshViewRes = await fetch(`${BASE_URL}/api/visitors/${savedVisit.visitorId}`, {
      headers: { Cookie: rajeshCookie },
    });
    const rajeshViewData = await rajeshViewRes.json();
    assert(rajeshViewRes.status === 200, "Rajesh can view his assigned visitor record via /api/visitors/[id]");
    assert(rajeshViewData.visit?.visitorId === savedVisit.visitorId, "Rajesh receives complete visitor record");

    // Rajesh updates Stage 2 details
    const rajeshUpdateRes = await fetch(`${BASE_URL}/api/visitors/${savedVisit.visitorId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: rajeshCookie,
      },
      body: JSON.stringify({
        products: [
          {
            slNo: 1,
            productCategory: "Refrigerator",
            modelRequirement: "Bosch Series 8 French Door (KFN96VPEAG)",
            pdiCallNo: "PDI-2026-001",
            installationCallNo: "INST-2026-001",
            demoCallNo: "DEMO-2026-001",
          },
          {
            slNo: 2,
            productCategory: "Built-in Oven",
            modelRequirement: "Bosch Series 8 Pyrolytic Oven (HBG6764S1)",
            pdiCallNo: "",
            installationCallNo: "",
            demoCallNo: "",
          },
        ],
        budgetRange: "₹2,50,000 - ₹5,00,000",
        estimatedValue: "350000",
        quotationShared: true,
        quotationNumber: "QTN-WF-2026-101",
        quotationAmount: "345000",
        followUp1Date: new Date().toISOString().split("T")[0],
        followUp1Outcome: "Demonstrated French Door refrigerator features, client loved the VitaFresh drawer.",
        nextFollowUpDate: new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0],
        followUpStatus: "Quotation Shared",
        currentStatus: "Interested",
      }),
    });
    const rajeshUpdateData = await rajeshUpdateRes.json();
    assert(rajeshUpdateRes.ok, "Rajesh successfully completed Stage 2 product requirements and quotation");

    const updatedVisitInDb = await prisma.visit.findUnique({
      where: { visitorId: savedVisit.visitorId },
      include: { products: true },
    });
    assert(updatedVisitInDb.stage === "STAGE_2", "Visit stage transitioned to STAGE_2");
    assert(updatedVisitInDb.products.length === 2, "2 product items attached to visitor record");
    assert(updatedVisitInDb.assignedSalespersonId === rajeshInList.id, "Assignment preserved as Rajesh after Stage 2 completion");

    // 6. Other salespeople cannot access Rajesh's visitor (Strict Privacy Isolation)
    const priyaUser = await prisma.user.findUnique({ where: { id: priyaInList.id } });
    const priyaToken = jwt.sign({ id: priyaUser.id, username: priyaUser.username, role: priyaUser.role, storeId: priyaUser.storeId }, JWT_SECRET);
    const priyaCookie = `crm_auth_token=${priyaToken}`;

    const priyaViewRes = await fetch(`${BASE_URL}/api/visitors/${savedVisit.visitorId}`, {
      headers: { Cookie: priyaCookie },
    });
    assert(priyaViewRes.status === 403, "Priya receives HTTP 403 Forbidden attempting to view Rajesh's visitor");

    const priyaCustomerRes = await fetch(`${BASE_URL}/api/customers/${savedVisit.customerId}`, {
      headers: { Cookie: priyaCookie },
    });
    assert(priyaCustomerRes.status === 403, "Priya receives HTTP 403 Forbidden attempting to view Rajesh's customer");

    const priyaUpdateRes = await fetch(`${BASE_URL}/api/visitors/${savedVisit.visitorId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: priyaCookie },
      body: JSON.stringify({ currentStatus: "Lost" }),
    });
    assert(priyaUpdateRes.status === 403, "Priya receives HTTP 403 Forbidden attempting to modify Rajesh's visitor");

    const priyaVisitorsListRes = await fetch(`${BASE_URL}/api/visitors`, {
      headers: { Cookie: priyaCookie },
    });
    const priyaVisitorsListData = await priyaVisitorsListRes.json();
    const rajeshVisitInPriyaList = priyaVisitorsListData.visits?.find(v => v.visitorId === savedVisit.visitorId);
    assert(!rajeshVisitInPriyaList, "Rajesh's visitor does not appear in Priya's assigned visitors list");

    // 7. Admin can view and reassign the visitor
    const adminUser = await prisma.user.findFirst({ where: { role: "ADMIN" } });
    const adminToken = jwt.sign({ id: adminUser.id, username: adminUser.username, role: adminUser.role }, JWT_SECRET);
    const adminCookie = `crm_auth_token=${adminToken}`;

    const adminFilterRes = await fetch(`${BASE_URL}/api/visitors?salespersonId=${rajeshInList.id}`, {
      headers: { Cookie: adminCookie },
    });
    const adminFilterData = await adminFilterRes.json();
    const foundByAdmin = adminFilterData.visits?.find(v => v.visitorId === savedVisit.visitorId);
    assert(Boolean(foundByAdmin), "Admin can view and filter visitors by assigned salesperson");
    assert(foundByAdmin.assignedSalesperson?.name === rajeshInList.name, "Admin sees correct assigned salesperson: " + rajeshInList.name);

    // Admin reassigns visitor from Rajesh to Vikram Reddy
    const reassignRes = await fetch(`${BASE_URL}/api/customers/${savedVisit.customerId}/reassign`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        newSalespersonId: vikramInList.id,
        reason: "Client requested consultation at Battarahalli branch",
      }),
    });
    const reassignData = await reassignRes.json();
    assert(reassignRes.ok, "Admin successfully reassigned visitor to Vikram Reddy");

    // Check assignment history entry
    const history = await prisma.assignmentHistory.findFirst({
      where: { customerId: savedVisit.customerId },
      orderBy: { createdAt: "desc" },
      include: { previousSalesperson: true, newSalesperson: true, assignedBy: true },
    });
    assert(Boolean(history), "Reassignment activity history record created");
    assert(history.previousSalespersonId === rajeshInList.id, "Previous salesperson recorded as Rajesh");
    assert(history.newSalespersonId === vikramInList.id, "New salesperson recorded as Vikram");
    assert(history.assignedById === adminUser.id, "Reassignment authorized by Admin");

    // Verify database update on customer and visits
    const reassignedVisit = await prisma.visit.findUnique({
      where: { visitorId: savedVisit.visitorId },
    });
    assert(reassignedVisit.assignedSalespersonId === vikramInList.id, "Visit assignedSalespersonId updated to Vikram Reddy");

    // 8. Assignment persists and now Vikram has access while Rajesh is blocked
    const vikramUser = await prisma.user.findUnique({ where: { id: vikramInList.id } });
    const vikramToken = jwt.sign({ id: vikramUser.id, username: vikramUser.username, role: vikramUser.role, storeId: vikramUser.storeId }, JWT_SECRET);
    const vikramCookie = `crm_auth_token=${vikramToken}`;

    const vikramViewRes = await fetch(`${BASE_URL}/api/visitors/${savedVisit.visitorId}`, {
      headers: { Cookie: vikramCookie },
    });
    assert(vikramViewRes.status === 200, "Vikram Reddy can now view and manage reassigned visitor");

    // Rajesh is now blocked
    const rajeshPostReassignRes = await fetch(`${BASE_URL}/api/visitors/${savedVisit.visitorId}`, {
      headers: { Cookie: rajeshCookie },
    });
    assert(rajeshPostReassignRes.status === 403, "Rajesh is now blocked (HTTP 403) from accessing reassigned visitor");

    // 9. Existing visitor records remain intact
    const finalVisitCount = await prisma.visit.count();
    const finalCustomerCount = await prisma.customer.count();
    assert(finalVisitCount >= initialVisitCount, `Visitor records intact (count: ${finalVisitCount})`);
    assert(finalCustomerCount >= initialCustomerCount, `Customer records intact (count: ${finalCustomerCount})`);

    // 10. WhatsApp referral pre-selection
    const refRes = await fetch(`${BASE_URL}/api/public/visitor-form?ref=sneha.r`);
    const refData = await refRes.json();
    assert(Boolean(refData.referrer), "WhatsApp ref query successfully resolves referrer");
    assert(refData.referrer.name.includes("Sneha"), "Referrer matches Sneha Rao");
    assert(refData.autoSelectSalespersonId === snehaInList.id, "autoSelectSalespersonId correctly provides Sneha's ID for auto-selection");

    console.log("\n=====================================================================");
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log("=====================================================================");

    if (failed > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error("Test execution error:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
