import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import {
  generateVisitorId,
  isValidIndianMobile,
  cleanIndianMobile,
  isValidEmail,
} from "@/lib/utils";
import { logAuditEvent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim() || "";
  const storeId = searchParams.get("storeId");
  const salespersonId = searchParams.get("salespersonId");
  const productCategory = searchParams.get("productCategory");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "50", 10);

  const whereClause: any = {};

  // Role-based restrictions: salesperson can only view their own assigned visitors unless admin
  if (auth.session.role === "SALESPERSON") {
    whereClause.assignedSalespersonId = auth.session.id;
  } else if (salespersonId) {
    whereClause.assignedSalespersonId = salespersonId;
  }

  if (storeId) {
    whereClause.storeId = storeId;
  }

  if (productCategory) {
    whereClause.OR = [
      { productCategory: productCategory },
      { products: { some: { productCategory: productCategory } } },
    ];
  }

  if (startDate || endDate) {
    whereClause.visitDate = {};
    if (startDate) {
      whereClause.visitDate.gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      whereClause.visitDate.lte = end;
    }
  }

  if (search) {
    whereClause.OR = [
      { visitorId: { contains: search } },
      { customer: { name: { contains: search } } },
      { customer: { phone: { contains: search } } },
      { customer: { alternatePhone: { contains: search } } },
      { customer: { email: { contains: search } } },
      { customer: { siteAddress: { contains: search } } },
      { customer: { billingAddress: { contains: search } } },
      { customer: { architect: { contains: search } } },
      { customer: { kitchenVendor: { contains: search } } },
      { customer: { builderProject: { contains: search } } },
      { remarks: { contains: search } },
      { modelNumber: { contains: search } },
      { requirements: { contains: search } },
      { products: { some: { modelRequirement: { contains: search } } } },
      { products: { some: { customProduct: { contains: search } } } },
    ];
  }

  const [total, visits] = await Promise.all([
    prisma.visit.count({ where: whereClause }),
    prisma.visit.findMany({
      where: whereClause,
      include: {
        customer: true,
        store: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        assignedSalesperson: {
          select: {
            id: true,
            name: true,
            username: true,
          },
        },
        registeredBy: {
          select: {
            id: true,
            name: true,
          },
        },
        products: {
          orderBy: { slNo: "asc" },
        },
        followUps: {
          orderBy: { createdAt: "desc" },
          take: 2,
          select: {
            id: true,
            nextFollowUpDate: true,
            contactMethod: true,
            outcome: true,
            notes: true,
            statusAtFollowUp: true,
            isCompleted: true,
            createdAt: true,
          },
        },
      },
      orderBy: { visitDate: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({
    visits,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const {
      // Header
      customVisitorId,
      visitDate,

      // Customer Details
      name,
      phone,
      alternatePhone,
      email,
      siteAddress,
      billingAddress,
      architect,
      kitchenVendor,
      builderProject,

      // Preferences
      purchaseTimeline = "Immediate",
      preferredContact = "Call",
      consentGiven = true,

      // Logistics
      storeId,
      assignedSalespersonId,

      // Multiple Products
      products = [],

      // Follow-up Management
      followUps = [],

      // Remarks & Consultation Notes
      remarks,
      notes,

      // Estimated Value & Quotation
      estimatedValue,
      quotationShared = false,
      quotationNumber,
      quotationDate,
      quotationAmount,
      quotationNotes,

      // Duplicate flow
      isRepeatVisit = false,
      existingCustomerId,
    } = body;

    // 1. Mandatory Validations
    if (!name?.trim()) {
      return NextResponse.json(
        { error: "Customer Name is required." },
        { status: 400 }
      );
    }

    if (!phone?.trim()) {
      return NextResponse.json(
        { error: "Mobile Number is required." },
        { status: 400 }
      );
    }

    if (!isValidIndianMobile(phone)) {
      return NextResponse.json(
        { error: "Please provide a valid 10-digit Indian mobile number (e.g. 9876543210)." },
        { status: 400 }
      );
    }

    if (alternatePhone && !isValidIndianMobile(alternatePhone)) {
      return NextResponse.json(
        { error: "Alternate phone must be a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    if (email && !isValidEmail(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const cleanPhone = cleanIndianMobile(phone);
    const cleanAltPhone = alternatePhone ? cleanIndianMobile(alternatePhone) : null;

    // Filter valid products (rows that have either a product category or model requirement)
    const validProducts = Array.isArray(products)
      ? products
          .filter((p: any) => p && (p.productCategory?.trim() || p.modelRequirement?.trim()))
          .map((p: any, idx: number) => ({
            slNo: idx + 1,
            productCategory: p.productCategory || "Other",
            customProduct: p.customProduct?.trim() || null,
            modelRequirement: p.modelRequirement?.trim() || "Requirement noted during consultation",
            pdiCallNo: p.pdiCallNo?.trim() || null,
            installationCallNo: p.installationCallNo?.trim() || null,
            demoCallNo: p.demoCallNo?.trim() || null,
          }))
      : [];

    if (validProducts.length === 0) {
      // If no explicit product was filled in the table, provide a default row
      validProducts.push({
        slNo: 1,
        productCategory: "Other",
        customProduct: "General Appliance Consultation",
        modelRequirement: "General showroom inquiry",
        pdiCallNo: null,
        installationCallNo: null,
        demoCallNo: null,
      });
    }

    // 2. Determine target store
    let targetStoreId = storeId;
    if (!targetStoreId) {
      if (auth.session.storeId) {
        targetStoreId = auth.session.storeId;
      } else {
        const firstStore = await prisma.store.findFirst({ where: { isActive: true } });
        if (!firstStore) {
          return NextResponse.json({ error: "No active store found." }, { status: 400 });
        }
        targetStoreId = firstStore.id;
      }
    }

    // 3. Determine assigned salesperson (salesperson users cannot reassign to others unless admin)
    let targetSalespersonId = assignedSalespersonId;
    if (auth.session.role === "SALESPERSON") {
      targetSalespersonId = auth.session.id;
    } else if (!targetSalespersonId) {
      const storeSalesperson = await prisma.user.findFirst({
        where: { storeId: targetStoreId, isActive: true, role: "SALESPERSON" },
      });
      targetSalespersonId = storeSalesperson ? storeSalesperson.id : auth.session.id;
    }

    // 4. Duplicate Customer Check
    let customer = null;
    if (existingCustomerId) {
      customer = await prisma.customer.findUnique({ where: { id: existingCustomerId } });
    } else {
      customer = await prisma.customer.findFirst({
        where: {
          OR: [{ phone: cleanPhone }, { phone: phone.trim() }],
        },
      });
    }

    let isRepeat = false;

    if (customer) {
      if (!isRepeatVisit && !existingCustomerId) {
        // Return 409 DUPLICATE_DETECTED warning without creating duplicate record
        return NextResponse.json(
          {
            error: "DUPLICATE_DETECTED",
            message: `Customer already exists with mobile number ${cleanPhone}.`,
            customer: {
              id: customer.id,
              name: customer.name,
              phone: customer.phone,
              alternatePhone: customer.alternatePhone,
              email: customer.email,
              siteAddress: customer.siteAddress,
              billingAddress: customer.billingAddress,
              architect: customer.architect,
              kitchenVendor: customer.kitchenVendor,
              builderProject: customer.builderProject,
              storeId: customer.storeId,
              assignedSalespersonId: customer.assignedSalespersonId,
            },
          },
          { status: 409 }
        );
      }

      // Existing customer repeat visit
      isRepeat = true;

      // Handle salesperson reassignment if changed
      if (targetSalespersonId && customer.assignedSalespersonId !== targetSalespersonId) {
        await prisma.assignmentHistory.create({
          data: {
            customerId: customer.id,
            previousSalespersonId: customer.assignedSalespersonId,
            newSalespersonId: targetSalespersonId,
            assignedById: auth.session.id,
            reason: "Updated during repeat showroom visit",
          },
        });
      }

      // Update customer details with latest provided addresses & information
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: {
          name: name.trim(),
          alternatePhone: cleanAltPhone || customer.alternatePhone,
          email: email?.trim() || customer.email,
          siteAddress: siteAddress?.trim() || customer.siteAddress,
          billingAddress: billingAddress?.trim() || customer.billingAddress,
          architect: architect?.trim() || customer.architect,
          kitchenVendor: kitchenVendor?.trim() || customer.kitchenVendor,
          builderProject: builderProject?.trim() || customer.builderProject,
          preferredContact: preferredContact || customer.preferredContact,
          assignedSalespersonId: targetSalespersonId || customer.assignedSalespersonId,
          storeId: targetStoreId,
          currentStatus: "Interested", // Re-activate status on repeat visit
          notes: remarks ? `${customer.notes || ""}\n[Repeat Visit ${new Date().toLocaleDateString()}]: ${remarks}` : customer.notes,
        },
      });
    } else {
      // Create brand new customer
      customer = await prisma.customer.create({
        data: {
          name: name.trim(),
          phone: cleanPhone,
          alternatePhone: cleanAltPhone,
          email: email?.trim() || null,
          siteAddress: siteAddress?.trim() || null,
          billingAddress: billingAddress?.trim() || null,
          architect: architect?.trim() || null,
          kitchenVendor: kitchenVendor?.trim() || null,
          builderProject: builderProject?.trim() || null,
          preferredContact: preferredContact || "Call",
          consentGiven: Boolean(consentGiven),
          storeId: targetStoreId,
          assignedSalespersonId: targetSalespersonId,
          currentStatus: "New",
          notes: remarks?.trim() || notes?.trim() || null,
        },
      });

      // Record initial salesperson assignment history
      if (targetSalespersonId) {
        await prisma.assignmentHistory.create({
          data: {
            customerId: customer.id,
            newSalespersonId: targetSalespersonId,
            assignedById: auth.session.id,
            reason: "Initial registration assignment",
          },
        });
      }
    }

    // 5. Generate Unique Visitor ID
    let visitorId = customVisitorId?.trim() || generateVisitorId();
    let collision = await prisma.visit.findUnique({ where: { visitorId } });
    while (collision) {
      visitorId = generateVisitorId();
      collision = await prisma.visit.findUnique({ where: { visitorId } });
    }

    // Parse estimated value and quotation details
    const parsedEstimatedValue = estimatedValue ? parseFloat(String(estimatedValue).replace(/[^\d.]/g, "")) : null;
    const isQuotationShared = quotationShared === true || quotationShared === "Yes" || quotationShared === "yes";
    const parsedQuotationAmount = quotationAmount ? parseFloat(String(quotationAmount).replace(/[^\d.]/g, "")) : null;

    // Primary product summary for backward compatibility
    const primaryProductCategory = validProducts[0]?.productCategory || "Multiple Products";
    const primaryModelNumber = validProducts.map((p) => p.modelRequirement).filter(Boolean).slice(0, 3).join(", ");

    // 6. Create Visit Record
    const visit = await prisma.visit.create({
      data: {
        visitorId,
        customerId: customer.id,
        storeId: targetStoreId,
        registeredById: auth.session.id,
        assignedSalespersonId: targetSalespersonId,
        productCategory: primaryProductCategory,
        modelNumber: primaryModelNumber || null,
        requirements: validProducts.map((p) => `${p.productCategory}: ${p.modelRequirement}`).join("; "),
        purchaseTimeline: purchaseTimeline || "Immediate",
        remarks: remarks?.trim() || notes?.trim() || null,
        notes: notes?.trim() || remarks?.trim() || null,
        estimatedValue: isNaN(parsedEstimatedValue as any) ? null : parsedEstimatedValue,
        quotationShared: isQuotationShared,
        quotationNumber: isQuotationShared ? quotationNumber?.trim() || null : null,
        quotationDate: isQuotationShared && quotationDate ? new Date(quotationDate) : null,
        quotationAmount: isQuotationShared && !isNaN(parsedQuotationAmount as any) ? parsedQuotationAmount : null,
        quotationNotes: isQuotationShared ? quotationNotes?.trim() || null : null,
        visitDate: visitDate ? new Date(visitDate) : new Date(),
        isRepeatVisit: isRepeat,
      },
    });

    // 7. Save Multiple Products in VisitProduct table
    const createdProducts = [];
    for (const p of validProducts) {
      const createdProd = await prisma.visitProduct.create({
        data: {
          visitId: visit.id,
          slNo: p.slNo,
          productCategory: p.productCategory,
          customProduct: p.customProduct,
          modelRequirement: p.modelRequirement,
          pdiCallNo: p.pdiCallNo,
          installationCallNo: p.installationCallNo,
          demoCallNo: p.demoCallNo,
        },
      });
      createdProducts.push(createdProd);
    }

    // 8. Save Follow-up Records
    const createdFollowUps = [];
    if (Array.isArray(followUps) && followUps.length > 0) {
      for (const f of followUps) {
        if (f && (f.followUpDate || f.discussion?.trim())) {
          const fDate = f.followUpDate ? new Date(f.followUpDate) : new Date();
          const fNextDate = f.nextFollowUpDate ? new Date(f.nextFollowUpDate) : null;
          const status = f.status || "Pending";

          const createdF = await prisma.followUp.create({
            data: {
              customerId: customer.id,
              visitId: visit.id,
              salespersonId: targetSalespersonId,
              contactMethod: preferredContact || "Phone call",
              outcome: f.discussion?.trim() || "Follow-up scheduled during registration",
              notes: f.discussion?.trim() || `Follow-up on ${validProducts.length} product requirement(s)`,
              statusAtFollowUp: status,
              nextFollowUpDate: fNextDate || fDate,
              isCompleted: status === "Completed",
              completedAt: status === "Completed" ? new Date() : null,
            },
          });
          createdFollowUps.push(createdF);
        }
      }
    }

    // If no follow-ups were supplied, create a standard follow-up scheduled in 2 days
    if (createdFollowUps.length === 0) {
      const defaultNextDate = new Date();
      defaultNextDate.setDate(defaultNextDate.getDate() + 2);

      const defaultFollowUp = await prisma.followUp.create({
        data: {
          customerId: customer.id,
          visitId: visit.id,
          salespersonId: targetSalespersonId,
          contactMethod: preferredContact === "WhatsApp" ? "WhatsApp" : preferredContact === "Email" ? "Email" : "Phone call",
          outcome: isRepeat ? "Repeat store visit — Consultation completed" : "Initial showroom consultation completed",
          notes: `Interested in: ${validProducts.map((p) => p.productCategory).join(", ")}. Follow-up scheduled.`,
          statusAtFollowUp: "Pending",
          nextFollowUpDate: defaultNextDate,
          isCompleted: false,
        },
      });
      createdFollowUps.push(defaultFollowUp);
    }

    // 9. Log Audit Event
    await logAuditEvent({
      userId: auth.session.id,
      action: isRepeat ? "REGISTER_REPEAT_VISIT" : "REGISTER_NEW_VISITOR",
      entityType: "VISIT",
      entityId: visit.id,
      details: {
        visitorId: visit.visitorId,
        customerId: customer.id,
        customerName: customer.name,
        productsCount: createdProducts.length,
        estimatedValue: visit.estimatedValue,
        quotationShared: visit.quotationShared,
        isRepeat,
      },
    });

    // 10. Fetch full enriched visit object to return
    const fullVisit = await prisma.visit.findUnique({
      where: { id: visit.id },
      include: {
        customer: true,
        store: true,
        assignedSalesperson: {
          select: { id: true, name: true, username: true, email: true },
        },
        products: {
          orderBy: { slNo: "asc" },
        },
        followUps: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: isRepeat
        ? `Repeat visit registered successfully for ${customer.name}. Visitor ID: ${visit.visitorId}`
        : `Customer registered successfully under Haritha Enterprises. Visitor ID: ${visit.visitorId}`,
      visit: fullVisit,
      customer,
      products: createdProducts,
      followUps: createdFollowUps,
    });
  } catch (error: any) {
    console.error("Error creating visitor:", error);
    return NextResponse.json(
      { error: "Failed to register visitor", details: error.message },
      { status: 500 }
    );
  }
}
