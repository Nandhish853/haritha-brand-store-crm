import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { startOfDay, endOfDay } from "date-fns";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const salespersonId = auth.session.id;
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const [
    totalAssignedVisitors,
    newVisitors,
    dueTodayCount,
    overdueCount,
    completedFollowUpsCount,
    purchasedCount,
    salesData,
    dueTodayList,
    overdueList,
    assignedCustomers,
  ] = await Promise.all([
    // Total assigned visits
    prisma.visit.count({
      where: { assignedSalespersonId: salespersonId },
    }),
    // New visitors
    prisma.visit.count({
      where: { assignedSalespersonId: salespersonId, isRepeatVisit: false },
    }),
    // Follow-ups due today
    prisma.followUp.count({
      where: {
        salespersonId,
        isCompleted: false,
        nextFollowUpDate: { gte: todayStart, lte: todayEnd },
      },
    }),
    // Overdue follow-ups
    prisma.followUp.count({
      where: {
        salespersonId,
        isCompleted: false,
        nextFollowUpDate: { lt: todayStart },
      },
    }),
    // Completed follow-ups
    prisma.followUp.count({
      where: {
        salespersonId,
        isCompleted: true,
      },
    }),
    // Purchased customers
    prisma.customer.count({
      where: {
        assignedSalespersonId: salespersonId,
        currentStatus: "Purchased",
      },
    }),
    // Total sales revenue
    prisma.sale.findMany({
      where: { salespersonId },
      select: { amount: true },
    }),
    // Due today list
    prisma.followUp.findMany({
      where: {
        salespersonId,
        isCompleted: false,
        nextFollowUpDate: { gte: todayStart, lte: todayEnd },
      },
      include: {
        customer: { select: { id: true, name: true, phone: true, currentStatus: true } },
        visit: { select: { visitorId: true, productCategory: true, modelNumber: true } },
      },
      orderBy: { nextFollowUpDate: "asc" },
      take: 10,
    }),
    // Overdue list
    prisma.followUp.findMany({
      where: {
        salespersonId,
        isCompleted: false,
        nextFollowUpDate: { lt: todayStart },
      },
      include: {
        customer: { select: { id: true, name: true, phone: true, currentStatus: true } },
        visit: { select: { visitorId: true, productCategory: true, modelNumber: true } },
      },
      orderBy: { nextFollowUpDate: "asc" },
      take: 10,
    }),
    // Recent assigned customers
    prisma.customer.findMany({
      where: { assignedSalespersonId: salespersonId },
      include: {
        store: { select: { name: true } },
        visits: {
          orderBy: { visitDate: "desc" },
          take: 1,
          select: { id: true, visitorId: true, stage: true, productCategory: true, modelNumber: true, visitDate: true },
        },
        followUps: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { nextFollowUpDate: true, contactMethod: true, isCompleted: true },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
    }),
  ]);

  // Stage 1 Pending Submissions (Awaiting Salesperson Stage 2 Completion)
  const pendingSubmissions = await prisma.visit.findMany({
    where: {
      assignedSalespersonId: salespersonId,
      stage: "STAGE_1",
    },
    include: {
      customer: true,
      store: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const lostCount = await prisma.customer.count({
    where: {
      assignedSalespersonId: salespersonId,
      currentStatus: "Lost",
    },
  });

  const totalSalesRevenue = salesData.reduce((sum, s) => sum + s.amount, 0);

  const totalUniqueAssigned = await prisma.customer.count({
    where: { assignedSalespersonId: salespersonId },
  });

  const personalConversionRate =
    totalUniqueAssigned > 0
      ? Number(((purchasedCount / totalUniqueAssigned) * 100).toFixed(1))
      : 0;

  return NextResponse.json({
    kpis: {
      totalAssignedVisitors,
      uniqueCustomers: totalUniqueAssigned,
      newVisitors,
      pendingStage2Count: pendingSubmissions.length,
      dueTodayCount,
      overdueCount,
      completedFollowUpsCount,
      purchasedCount,
      convertedCount: purchasedCount,
      lostCount,
      totalSalesRevenue,
      personalConversionRate,
    },
    lists: {
      pendingSubmissions,
      dueTodayList,
      overdueList,
      assignedCustomers,
    },
  });
}
