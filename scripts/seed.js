const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  console.log("--- Starting Brand Store CRM Database Seeding ---");

  // 1. Seed Stores
  const stores = [
    {
      name: "Whitefield",
      code: "BLR-WF",
      address: "ITPL Main Rd, Whitefield, Bengaluru, Karnataka 560066",
      phone: "+91 80 4123 4561",
    },
    {
      name: "Battarahalli",
      code: "BLR-BH",
      address: "Old Madras Rd, Battarahalli, KR Puram, Bengaluru, Karnataka 560049",
      phone: "+91 80 4123 4562",
    },
    {
      name: "Basavanagudi",
      code: "BLR-BG",
      address: "Gandhi Bazaar Main Rd, Basavanagudi, Bengaluru, Karnataka 560004",
      phone: "+91 80 4123 4563",
    },
  ];

  const createdStores = {};
  for (const s of stores) {
    const store = await prisma.store.upsert({
      where: { code: s.code },
      update: {},
      create: s,
    });
    createdStores[s.code] = store;
    console.log(`✓ Store Ready: ${store.name} (${store.code})`);
  }

  // 2. Seed Admin User
  const adminPasswordHash = await bcrypt.hash("AdminPassword123!", 10);
  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      name: "Store General Manager",
      email: "admin@brandstore.internal",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      isActive: true,
    },
  });
  console.log(`✓ Admin User Ready: ${admin.username}`);

  // 3. Seed Salespeople
  const salesPasswordHash = await bcrypt.hash("Sales123!", 10);
  const salespeopleData = [
    {
      username: "rajesh.s",
      name: "Rajesh Sharma",
      email: "rajesh@brandstore.internal",
      storeId: createdStores["BLR-WF"].id,
    },
    {
      username: "priya.n",
      name: "Priya Nair",
      email: "priya@brandstore.internal",
      storeId: createdStores["BLR-WF"].id,
    },
    {
      username: "vikram.r",
      name: "Vikram Reddy",
      email: "vikram@brandstore.internal",
      storeId: createdStores["BLR-BH"].id,
    },
    {
      username: "sneha.r",
      name: "Sneha Rao",
      email: "sneha@brandstore.internal",
      storeId: createdStores["BLR-BG"].id,
    },
  ];

  const createdSalespeople = [];
  for (const sp of salespeopleData) {
    const user = await prisma.user.upsert({
      where: { username: sp.username },
      update: {},
      create: {
        username: sp.username,
        name: sp.name,
        email: sp.email,
        passwordHash: salesPasswordHash,
        role: "SALESPERSON",
        storeId: sp.storeId,
        isActive: true,
      },
    });
    createdSalespeople.push(user);
    console.log(`✓ Salesperson Ready: ${user.name} (@${user.username})`);
  }

  // 4. Seed Sample Customers, Visits, Follow-ups, and Purchases
  const sampleCustomers = [
    {
      name: "Arun Venkat",
      phone: "9845012345",
      email: "arun.v@example.com",
      preferredContact: "Phone",
      storeId: createdStores["BLR-WF"].id,
      salespersonId: createdSalespeople[0].id,
      category: "Refrigerator",
      model: "French Door 559L (KGN56HI30I)",
      budget: "₹1,00,000 - ₹2,00,000",
      timeline: "Immediate (< 1 week)",
      status: "Negotiating",
      notes: "Looking for matte black finish refrigerator with automatic ice maker.",
    },
    {
      name: "Deepa Menon",
      phone: "9845023456",
      email: "deepa.m@example.com",
      preferredContact: "WhatsApp",
      storeId: createdStores["BLR-WF"].id,
      salespersonId: createdSalespeople[1].id,
      category: "Washing machine",
      model: "Front Load 8kg Series 6 (WAJ2846WIN)",
      budget: "₹30,000 - ₹60,000",
      timeline: "1-2 weeks",
      status: "Follow-up Scheduled",
      notes: "Needs hot water wash and silent inverter motor.",
    },
    {
      name: "Karthik Subramanian",
      phone: "9845034567",
      email: "karthik.s@example.com",
      preferredContact: "Phone",
      storeId: createdStores["BLR-BH"].id,
      salespersonId: createdSalespeople[2].id,
      category: "Dishwasher",
      model: "Free-standing 13 Place Settings (SMS46GI01I)",
      budget: "₹50,000 - ₹1,00,000",
      timeline: "Immediate (< 1 week)",
      status: "Purchased",
      notes: "Confirmed purchase with 2-year extended warranty.",
      sale: {
        product: "Bosch Serie 4 Free-Standing 13 Place Dishwasher",
        category: "Dishwasher",
        amount: 47990,
        invoice: "INV-2026-1049",
      },
    },
    {
      name: "Lakshmi Narayanan",
      phone: "9845045678",
      email: "lakshmi.n@example.com",
      preferredContact: "WhatsApp",
      storeId: createdStores["BLR-BG"].id,
      salespersonId: createdSalespeople[3].id,
      category: "Built-in oven",
      model: "Serie 8 Built-in Steam Oven (CSG656BS7I)",
      budget: "Above ₹2,000,000",
      timeline: "1 month",
      status: "Interested",
      notes: "Architect remodeling kitchen. Needs dimensional CAD specs.",
    },
    {
      name: "Pradeep Joshi",
      phone: "9845056789",
      email: "pradeep.j@example.com",
      preferredContact: "Phone",
      storeId: createdStores["BLR-WF"].id,
      salespersonId: createdSalespeople[0].id,
      category: "Microwave oven",
      model: "Convection 32L (HMB3250WIN)",
      budget: "₹25,000 - ₹50,000",
      timeline: "Exploring / Not decided",
      status: "Lost",
      lostReason: "Price too high / Out of budget",
      notes: "Decided to buy budget counter-top unit elsewhere.",
    },
  ];

  for (let i = 0; i < sampleCustomers.length; i++) {
    const sc = sampleCustomers[i];
    const customer = await prisma.customer.upsert({
      where: { phone: sc.phone },
      update: {},
      create: {
        name: sc.name,
        phone: sc.phone,
        email: sc.email,
        preferredContact: sc.preferredContact,
        storeId: sc.storeId,
        assignedSalespersonId: sc.salespersonId,
        currentStatus: sc.status,
        lostReason: sc.lostReason || null,
        notes: sc.notes,
      },
    });

    const visitorId = `VST-2026-${10001 + i}`;
    const visit = await prisma.visit.upsert({
      where: { visitorId },
      update: {},
      create: {
        visitorId,
        customerId: customer.id,
        storeId: sc.storeId,
        registeredById: sc.salespersonId,
        assignedSalespersonId: sc.salespersonId,
        productCategory: sc.category,
        modelNumber: sc.model,
        budget: sc.budget,
        purchaseTimeline: sc.timeline,
        notes: sc.notes,
      },
    });

    // Add Follow-up
    const nextDate = new Date();
    if (sc.status === "Follow-up Scheduled") {
      // Due today
      nextDate.setHours(17, 0, 0, 0);
    } else if (sc.status === "Negotiating") {
      // Overdue by 1 day
      nextDate.setDate(nextDate.getDate() - 1);
    } else {
      nextDate.setDate(nextDate.getDate() + 3);
    }

    await prisma.followUp.create({
      data: {
        customerId: customer.id,
        visitId: visit.id,
        salespersonId: sc.salespersonId,
        contactMethod: sc.preferredContact === "WhatsApp" ? "WhatsApp" : "Phone call",
        outcome: `Detailed consultation regarding ${sc.category}`,
        notes: `Discussed features of ${sc.model}. Customer status: ${sc.status}`,
        statusAtFollowUp: sc.status,
        nextFollowUpDate: nextDate,
        isCompleted: sc.status === "Purchased" || sc.status === "Lost",
      },
    });

    // Add Sale if purchased
    if (sc.sale) {
      await prisma.sale.create({
        data: {
          customerId: customer.id,
          visitId: visit.id,
          salespersonId: sc.salespersonId,
          storeId: sc.storeId,
          productSold: sc.sale.product,
          category: sc.sale.category,
          invoiceNumber: sc.sale.invoice,
          amount: sc.sale.amount,
          notes: "Store launch special offer applied.",
        },
      });
    }

    console.log(`✓ Sample Customer & Visit Loaded: ${customer.name} (${visitorId})`);
  }

  console.log("--- Seeding Completed Successfully! ---");
}

main()
  .catch((e) => {
    console.error("Seeding Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
