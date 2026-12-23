import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = params;

  try {
    const body = await req.json();
    const { newSalespersonId, reason } = body;

    if (!newSalespersonId) {
      return NextResponse.json(
        { error: "New salesperson ID is required" },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: { assignedSalesperson: true },
    });

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const newSalesperson = await prisma.user.findUnique({
      where: { id: newSalespersonId },
    });

    if (!newSalesperson || !newSalesperson.isActive) {
      return NextResponse.json(
        { error: "Selected salesperson does not exist or is inactive" },
        { status: 400 }
      );
    }

    const prevSalespersonId = customer.assignedSalespersonId;

    // Create assignment history entry
    await prisma.assignmentHistory.create({
      data: {
        customerId: customer.id,
        previousSalespersonId: prevSalespersonId,
        newSalespersonId: newSalesperson.id,
        assignedById: auth.session.id,
        reason: reason || "Administrative reassignment",
      },
    });

    // Update customer's assigned salesperson (and store branch if salesperson has one)
    const updatedCustomer = await prisma.customer.update({
      where: { id: customer.id },
      data: {
        assignedSalespersonId: newSalesperson.id,
        ...(newSalesperson.storeId ? { storeId: newSalesperson.storeId } : {}),
      },
      include: {
        assignedSalesperson: { select: { id: true, name: true, username: true } },
      },
    });

    // Update all visits belonging to this customer to maintain complete record ownership
    await prisma.visit.updateMany({
      where: { customerId: customer.id },
      data: {
        assignedSalespersonId: newSalesperson.id,
        ...(newSalesperson.storeId ? { storeId: newSalesperson.storeId } : {}),
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "REASSIGN_CUSTOMER",
      entityType: "CUSTOMER",
      entityId: customer.id,
      details: {
        customerName: customer.name,
        fromSalespersonId: prevSalespersonId,
        toSalespersonId: newSalesperson.id,
        toSalespersonName: newSalesperson.name,
        reason,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Customer ${customer.name} successfully reassigned to ${newSalesperson.name}`,
      customer: updatedCustomer,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to reassign customer", details: error.message },
      { status: 500 }
    );
  }
}
