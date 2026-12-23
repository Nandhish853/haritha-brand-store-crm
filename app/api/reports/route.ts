import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { format } from "date-fns";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const reportType = searchParams.get("type") || "visitors";
  const storeId = searchParams.get("storeId");
  const salespersonId = searchParams.get("salespersonId");
  const productCategory = searchParams.get("productCategory");
  const status = searchParams.get("status");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  // Enforce salesperson restriction: salesperson can only view their own reports
  const effectiveSalespersonId =
    auth.session.role === "SALESPERSON" ? auth.session.id : salespersonId;

  try {
    let result: any = {};

    switch (reportType) {
      case "visitors": {
        const where: any = {};
        if (storeId) where.storeId = storeId;
        if (effectiveSalespersonId) where.assignedSalespersonId = effectiveSalespersonId;
        if (productCategory) where.productCategory = productCategory;
        if (status) where.customer = { currentStatus: status };
        if (startDate || endDate) {
          where.visitDate = {};
          if (startDate) where.visitDate.gte = new Date(startDate);
          if (endDate) {
            const e = new Date(endDate);
            e.setHours(23, 59, 59, 999);
            where.visitDate.lte = e;
          }
        }

        const visits = await prisma.visit.findMany({
          where,
          include: {
            customer: true,
            store: true,
            assignedSalesperson: { select: { name: true } },
            registeredBy: { select: { name: true } },
          },
          orderBy: { visitDate: "desc" },
        });

        result = {
          title: "Visitor Log Report",
          count: visits.length,
          data: visits.map((v) => ({
            visitorId: v.visitorId,
            customerName: v.customer.name,
            phone: v.customer.phone,
            store: v.store.name,
            assignedSalesperson: v.assignedSalesperson?.name || "Unassigned",
            productCategory: v.productCategory,
            modelNumber: v.modelNumber || "—",
            budget: v.budget || "—",
            timeline: v.purchaseTimeline || "—",
            currentStatus: v.customer.currentStatus,
            isRepeatVisit: v.isRepeatVisit ? "Repeat" : "First Time",
            visitDate: format(v.visitDate, "dd-MM-yyyy hh:mm a"),
          })),
        };
        break;
      }

      case "customers": {
        const where: any = {};
        if (storeId) where.storeId = storeId;
        if (effectiveSalespersonId) where.assignedSalespersonId = effectiveSalespersonId;
        if (status) where.currentStatus = status;

        const customers = await prisma.customer.findMany({
          where,
          include: {
            store: true,
            assignedSalesperson: { select: { name: true } },
            _count: { select: { visits: true, followUps: true, sales: true } },
            sales: { select: { amount: true } },
          },
          orderBy: { createdAt: "desc" },
        });

        result = {
          title: "Customer Directory Report",
          count: customers.length,
          data: customers.map((c) => ({
            name: c.name,
            phone: c.phone,
            email: c.email || "—",
            store: c.store.name,
            assignedSalesperson: c.assignedSalesperson?.name || "Unassigned",
            currentStatus: c.currentStatus,
            preferredContact: c.preferredContact,
            consentGiven: c.consentGiven ? "Yes" : "No",
            totalVisits: c._count.visits,
            totalFollowUps: c._count.followUps,
            purchasedAmount: c.sales.reduce((sum, s) => sum + s.amount, 0),
            registeredOn: format(c.createdAt, "dd-MM-yyyy"),
          })),
        };
        break;
      }

      case "followups": {
        const where: any = {};
        if (effectiveSalespersonId) where.salespersonId = effectiveSalespersonId;
        if (storeId) where.customer = { storeId };

        const followUps = await prisma.followUp.findMany({
          where,
          include: {
            customer: { include: { store: true } },
            salesperson: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
        });

        result = {
          title: "Follow-up Activity Report",
          count: followUps.length,
          data: followUps.map((f) => ({
            customerName: f.customer.name,
            phone: f.customer.phone,
            store: f.customer.store.name,
            salesperson: f.salesperson.name,
            contactMethod: f.contactMethod,
            outcome: f.outcome,
            notes: f.notes,
            statusAtFollowUp: f.statusAtFollowUp,
            isCompleted: f.isCompleted ? "Completed" : "Pending",
            nextFollowUpDate: f.nextFollowUpDate ? format(f.nextFollowUpDate, "dd-MM-yyyy") : "—",
            loggedDate: format(f.createdAt, "dd-MM-yyyy hh:mm a"),
          })),
        };
        break;
      }

      case "overdue": {
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        const where: any = {
          isCompleted: false,
          nextFollowUpDate: { lt: now },
        };
        if (effectiveSalespersonId) where.salespersonId = effectiveSalespersonId;
        if (storeId) where.customer = { storeId };

        const overdue = await prisma.followUp.findMany({
          where,
          include: {
            customer: { include: { store: true } },
            salesperson: { select: { name: true } },
          },
          orderBy: { nextFollowUpDate: "asc" },
        });

        result = {
          title: "Overdue Follow-ups Report",
          count: overdue.length,
          data: overdue.map((f) => ({
            customerName: f.customer.name,
            phone: f.customer.phone,
            store: f.customer.store.name,
            salesperson: f.salesperson.name,
            customerStatus: f.customer.currentStatus,
            contactMethod: f.contactMethod,
            dueDate: f.nextFollowUpDate ? format(f.nextFollowUpDate, "dd-MM-yyyy") : "—",
            lastNotes: f.notes,
          })),
        };
        break;
      }

      case "salesperson_performance": {
        const salespeople = await prisma.user.findMany({
          where: {
            role: "SALESPERSON",
            ...(storeId ? { storeId } : {}),
            ...(effectiveSalespersonId ? { id: effectiveSalespersonId } : {}),
          },
          include: {
            store: true,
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

        result = {
          title: "Salesperson Performance Report",
          count: salespeople.length,
          data: salespeople.map((sp) => {
            const revenue = sp.sales.reduce((sum, s) => sum + s.amount, 0);
            const conversion =
              sp._count.assignedCustomers > 0
                ? Number(((sp._count.sales / sp._count.assignedCustomers) * 100).toFixed(1))
                : 0;
            return {
              salespersonName: sp.name,
              username: sp.username,
              store: sp.store?.name || "Unassigned",
              status: sp.isActive ? "Active" : "Inactive",
              assignedVisitors: sp._count.assignedVisits,
              uniqueCustomers: sp._count.assignedCustomers,
              followUpsLogged: sp._count.followUps,
              salesCount: sp._count.sales,
              totalRevenue: revenue,
              conversionRate: `${conversion}%`,
            };
          }),
        };
        break;
      }

      case "store_performance": {
        const stores = await prisma.store.findMany({
          where: storeId ? { id: storeId } : {},
          include: {
            _count: {
              select: { visits: true, customers: true, sales: true, users: true },
            },
            sales: { select: { amount: true } },
          },
        });

        result = {
          title: "Store Performance Report",
          count: stores.length,
          data: stores.map((s) => {
            const revenue = s.sales.reduce((sum, item) => sum + item.amount, 0);
            const conv =
              s._count.customers > 0
                ? Number(((s._count.sales / s._count.customers) * 100).toFixed(1))
                : 0;
            return {
              storeName: s.name,
              storeCode: s.code,
              address: s.address,
              phone: s.phone,
              salesStaffCount: s._count.users,
              visitorRegistrations: s._count.visits,
              uniqueCustomers: s._count.customers,
              salesCount: s._count.sales,
              totalRevenue: revenue,
              conversionRate: `${conv}%`,
            };
          }),
        };
        break;
      }

      case "sales_conversions": {
        const where: any = {};
        if (storeId) where.storeId = storeId;
        if (effectiveSalespersonId) where.salespersonId = effectiveSalespersonId;

        const sales = await prisma.sale.findMany({
          where,
          include: {
            customer: true,
            salesperson: { select: { name: true } },
            store: { select: { name: true } },
          },
          orderBy: { purchaseDate: "desc" },
        });

        const totalRevenue = sales.reduce((sum, s) => sum + s.amount, 0);

        result = {
          title: "Sales & Conversion Transactions Report",
          count: sales.length,
          totalRevenue,
          data: sales.map((s) => ({
            customerName: s.customer.name,
            phone: s.customer.phone,
            store: s.store.name,
            salesperson: s.salesperson.name,
            productSold: s.productSold,
            category: s.category,
            invoiceNumber: s.invoiceNumber || "—",
            amount: s.amount,
            purchaseDate: format(s.purchaseDate, "dd-MM-yyyy"),
            notes: s.notes || "—",
          })),
        };
        break;
      }

      default:
        return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to generate report", details: error.message },
      { status: 500 }
    );
  }
}
