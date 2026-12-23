import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const phone = searchParams.get("phone")?.trim();

  if (!phone || phone.length < 5) {
    return NextResponse.json({ exists: false, customer: null });
  }

  // Clean phone number: remove spaces and hyphens
  const cleanPhone = phone.replace(/[\s-]/g, "");

  const customer = await prisma.customer.findFirst({
    where: {
      OR: [
        { phone: cleanPhone },
        { phone: phone },
      ],
    },
    include: {
      store: true,
      assignedSalesperson: {
        select: {
          id: true,
          name: true,
          username: true,
        },
      },
      visits: {
        orderBy: { visitDate: "desc" },
        take: 5,
        include: {
          store: true,
          assignedSalesperson: {
            select: { id: true, name: true },
          },
        },
      },
      followUps: {
        orderBy: { createdAt: "desc" },
        take: 3,
        include: {
          salesperson: { select: { id: true, name: true } },
        },
      },
      _count: {
        select: { visits: true, followUps: true, sales: true },
      },
    },
  });

  if (!customer) {
    return NextResponse.json({ exists: false, customer: null });
  }

  return NextResponse.json({
    exists: true,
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
      preferredContact: customer.preferredContact,
      currentStatus: customer.currentStatus,
      store: customer.store.name,
      storeId: customer.storeId,
      assignedSalesperson: customer.assignedSalesperson
        ? { id: customer.assignedSalesperson.id, name: customer.assignedSalesperson.name }
        : null,
      totalVisits: customer._count.visits,
      totalFollowUps: customer._count.followUps,
      totalPurchases: customer._count.sales,
      recentVisits: customer.visits,
      recentFollowUps: customer.followUps,
    },
  });
}
