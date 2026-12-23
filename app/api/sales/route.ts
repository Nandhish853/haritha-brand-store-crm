import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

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
      productSold,
      category,
      invoiceNumber,
      amount,
      purchaseDate,
      notes,
    } = body;

    if (!customerId || !productSold?.trim() || !category || amount === undefined) {
      return NextResponse.json(
        { error: "Customer ID, product sold, category, and sales amount are required" },
        { status: 400 }
      );
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 0) {
      return NextResponse.json(
        { error: "Sales amount must be a positive number" },
        { status: 400 }
      );
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: { store: true },
    });

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    // Salesperson authorization
    if (
      auth.session.role === "SALESPERSON" &&
      customer.assignedSalespersonId !== auth.session.id
    ) {
      return NextResponse.json(
        { error: "Access denied. You can only record purchases for your assigned customers." },
        { status: 403 }
      );
    }

    const saleDate = purchaseDate ? new Date(purchaseDate) : new Date();

    // Create Sale record
    const sale = await prisma.sale.create({
      data: {
        customerId,
        visitId: visitId || null,
        salespersonId: auth.session.id,
        storeId: customer.storeId,
        productSold: productSold.trim(),
        category,
        invoiceNumber: invoiceNumber?.trim() || null,
        amount: numAmount,
        purchaseDate: saleDate,
        notes: notes?.trim() || null,
      },
      include: {
        customer: true,
        salesperson: { select: { id: true, name: true } },
        store: { select: { id: true, name: true } },
      },
    });

    // Update customer status to Purchased
    await prisma.customer.update({
      where: { id: customerId },
      data: {
        currentStatus: "Purchased",
      },
    });

    // Mark pending follow-ups as completed with purchased note
    await prisma.followUp.updateMany({
      where: { customerId, isCompleted: false },
      data: {
        isCompleted: true,
        completedAt: new Date(),
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "RECORD_PURCHASE",
      entityType: "SALE",
      entityId: sale.id,
      details: {
        customerName: customer.name,
        productSold,
        amount: numAmount,
        invoiceNumber,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Purchase recorded successfully for ₹${numAmount.toLocaleString("en-IN")}`,
      sale,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to record purchase", details: error.message },
      { status: 500 }
    );
  }
}
