import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { generateExcelReport, ExcelColumnDef } from "@/lib/excel";
import { format } from "date-fns";
import { logAuditEvent } from "@/lib/audit";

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

  const effectiveSalespersonId =
    auth.session.role === "SALESPERSON" ? auth.session.id : salespersonId;

  try {
    let title = "CRM Report";
    let columns: ExcelColumnDef[] = [];
    let rows: Record<string, any>[] = [];
    let totalsRow: Record<string, any> | undefined = undefined;

    if (reportType === "visitors") {
      title = "Haritha Enterprises — Visitor Registrations Report";
      columns = [
        { header: "Visitor ID", key: "visitorId", width: 18 },
        { header: "Visit Date", key: "visitDate", width: 20 },
        { header: "Customer Name", key: "customerName", width: 22 },
        { header: "Mobile", key: "phone", width: 16 },
        { header: "Alternate Phone", key: "alternatePhone", width: 16 },
        { header: "Email ID", key: "email", width: 24 },
        { header: "Site Address", key: "siteAddress", width: 28 },
        { header: "Billing Address", key: "billingAddress", width: 28 },
        { header: "Architect / Interior Designer", key: "architect", width: 24 },
        { header: "Kitchen Vendor", key: "kitchenVendor", width: 20 },
        { header: "Builder / Project", key: "builderProject", width: 22 },
        { header: "Store Branch", key: "store", width: 18 },
        { header: "Assigned Salesperson", key: "assignedSalesperson", width: 20 },
        { header: "Purchase Timeline", key: "purchaseTimeline", width: 18 },
        { header: "Preferred Contact", key: "preferredContact", width: 16 },
        { header: "Product Requirements Summary", key: "productsSummary", width: 35 },
        { header: "PDI Call Nos", key: "pdiCallNos", width: 18 },
        { header: "Installation Call Nos", key: "installationCallNos", width: 18 },
        { header: "Demo Call Nos", key: "demoCallNos", width: 18 },
        { header: "Follow-up Dates & Outcomes", key: "followUpHistory", width: 30 },
        { header: "Consultation Remarks", key: "remarks", width: 30 },
        { header: "Estimated Value (INR)", key: "estimatedValue", width: 20, format: "currency" },
        { header: "Quotation Status", key: "quotationStatus", width: 22 },
        { header: "Customer Status", key: "status", width: 18 },
        { header: "Visit Type", key: "visitType", width: 14 },
      ];

      const where: any = {};
      if (storeId) where.storeId = storeId;
      if (effectiveSalespersonId) where.assignedSalespersonId = effectiveSalespersonId;
      if (productCategory) {
        where.OR = [
          { productCategory: productCategory },
          { products: { some: { productCategory: productCategory } } },
        ];
      }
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
          products: { orderBy: { slNo: "asc" } },
          followUps: { orderBy: { createdAt: "desc" } },
        },
        orderBy: { visitDate: "desc" },
      });

      rows = visits.map((v) => {
        const prodSummary = v.products?.length > 0
          ? v.products.map((p) => `${p.slNo}. ${p.productCategory}: ${p.modelRequirement}`).join(" | ")
          : `${v.productCategory || "Appliance"}${v.modelNumber ? ` (${v.modelNumber})` : ""}`;

        const pdiNos = v.products?.map((p) => p.pdiCallNo).filter(Boolean).join(", ") || "—";
        const installNos = v.products?.map((p) => p.installationCallNo).filter(Boolean).join(", ") || "—";
        const demoNos = v.products?.map((p) => p.demoCallNo).filter(Boolean).join(", ") || "—";

        const followUpsText = v.followUps?.length > 0
          ? v.followUps.map((f) => `${format(f.createdAt, "dd/MM")}: ${f.outcome} [${f.statusAtFollowUp}]`).join(" | ")
          : "—";

        let quoteText = "No";
        if (v.quotationShared) {
          quoteText = `Yes (${v.quotationNumber || "Shared"}${v.quotationAmount ? ` - ₹${v.quotationAmount}` : ""})`;
        }

        return {
          visitorId: v.visitorId,
          visitDate: format(v.visitDate, "dd-MM-yyyy hh:mm a"),
          customerName: v.customer.name,
          phone: v.customer.phone,
          alternatePhone: v.customer.alternatePhone || "—",
          email: v.customer.email || "—",
          siteAddress: v.customer.siteAddress || "—",
          billingAddress: v.customer.billingAddress || "—",
          architect: v.customer.architect || "—",
          kitchenVendor: v.customer.kitchenVendor || "—",
          builderProject: v.customer.builderProject || "—",
          store: v.store.name,
          assignedSalesperson: v.assignedSalesperson?.name || "Unassigned",
          purchaseTimeline: v.purchaseTimeline || "—",
          preferredContact: v.customer.preferredContact || "Call",
          productsSummary: prodSummary,
          pdiCallNos: pdiNos,
          installationCallNos: installNos,
          demoCallNos: demoNos,
          followUpHistory: followUpsText,
          remarks: v.remarks || v.notes || "—",
          estimatedValue: v.estimatedValue || 0,
          quotationStatus: quoteText,
          status: v.customer.currentStatus,
          visitType: v.isRepeatVisit ? "Repeat" : "First-time",
        };
      });

      totalsRow = {
        visitorId: `TOTAL: ${rows.length} visits`,
        estimatedValue: rows.reduce((sum, r) => sum + (Number(r.estimatedValue) || 0), 0),
      };
    } else if (reportType === "customers") {
      title = "Master Customer Directory";
      columns = [
        { header: "Customer Name", key: "name", width: 24 },
        { header: "Mobile", key: "phone", width: 16 },
        { header: "Email", key: "email", width: 25 },
        { header: "Store", key: "store", width: 18 },
        { header: "Salesperson", key: "salesperson", width: 20 },
        { header: "Current Status", key: "currentStatus", width: 20 },
        { header: "Preferred Contact", key: "preferredContact", width: 18 },
        { header: "Visits Count", key: "totalVisits", width: 14, format: "number" },
        { header: "Follow-ups", key: "totalFollowUps", width: 14, format: "number" },
        { header: "Purchased Amount", key: "purchasedAmount", width: 18, format: "currency" },
        { header: "Joined On", key: "registeredOn", width: 16 },
      ];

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

      let totalRevenue = 0;
      rows = customers.map((c) => {
        const spent = c.sales.reduce((sum, s) => sum + s.amount, 0);
        totalRevenue += spent;
        return {
          name: c.name,
          phone: c.phone,
          email: c.email || "—",
          store: c.store.name,
          salesperson: c.assignedSalesperson?.name || "Unassigned",
          currentStatus: c.currentStatus,
          preferredContact: c.preferredContact,
          totalVisits: c._count.visits,
          totalFollowUps: c._count.followUps,
          purchasedAmount: spent,
          registeredOn: format(c.createdAt, "dd-MM-yyyy"),
        };
      });

      totalsRow = {
        name: `TOTAL: ${rows.length} customers`,
        purchasedAmount: totalRevenue,
      };
    } else if (reportType === "sales_conversions") {
      title = "Sales & Purchases Report";
      columns = [
        { header: "Customer Name", key: "customerName", width: 22 },
        { header: "Mobile", key: "phone", width: 16 },
        { header: "Store", key: "store", width: 18 },
        { header: "Salesperson", key: "salesperson", width: 20 },
        { header: "Product Sold", key: "productSold", width: 22 },
        { header: "Category", key: "category", width: 20 },
        { header: "Invoice #", key: "invoiceNumber", width: 18 },
        { header: "Amount", key: "amount", width: 18, format: "currency" },
        { header: "Purchase Date", key: "purchaseDate", width: 18 },
      ];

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

      let totalSalesAmount = 0;
      rows = sales.map((s) => {
        totalSalesAmount += s.amount;
        return {
          customerName: s.customer.name,
          phone: s.customer.phone,
          store: s.store.name,
          salesperson: s.salesperson.name,
          productSold: s.productSold,
          category: s.category,
          invoiceNumber: s.invoiceNumber || "—",
          amount: s.amount,
          purchaseDate: format(s.purchaseDate, "dd-MM-yyyy"),
        };
      });

      totalsRow = {
        customerName: `TOTAL: ${rows.length} sales`,
        amount: totalSalesAmount,
      };
    } else if (reportType === "salesperson_performance") {
      title = "Salesperson Performance Report";
      columns = [
        { header: "Salesperson", key: "salespersonName", width: 22 },
        { header: "Username", key: "username", width: 16 },
        { header: "Store", key: "store", width: 18 },
        { header: "Status", key: "status", width: 14 },
        { header: "Assigned Visitors", key: "assignedVisitors", width: 18, format: "number" },
        { header: "Unique Customers", key: "uniqueCustomers", width: 18, format: "number" },
        { header: "Follow-ups Done", key: "followUpsLogged", width: 18, format: "number" },
        { header: "Sales Count", key: "salesCount", width: 16, format: "number" },
        { header: "Total Revenue", key: "totalRevenue", width: 18, format: "currency" },
        { header: "Conversion Rate", key: "conversionRate", width: 18 },
      ];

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

      let sumRevenue = 0;
      rows = salespeople.map((sp) => {
        const rev = sp.sales.reduce((sum, s) => sum + s.amount, 0);
        sumRevenue += rev;
        const conv =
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
          totalRevenue: rev,
          conversionRate: `${conv}%`,
        };
      });

      totalsRow = {
        salespersonName: `TOTAL: ${rows.length} reps`,
        totalRevenue: sumRevenue,
      };
    } else {
      // Default to follow-up activity
      title = "Follow-up Activity Report";
      columns = [
        { header: "Customer Name", key: "customerName", width: 22 },
        { header: "Mobile", key: "phone", width: 16 },
        { header: "Store", key: "store", width: 18 },
        { header: "Salesperson", key: "salesperson", width: 20 },
        { header: "Method", key: "contactMethod", width: 16 },
        { header: "Outcome", key: "outcome", width: 25 },
        { header: "Notes", key: "notes", width: 35 },
        { header: "Status", key: "statusAtFollowUp", width: 18 },
        { header: "Next Follow-up", key: "nextFollowUpDate", width: 16 },
        { header: "Logged At", key: "loggedDate", width: 20 },
      ];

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

      rows = followUps.map((f) => ({
        customerName: f.customer.name,
        phone: f.customer.phone,
        store: f.customer.store.name,
        salesperson: f.salesperson.name,
        contactMethod: f.contactMethod,
        outcome: f.outcome,
        notes: f.notes,
        statusAtFollowUp: f.statusAtFollowUp,
        nextFollowUpDate: f.nextFollowUpDate ? format(f.nextFollowUpDate, "dd-MM-yyyy") : "—",
        loggedDate: format(f.createdAt, "dd-MM-yyyy hh:mm a"),
      }));

      totalsRow = {
        customerName: `TOTAL: ${rows.length} interactions`,
      };
    }

    const excelBuffer = await generateExcelReport({
      title,
      columns,
      data: rows,
      totalsRow,
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "EXPORT_EXCEL_REPORT",
      entityType: "REPORT",
      details: { reportType, rowsExported: rows.length },
    });

    const filename = `${reportType}_report_${format(new Date(), "yyyyMMdd_HHmm")}.xlsx`;

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error("Export failed:", error);
    return NextResponse.json(
      { error: "Failed to generate Excel report", details: error.message },
      { status: 500 }
    );
  }
}
