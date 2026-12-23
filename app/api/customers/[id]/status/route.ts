import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = params;

  try {
    const body = await req.json();
    const { status, lostReason, notes } = body;

    if (!status) {
      return NextResponse.json({ error: "Status is required" }, { status: 400 });
    }

    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    // Salesperson authorization check
    if (
      auth.session.role === "SALESPERSON" &&
      customer.assignedSalespersonId !== auth.session.id
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        currentStatus: status,
        lostReason: status === "Lost" ? lostReason || "Not specified" : null,
        notes: notes ? `${customer.notes || ""}\n[Status Updated to ${status} on ${new Date().toLocaleDateString()}]: ${notes}` : customer.notes,
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "UPDATE_STATUS",
      entityType: "CUSTOMER",
      entityId: id,
      details: { previousStatus: customer.currentStatus, newStatus: status, lostReason },
    });

    return NextResponse.json({ success: true, customer: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to update customer status", details: error.message },
      { status: 500 }
    );
  }
}
