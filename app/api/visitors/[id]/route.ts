import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

interface RouteParams {
  params: { id: string };
}

// GET: Fetch single visit details with products and customer
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requireAuth(req);
    if (auth.error || !auth.session) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = params;

    const visit = await prisma.visit.findFirst({
      where: {
        OR: [{ id }, { visitorId: id }],
      },
      include: {
        customer: true,
        store: { select: { id: true, name: true, code: true, phone: true } },
        assignedSalesperson: { select: { id: true, name: true, username: true, email: true } },
        registeredBy: { select: { id: true, name: true, username: true } },
        products: { orderBy: { slNo: "asc" } },
        followUps: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!visit) {
      return NextResponse.json({ error: "Visitor record not found." }, { status: 404 });
    }

    // Role-based boundary check
    if (auth.session.role === "SALESPERSON") {
      const isAssigned =
        visit.assignedSalespersonId === auth.session.id ||
        visit.customer?.assignedSalespersonId === auth.session.id;

      if (!isAssigned) {
        return NextResponse.json(
          { error: "Access denied. You can only access visitor records assigned to you." },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ visit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Stage 2 Completion & Full Update
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const auth = await requireAuth(req);
    if (auth.error || !auth.session) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = params;
    const body = await req.json();

    const existingVisit = await prisma.visit.findFirst({
      where: { OR: [{ id }, { visitorId: id }] },
      include: { customer: true },
    });

    if (!existingVisit) {
      return NextResponse.json({ error: "Visitor record not found." }, { status: 404 });
    }

    // Role-based boundary check
    if (auth.session.role === "SALESPERSON") {
      const isAssigned =
        existingVisit.assignedSalespersonId === auth.session.id ||
        existingVisit.customer?.assignedSalespersonId === auth.session.id;

      if (!isAssigned) {
        return NextResponse.json(
          { error: "Access denied. You can only modify visitor records assigned to you." },
          { status: 403 }
        );
      }
    }

    const {
      products,
      budgetRange,
      budget,
      budgetNotes,
      estimatedValue,
      quotationShared,
      quotationNumber,
      quotationDate,
      quotationAmount,
      quotationNotes,
      followUp1Date,
      followUp1Outcome,
      followUp2Date,
      followUp2Outcome,
      nextFollowUpDate,
      followUpStatus,
      remarks,
      currentStatus,
      lostReason,
      // optional customer field updates
      alternatePhone,
      email,
      siteAddress,
      billingAddress,
      architect,
      kitchenVendor,
      builderProject,
      purchaseTimeline,
      preferredContact,
    } = body;

    // Use transaction to ensure data integrity
    const updatedVisit = await prisma.$transaction(async (tx) => {
      // 1. Update customer profile details & status
      if (existingVisit.customerId) {
        await tx.customer.update({
          where: { id: existingVisit.customerId },
          data: {
            currentStatus: currentStatus || existingVisit.customer.currentStatus,
            lostReason: currentStatus === "Lost" ? lostReason || null : null,
            alternatePhone: alternatePhone !== undefined ? alternatePhone : existingVisit.customer.alternatePhone,
            email: email !== undefined ? email : existingVisit.customer.email,
            siteAddress: siteAddress !== undefined ? siteAddress : existingVisit.customer.siteAddress,
            billingAddress: billingAddress !== undefined ? billingAddress : existingVisit.customer.billingAddress,
            architect: architect !== undefined ? architect : existingVisit.customer.architect,
            kitchenVendor: kitchenVendor !== undefined ? kitchenVendor : existingVisit.customer.kitchenVendor,
            builderProject: builderProject !== undefined ? builderProject : existingVisit.customer.builderProject,
            preferredContact: preferredContact !== undefined ? preferredContact : existingVisit.customer.preferredContact,
          },
        });
      }

      // 2. Manage Product rows
      if (Array.isArray(products)) {
        // Remove existing products
        await tx.visitProduct.deleteMany({
          where: { visitId: existingVisit.id },
        });

        // Insert new product rows
        const validProducts = products.filter(
          (p: any) =>
            (p.productCategory && p.productCategory.trim()) ||
            (p.modelRequirement && p.modelRequirement.trim()) ||
            (p.customProduct && p.customProduct.trim())
        );

        if (validProducts.length > 0) {
          await tx.visitProduct.createMany({
            data: validProducts.map((p: any, idx: number) => ({
              visitId: existingVisit.id,
              slNo: idx + 1,
              productCategory: p.productCategory || "Other",
              customProduct: p.customProduct?.trim() || null,
              modelRequirement: p.modelRequirement?.trim() || "Requirement noted",
              pdiCallNo: p.pdiCallNo?.trim() || null,
              installationCallNo: p.installationCallNo?.trim() || null,
              demoCallNo: p.demoCallNo?.trim() || null,
            })),
          });
        }
      }

      // 3. Record Follow-up log entry if follow-up details are provided
      if (followUp1Outcome || followUp2Outcome || nextFollowUpDate) {
        const latestOutcome = followUp2Outcome || followUp1Outcome || "Follow-up discussion updated";
        await tx.followUp.create({
          data: {
            customerId: existingVisit.customerId,
            visitId: existingVisit.id,
            salespersonId: auth.session!.id,
            contactMethod: preferredContact || "Phone call",
            outcome: latestOutcome,
            notes: remarks || "Internal follow-up progress logged via Stage 2 editor.",
            statusAtFollowUp: followUpStatus || currentStatus || "In Progress",
            nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null,
            isCompleted: Boolean(currentStatus === "Converted" || currentStatus === "Lost"),
          },
        });
      }

      // 4. Update the Visit record
      return await tx.visit.update({
        where: { id: existingVisit.id },
        data: {
          stage: "STAGE_2", // Marked Stage 2 Complete
          productCategory:
            Array.isArray(products) && products.length > 0
              ? products[0].productCategory
              : existingVisit.productCategory,
          requirements:
            Array.isArray(products) && products.length > 0
              ? products.map((p: any) => p.modelRequirement).filter(Boolean).join("; ")
              : existingVisit.requirements,
          budgetRange: budgetRange !== undefined ? budgetRange : existingVisit.budgetRange,
          budget: budget !== undefined ? budget : existingVisit.budget,
          budgetNotes: budgetNotes !== undefined ? budgetNotes : existingVisit.budgetNotes,
          purchaseTimeline: purchaseTimeline !== undefined ? purchaseTimeline : existingVisit.purchaseTimeline,
          estimatedValue: estimatedValue ? parseFloat(estimatedValue) : null,
          quotationShared: Boolean(quotationShared),
          quotationNumber: quotationShared ? quotationNumber?.trim() || null : null,
          quotationDate: quotationShared && quotationDate ? new Date(quotationDate) : null,
          quotationAmount: quotationShared && quotationAmount ? parseFloat(quotationAmount) : null,
          quotationNotes: quotationShared ? quotationNotes?.trim() || null : null,
          followUp1Date: followUp1Date ? new Date(followUp1Date) : null,
          followUp1Outcome: followUp1Outcome?.trim() || null,
          followUp2Date: followUp2Date ? new Date(followUp2Date) : null,
          followUp2Outcome: followUp2Outcome?.trim() || null,
          nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null,
          followUpStatus: followUpStatus || null,
          remarks: remarks?.trim() || existingVisit.remarks,
        },
        include: {
          customer: true,
          products: { orderBy: { slNo: "asc" } },
          followUps: { orderBy: { createdAt: "desc" } },
        },
      });
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "COMPLETE_STAGE_2_FORM",
      entityType: "VISIT",
      entityId: updatedVisit.id,
      details: {
        visitorId: updatedVisit.visitorId,
        customerName: updatedVisit.customer.name,
        productsCount: updatedVisit.products.length,
        status: currentStatus,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Stage 2 visitor details and follow-ups successfully updated.",
      visit: updatedVisit,
    });
  } catch (error: any) {
    console.error("Update visitor error:", error);
    return NextResponse.json(
      { error: "Failed to update visitor details.", details: error.message },
      { status: 500 }
    );
  }
}
