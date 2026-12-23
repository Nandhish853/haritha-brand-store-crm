import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const stores = await prisma.store.findMany({
    include: {
      _count: {
        select: {
          users: true,
          customers: true,
          visits: true,
          sales: true,
        },
      },
      sales: {
        select: {
          amount: true,
        },
      },
      users: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          role: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const formatted = stores.map((s) => {
    const totalRevenue = s.sales.reduce((sum, item) => sum + item.amount, 0);
    return {
      id: s.id,
      name: s.name,
      code: s.code,
      address: s.address,
      phone: s.phone,
      isActive: s.isActive,
      usersCount: s._count.users,
      customersCount: s._count.customers,
      visitsCount: s._count.visits,
      salesCount: s._count.sales,
      totalRevenue,
      activeStaff: s.users,
    };
  });

  return NextResponse.json({ stores: formatted });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const { name, code, address, phone } = body;

    if (!name?.trim() || !code?.trim() || !address?.trim() || !phone?.trim()) {
      return NextResponse.json(
        { error: "Store name, unique store code, address, and phone number are required" },
        { status: 400 }
      );
    }

    const cleanCode = code.toUpperCase().trim();
    const existing = await prisma.store.findFirst({
      where: {
        OR: [{ code: cleanCode }, { name: name.trim() }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A store with this name or code already exists" },
        { status: 409 }
      );
    }

    const store = await prisma.store.create({
      data: {
        name: name.trim(),
        code: cleanCode,
        address: address.trim(),
        phone: phone.trim(),
        isActive: true,
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "CREATE_STORE",
      entityType: "STORE",
      entityId: store.id,
      details: { name: store.name, code: store.code },
    });

    return NextResponse.json({
      success: true,
      message: `Store ${store.name} created successfully`,
      store,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to create store", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const { id, name, address, phone, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "Store ID is required" }, { status: 400 });
    }

    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) {
      return NextResponse.json({ error: "Store not found" }, { status: 404 });
    }

    const updated = await prisma.store.update({
      where: { id },
      data: {
        name: name ? name.trim() : store.name,
        address: address ? address.trim() : store.address,
        phone: phone ? phone.trim() : store.phone,
        isActive: isActive !== undefined ? Boolean(isActive) : store.isActive,
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "UPDATE_STORE",
      entityType: "STORE",
      entityId: id,
      details: { name: updated.name, isActive: updated.isActive },
    });

    return NextResponse.json({
      success: true,
      message: `Store ${updated.name} updated successfully`,
      store: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to update store", details: error.message },
      { status: 500 }
    );
  }
}
