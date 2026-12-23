import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  generateVisitorId,
  isValidIndianMobile,
  cleanIndianMobile,
  isValidEmail,
} from "@/lib/utils";
import { logAuditEvent } from "@/lib/audit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      salespersonId,
      name,
      phone,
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

    // 1. Mandatory salesperson selection validation
    if (!salespersonId || typeof salespersonId !== "string" || !salespersonId.trim()) {
      return NextResponse.json(
        { error: "Please select your salesperson." },
        { status: 400 }
      );
    }

    // Verify selected salesperson against database
    const assignedSalesperson = await prisma.user.findFirst({
      where: {
        id: salespersonId.trim(),
        role: "SALESPERSON",
        isActive: true,
      },
      include: { store: true },
    });

    if (!assignedSalesperson) {
      return NextResponse.json(
        { error: "The selected salesperson does not exist or is no longer active. Please choose an active salesperson." },
        { status: 400 }
      );
    }

    const store = assignedSalesperson.store;
    if (!store) {
      return NextResponse.json(
        { error: "The selected salesperson has no assigned store branch." },
        { status: 400 }
      );
    }

    // 2. Mandatory customer details validation
    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "Customer Name is required." },
        { status: 400 }
      );
    }

    if (!phone || typeof phone !== "string" || !phone.trim()) {
      return NextResponse.json(
        { error: "Mobile Number is required." },
        { status: 400 }
      );
    }

    const cleanPhone = cleanIndianMobile(phone);
    if (!isValidIndianMobile(cleanPhone)) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit Indian mobile number." },
        { status: 400 }
      );
    }

    let cleanAltPhone: string | null = null;
    if (alternatePhone && typeof alternatePhone === "string" && alternatePhone.trim()) {
      cleanAltPhone = cleanIndianMobile(alternatePhone);
    }

    if (email && typeof email === "string" && email.trim() && !isValidEmail(email.trim())) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    // 3. Check for existing customer by phone number
    const existingCustomer = await prisma.customer.findUnique({
      where: { phone: cleanPhone },
    });

    let customerId: string;
    let isRepeatVisit = false;

    if (existingCustomer) {
      customerId = existingCustomer.id;
      isRepeatVisit = true;

      // Update existing customer contact details and assign to selected salesperson & store
      await prisma.customer.update({
        where: { id: existingCustomer.id },
        data: {
          name: name.trim(),
          alternatePhone: cleanAltPhone || existingCustomer.alternatePhone,
          email: email?.trim() || existingCustomer.email,
          siteAddress: siteAddress?.trim() || existingCustomer.siteAddress,
          billingAddress: billingAddress?.trim() || existingCustomer.billingAddress,
          architect: architect?.trim() || existingCustomer.architect,
          kitchenVendor: kitchenVendor?.trim() || existingCustomer.kitchenVendor,
          builderProject: builderProject?.trim() || existingCustomer.builderProject,
          preferredContact: preferredContact || existingCustomer.preferredContact,
          assignedSalespersonId: assignedSalesperson.id,
          storeId: store.id,
          // Re-open if closed or keep status active
          currentStatus:
            existingCustomer.currentStatus === "Purchased" ||
            existingCustomer.currentStatus === "Lost"
              ? "New"
              : existingCustomer.currentStatus,
        },
      });
    } else {
      const newCustomer = await prisma.customer.create({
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
          currentStatus: "New",
          source: "WHATSAPP_LINK",
          storeId: store.id,
          assignedSalespersonId: assignedSalesperson.id,
        },
      });
      customerId = newCustomer.id;
    }

    // 4. Generate unique visitor reference number
    const visitorId = generateVisitorId();

    // 5. Create Visit record with Stage 1 status
    const visit = await prisma.visit.create({
      data: {
        visitorId,
        customerId,
        storeId: store.id,
        registeredById: null, // Public customer submission
        assignedSalespersonId: assignedSalesperson.id,
        stage: "STAGE_1", // Awaiting salesperson completion (Stage 2)
        productCategory: "Pending Consultation",
        purchaseTimeline: purchaseTimeline || "Not Decided",
        notes: `Registered via Public Visitor Form with consultant ${assignedSalesperson.name} (${store.name}).`,
        isRepeatVisit,
        visitDate: new Date(),
      },
    });

    // 6. Log audit event
    await logAuditEvent({
      userId: assignedSalesperson.id,
      action: "PUBLIC_VISITOR_REGISTRATION",
      entityType: "VISIT",
      entityId: visit.id,
      details: {
        visitorId,
        customerName: name.trim(),
        phone: cleanPhone,
        isRepeatVisit,
        store: store.name,
        assignedSalespersonId: assignedSalesperson.id,
        assignedSalespersonName: assignedSalesperson.name,
      },
    });

    return NextResponse.json({
      success: true,
      visitorId,
      customerName: name.trim(),
      storeName: store.name,
      assignedSalespersonName: assignedSalesperson.name,
      message: `Thank you for visiting Haritha Enterprises! Your visitor reference number is ${visitorId}. Your consultant ${assignedSalesperson.name} will contact you shortly.`,
    });
  } catch (error: any) {
    console.error("Public visitor registration error:", error);
    return NextResponse.json(
      { error: "Failed to submit visitor details. Please try again.", details: error.message },
      { status: 500 }
    );
  }
}

// GET: Public endpoint to fetch active salespeople and stores for public dropdown
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const ref = searchParams.get("ref");

    // Fetch only active salespeople with their assigned stores
    const salespeople = await prisma.user.findMany({
      where: {
        role: "SALESPERSON",
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        username: true,
        storeId: true,
        store: {
          select: {
            id: true,
            name: true,
            code: true,
            address: true,
          },
        },
      },
      orderBy: [
        { store: { name: "asc" } },
        { name: "asc" },
      ],
    });

    // Fetch active stores
    const stores = await prisma.store.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        code: true,
        address: true,
      },
      orderBy: { name: "asc" },
    });

    // Check if referrer is present to preselect salesperson
    let referrer = null;
    let autoSelectSalespersonId: string | null = null;

    if (ref) {
      const cleanRef = ref.toLowerCase().trim();
      const matchedUser = salespeople.find(
        (sp) =>
          sp.username.toLowerCase() === cleanRef ||
          sp.id.toLowerCase() === cleanRef
      );
      if (matchedUser) {
        referrer = {
          id: matchedUser.id,
          name: matchedUser.name,
          username: matchedUser.username,
          storeName: matchedUser.store?.name,
          storeAddress: matchedUser.store?.address,
        };
        autoSelectSalespersonId = matchedUser.id;
      }
    }

    return NextResponse.json({
      appName: "Haritha Enterprises",
      salespeople: salespeople.map((sp) => ({
        id: sp.id,
        name: sp.name,
        storeId: sp.storeId,
        storeName: sp.store?.name || "Haritha Enterprises",
        storeCode: sp.store?.code || "",
        storeAddress: sp.store?.address || "",
        displayText: `${sp.name} — ${sp.store?.name || "Showroom"}`,
      })),
      stores,
      referrer,
      autoSelectSalespersonId,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
