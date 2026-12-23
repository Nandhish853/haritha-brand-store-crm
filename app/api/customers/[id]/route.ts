import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      store: true,
      assignedSalesperson: {
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
        },
      },
      visits: {
        orderBy: { visitDate: "desc" },
        include: {
          registeredBy: { select: { id: true, name: true } },
          assignedSalesperson: { select: { id: true, name: true } },
          store: { select: { id: true, name: true } },
          products: { orderBy: { slNo: "asc" } },
        },
      },
      followUps: {
        orderBy: { createdAt: "desc" },
        include: {
          salesperson: { select: { id: true, name: true } },
          visit: { select: { id: true, visitorId: true, productCategory: true } },
        },
      },
      sales: {
        orderBy: { purchaseDate: "desc" },
        include: {
          salesperson: { select: { id: true, name: true } },
          store: { select: { id: true, name: true } },
        },
      },
      assignmentHistory: {
        orderBy: { createdAt: "desc" },
        include: {
          previousSalesperson: { select: { id: true, name: true } },
          newSalesperson: { select: { id: true, name: true } },
          assignedBy: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  // Permission check: Salesperson can only access their assigned customer
  if (
    auth.session.role === "SALESPERSON" &&
    customer.assignedSalespersonId !== auth.session.id
  ) {
    return NextResponse.json(
      { error: "Access denied. You are not authorized to view this customer's private records." },
      { status: 403 }
    );
  }

  return NextResponse.json({ customer });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = params;
  const customer = await prisma.customer.findUnique({ where: { id } });

  if (!customer) {
    return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  }

  // Permission check
  if (
    auth.session.role === "SALESPERSON" &&
    customer.assignedSalespersonId !== auth.session.id
  ) {
    return NextResponse.json(
      { error: "Access denied. You are not authorized to update this customer's records." },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { name, email, preferredContact, notes, currentStatus, lostReason } = body;

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        name: name ? name.trim() : customer.name,
        email: email !== undefined ? (email ? email.trim() : null) : customer.email,
        preferredContact: preferredContact || customer.preferredContact,
        notes: notes !== undefined ? notes : customer.notes,
        currentStatus: currentStatus || customer.currentStatus,
        lostReason: lostReason !== undefined ? lostReason : customer.lostReason,
      },
      include: {
        store: true,
        assignedSalesperson: { select: { id: true, name: true } },
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "UPDATE_CUSTOMER",
      entityType: "CUSTOMER",
      entityId: id,
      details: { name: updated.name, status: updated.currentStatus },
    });

    return NextResponse.json({ success: true, customer: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to update customer", details: error.message },
      { status: 500 }
    );
  }
}
