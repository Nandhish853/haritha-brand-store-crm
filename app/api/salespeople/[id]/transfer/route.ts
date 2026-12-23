import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: sourceSalespersonId } = params;

  try {
    const body = await req.json();
    const { targetSalespersonId, reason, deactivateSource = false } = body;

    if (!targetSalespersonId) {
      return NextResponse.json(
        { error: "Target salesperson ID is required" },
        { status: 400 }
      );
    }

    if (sourceSalespersonId === targetSalespersonId) {
      return NextResponse.json(
        { error: "Source and target salespeople cannot be the same" },
        { status: 400 }
      );
    }

    const [sourceUser, targetUser] = await Promise.all([
      prisma.user.findUnique({ where: { id: sourceSalespersonId } }),
      prisma.user.findUnique({ where: { id: targetSalespersonId } }),
    ]);

    if (!sourceUser || !targetUser) {
      return NextResponse.json(
        { error: "Source or target salesperson not found" },
        { status: 404 }
      );
    }

    if (!targetUser.isActive) {
      return NextResponse.json(
        { error: "Target salesperson account must be active" },
        { status: 400 }
      );
    }

    // Find all active customers assigned to sourceUser (excluding Purchased/Lost if desired, or all assigned)
    const assignedCustomers = await prisma.customer.findMany({
      where: {
        assignedSalespersonId: sourceSalespersonId,
        currentStatus: { notIn: ["Purchased", "Lost"] },
      },
    });

    if (assignedCustomers.length === 0) {
      // If deactivating anyway:
      if (deactivateSource) {
        await prisma.user.update({
          where: { id: sourceSalespersonId },
          data: { isActive: false },
        });
      }
      return NextResponse.json({
        success: true,
        message: "No active customers found to transfer. Account updated.",
        transferredCount: 0,
      });
    }

    // Create assignment history and update customers
    for (const cust of assignedCustomers) {
      await prisma.assignmentHistory.create({
        data: {
          customerId: cust.id,
          previousSalespersonId: sourceSalespersonId,
          newSalespersonId: targetSalespersonId,
          assignedById: auth.session.id,
          reason: reason || `Bulk transfer from ${sourceUser.name} to ${targetUser.name}`,
        },
      });

      await prisma.customer.update({
        where: { id: cust.id },
        data: { assignedSalespersonId: targetSalespersonId },
      });
    }

    if (deactivateSource) {
      await prisma.user.update({
        where: { id: sourceSalespersonId },
        data: { isActive: false },
      });
    }

    await logAuditEvent({
      userId: auth.session.id,
      action: "BULK_TRANSFER_CUSTOMERS",
      entityType: "USER",
      entityId: sourceSalespersonId,
      details: {
        fromSalesperson: sourceUser.name,
        toSalesperson: targetUser.name,
        transferredCount: assignedCustomers.length,
        deactivatedSource: deactivateSource,
        reason,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully transferred ${assignedCustomers.length} active customer(s) to ${targetUser.name}`,
      transferredCount: assignedCustomers.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to transfer customers", details: error.message },
      { status: 500 }
    );
  }
}
