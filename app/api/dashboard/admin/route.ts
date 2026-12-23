import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { format, subDays, startOfDay, endOfDay } from "date-fns";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const storeId = searchParams.get("storeId");
  const salespersonId = searchParams.get("salespersonId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const visitFilter: any = {};
  const customerFilter: any = {};
  const saleFilter: any = {};
  const followUpFilter: any = {};

  if (storeId) {
    visitFilter.storeId = storeId;
    customerFilter.storeId = storeId;
    saleFilter.storeId = storeId;
    followUpFilter.customer = { storeId };
  }

  if (salespersonId) {
    visitFilter.assignedSalespersonId = salespersonId;
    customerFilter.assignedSalespersonId = salespersonId;
    saleFilter.salespersonId = salespersonId;
    followUpFilter.salespersonId = salespersonId;
  }

  if (startDate || endDate) {
    visitFilter.visitDate = {};
    if (startDate) visitFilter.visitDate.gte = new Date(startDate);
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      visitFilter.visitDate.lte = e;
    }
  }

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  // 1. Core KPIs
  const [
    totalVisits,
    uniqueCustomers,
    newVisits,
    activeLeads,
    totalSales,
    salesData,
    dueTodayCount,
    overdueCount,
  ] = await Promise.all([
    prisma.visit.count({ where: visitFilter }),
    prisma.customer.count({ where: customerFilter }),
    prisma.visit.count({ where: { ...visitFilter, isRepeatVisit: false } }),
    prisma.customer.count({
      where: {
        ...customerFilter,
        currentStatus: {
          in: ["New", "Contact Pending", "Interested", "Negotiating", "Follow-up Scheduled"],
        },
      },
    }),
    prisma.sale.count({ where: saleFilter }),
    prisma.sale.findMany({
      where: saleFilter,
      select: { amount: true },
    }),
    prisma.followUp.count({
      where: {
        ...followUpFilter,
        isCompleted: false,
        nextFollowUpDate: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    }),
    prisma.followUp.count({
      where: {
        ...followUpFilter,
        isCompleted: false,
        nextFollowUpDate: {
          lt: todayStart,
        },
      },
    }),
  ]);

  const totalSalesRevenue = salesData.reduce((sum, s) => sum + s.amount, 0);

  // Purchased unique customers for strict conversion rate
  const purchasedCustomersCount = await prisma.customer.count({
    where: {
      ...customerFilter,
      currentStatus: "Purchased",
    },
  });

  const conversionRate =
    uniqueCustomers > 0
      ? Number(((purchasedCustomersCount / uniqueCustomers) * 100).toFixed(1))
      : 0;

  // 2. Trend: Last 14 days daily visitors
  const dailyVisitsTrend = [];
  for (let i = 13; i >= 0; i--) {
    const day = subDays(now, i);
    const dayStart = startOfDay(day);
    const dayEnd = endOfDay(day);

    const count = await prisma.visit.count({
      where: {
        ...visitFilter,
        visitDate: {
          gte: dayStart,
          lte: dayEnd,
        },
      },
    });

    dailyVisitsTrend.push({
      date: format(day, "dd MMM"),
      visitors: count,
    });
  }

  // 3. Store-wise visitor distribution
  const allStores = await prisma.store.findMany({
    where: { isActive: true },
    include: {
      _count: { select: { visits: true, sales: true } },
      sales: { select: { amount: true } },
    },
  });

  const storeBreakdown = allStores.map((s) => ({
    name: s.name,
    code: s.code,
    visits: s._count.visits,
    salesCount: s._count.sales,
    revenue: s.sales.reduce((sum, item) => sum + item.amount, 0),
  }));

  // 4. Product category interest breakdown
  const categoryVisits = await prisma.visit.groupBy({
    by: ["productCategory"],
    where: visitFilter,
    _count: { id: true },
  });

  const categoryBreakdown = categoryVisits.map((c) => ({
    category: c.productCategory,
    count: c._count.id,
  }));

  // 5. Customer status funnel
  const statusCounts = await prisma.customer.groupBy({
    by: ["currentStatus"],
    where: customerFilter,
    _count: { id: true },
  });

  const statusBreakdown = statusCounts.map((s) => ({
    status: s.currentStatus,
    count: s._count.id,
  }));

  // 6. Recent Visitors table (last 8)
  const recentVisitors = await prisma.visit.findMany({
    where: visitFilter,
    take: 8,
    orderBy: { visitDate: "desc" },
    include: {
      customer: { select: { id: true, name: true, phone: true, currentStatus: true } },
      store: { select: { name: true } },
      assignedSalesperson: { select: { name: true } },
    },
  });

  // 7. Urgent follow-ups table (overdue & due today, max 6)
  const urgentFollowUps = await prisma.followUp.findMany({
    where: {
      ...followUpFilter,
      isCompleted: false,
      nextFollowUpDate: { lte: todayEnd },
    },
    take: 6,
    orderBy: { nextFollowUpDate: "asc" },
    include: {
      customer: { select: { id: true, name: true, phone: true } },
      salesperson: { select: { name: true } },
      visit: { select: { productCategory: true } },
    },
  });

  // 8. Salesperson leaderboard
  const salespeople = await prisma.user.findMany({
    where: { role: "SALESPERSON", isActive: true },
    include: {
      store: { select: { name: true } },
      _count: {
        select: {
          assignedVisits: true,
          assignedCustomers: true,
          followUps: true,
          sales: true,
        },
      },
      sales: { select: { amount: true } },
    },
  });

  const salespersonPerformance = salespeople.map((sp) => {
    const rev = sp.sales.reduce((sum, item) => sum + item.amount, 0);
    const conv =
      sp._count.assignedCustomers > 0
        ? Number(((sp._count.sales / sp._count.assignedCustomers) * 100).toFixed(1))
        : 0;
    return {
      id: sp.id,
      name: sp.name,
      username: sp.username,
      store: sp.store?.name || "Unassigned",
      assignedVisitors: sp._count.assignedVisits,
      assignedCustomers: sp._count.assignedCustomers,
      followUpsLogged: sp._count.followUps,
      salesCount: sp._count.sales,
      revenue: rev,
      conversionRate: conv,
    };
  });

  return NextResponse.json({
    kpis: {
      totalVisits,
      uniqueCustomers,
      newVisits,
      activeLeads,
      dueTodayCount,
      overdueCount,
      totalPurchases: totalSales,
      totalSalesRevenue,
      conversionRate,
    },
    charts: {
      dailyVisitsTrend,
      storeBreakdown,
      categoryBreakdown,
      statusBreakdown,
    },
    tables: {
      recentVisitors,
      urgentFollowUps,
      salespersonPerformance,
    },
  });
}
