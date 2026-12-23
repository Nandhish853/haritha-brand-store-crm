import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const filter = searchParams.get("filter"); // "dueToday" | "overdue" | "upcoming" | "completed" | "all"
  const salespersonId = searchParams.get("salespersonId");
  const customerId = searchParams.get("customerId");
  const storeId = searchParams.get("storeId");

  const whereClause: any = {};

  if (auth.session.role === "SALESPERSON") {
    whereClause.salespersonId = auth.session.id;
  } else if (salespersonId) {
    whereClause.salespersonId = salespersonId;
  }

  if (customerId) {
    whereClause.customerId = customerId;
  }

  if (storeId) {
    whereClause.customer = { storeId };
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (filter === "dueToday") {
    whereClause.isCompleted = false;
    whereClause.nextFollowUpDate = {
      gte: startOfToday,
      lte: endOfToday,
    };
  } else if (filter === "overdue") {
    whereClause.isCompleted = false;
    whereClause.nextFollowUpDate = {
      lt: startOfToday,
    };
  } else if (filter === "upcoming") {
    whereClause.isCompleted = false;
    whereClause.nextFollowUpDate = {
      gt: endOfToday,
    };
  } else if (filter === "completed") {
    whereClause.isCompleted = true;
  }

  const followUps = await prisma.followUp.findMany({
    where: whereClause,
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
          currentStatus: true,
          store: { select: { id: true, name: true } },
        },
      },
      salesperson: {
        select: {
          id: true,
          name: true,
          username: true,
        },
      },
      visit: {
        select: {
          id: true,
          visitorId: true,
          productCategory: true,
          modelNumber: true,
        },
      },
    },
    orderBy: { nextFollowUpDate: "asc" },
  });

  return NextResponse.json({ followUps });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const {
      customerId,
      visitId,
      contactMethod = "Phone call",
      outcome,
      notes,
      statusAtFollowUp,
      nextFollowUpDate,
      markPreviousCompleted = true,
    } = body;

    if (!customerId || !notes?.trim() || !outcome?.trim() || !statusAtFollowUp) {
      return NextResponse.json(
        { error: "Customer ID, outcome, conversation notes, and updated status are required" },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    // Salesperson authorization
    if (
      auth.session.role === "SALESPERSON" &&
      customer.assignedSalespersonId !== auth.session.id
    ) {
      return NextResponse.json(
        { error: "Access denied. You can only record follow-ups for your assigned customers." },
        { status: 403 }
      );
    }

    // Mark previous incomplete follow-ups for this customer as completed if requested
    if (markPreviousCompleted) {
      await prisma.followUp.updateMany({
        where: {
          customerId,
          isCompleted: false,
        },
        data: {
          isCompleted: true,
          completedAt: new Date(),
        },
      });
    }

    const parsedNextDate = nextFollowUpDate ? new Date(nextFollowUpDate) : null;

    // Create immutable follow-up entry
    const followUp = await prisma.followUp.create({
      data: {
        customerId,
        visitId: visitId || null,
        salespersonId: auth.session.id,
        contactMethod,
        outcome: outcome.trim(),
        notes: notes.trim(),
        statusAtFollowUp,
        nextFollowUpDate: parsedNextDate,
        isCompleted: false,
      },
      include: {
        customer: true,
        salesperson: { select: { id: true, name: true } },
      },
    });

    // Update customer's currentStatus
    await prisma.customer.update({
      where: { id: customerId },
      data: {
        currentStatus: statusAtFollowUp,
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "LOG_FOLLOW_UP",
      entityType: "FOLLOW_UP",
      entityId: followUp.id,
      details: {
        customerName: customer.name,
        contactMethod,
        outcome,
        statusAtFollowUp,
        nextFollowUpDate: parsedNextDate,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Follow-up logged successfully",
      followUp,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to record follow-up", details: error.message },
      { status: 500 }
    );
  }
}
