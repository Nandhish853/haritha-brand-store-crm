const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function inspect() {
  console.log("=== INSPECTING CURRENT DATABASE ===");
  const storeCount = await prisma.store.count();
  const stores = await prisma.store.findMany();
  console.log(`Stores (${storeCount}):`, stores.map(s => `${s.name} (${s.code})`));

  const userCount = await prisma.user.count();
  const users = await prisma.user.findMany({ select: { id: true, username: true, name: true, role: true, storeId: true, store: { select: { name: true } } } });
  console.log(`Users (${userCount}):`, users);

  const customerCount = await prisma.customer.count();
  console.log(`Customers: ${customerCount}`);

  const visitCount = await prisma.visit.count();
  console.log(`Visits: ${visitCount}`);

  const productCount = await prisma.visitProduct.count();
  console.log(`VisitProducts: ${productCount}`);

  const followUpCount = await prisma.followUp.count();
  console.log(`FollowUps: ${followUpCount}`);

  const saleCount = await prisma.sale.count();
  console.log(`Sales: ${saleCount}`);

  const auditLogCount = await prisma.auditLog.count();
  console.log(`AuditLogs: ${auditLogCount}`);

  const assignmentHistoryCount = await prisma.assignmentHistory.count();
  console.log(`AssignmentHistory: ${assignmentHistoryCount}`);

  await prisma.$disconnect();
}

inspect().catch(err => {
  console.error("Inspection error:", err);
  process.exit(1);
});
