import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth, hashPassword } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const storeId = searchParams.get("storeId");
  const activeOnly = searchParams.get("activeOnly") === "true";

  const whereClause: any = {
    role: "SALESPERSON",
  };

  if (activeOnly) {
    whereClause.isActive = true;
  }

  if (storeId) {
    whereClause.storeId = storeId;
  }

  // If requesting user is salesperson, only return active salespeople in their store for assignment options
  if (auth.session.role === "SALESPERSON") {
    whereClause.isActive = true;
    if (auth.session.storeId) {
      whereClause.storeId = auth.session.storeId;
    }
  }

  const salespeople = await prisma.user.findMany({
    where: whereClause,
    select: {
      id: true,
      username: true,
      name: true,
      email: true,
      isActive: true,
      lastLogin: true,
      storeId: true,
      store: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      _count: {
        select: {
          assignedCustomers: true,
          assignedVisits: true,
          followUps: true,
          sales: true,
        },
      },
      sales: {
        select: {
          amount: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const formatted = salespeople.map((sp) => {
    const totalSalesAmount = sp.sales.reduce((sum, s) => sum + s.amount, 0);
    return {
      id: sp.id,
      username: sp.username,
      name: sp.name,
      email: sp.email,
      isActive: sp.isActive,
      lastLogin: sp.lastLogin,
      storeId: sp.storeId,
      store: sp.store,
      customersCount: sp._count.assignedCustomers,
      visitsCount: sp._count.assignedVisits,
      followUpsCount: sp._count.followUps,
      salesCount: sp._count.sales,
      totalSalesAmount,
    };
  });

  return NextResponse.json({ salespeople: formatted });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ["ADMIN"]);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const { name, username, email, password, storeId } = body;

    if (!name?.trim() || !username?.trim() || !email?.trim() || !password) {
      return NextResponse.json(
        { error: "Name, username, email, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 }
      );
    }

    const cleanUsername = username.toLowerCase().trim();
    const cleanEmail = email.toLowerCase().trim();

    // Check unique constraints
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ username: cleanUsername }, { email: cleanEmail }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A user with this username or email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const newUser = await prisma.user.create({
      data: {
        name: name.trim(),
        username: cleanUsername,
        email: cleanEmail,
        passwordHash,
        role: "SALESPERSON",
        storeId: storeId || null,
        isActive: true,
      },
      include: {
        store: true,
      },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "CREATE_SALESPERSON",
      entityType: "USER",
      entityId: newUser.id,
      details: { username: newUser.username, name: newUser.name, store: newUser.store?.name },
    });

    return NextResponse.json({
      success: true,
      message: `Salesperson ${newUser.name} created successfully`,
      salesperson: {
        id: newUser.id,
        name: newUser.name,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        store: newUser.store,
        isActive: newUser.isActive,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to create salesperson", details: error.message },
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
    const { id, name, email, storeId, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: name ? name.trim() : user.name,
        email: email ? email.toLowerCase().trim() : user.email,
        storeId: storeId !== undefined ? storeId : user.storeId,
        isActive: isActive !== undefined ? Boolean(isActive) : user.isActive,
      },
      include: { store: true },
    });

    await logAuditEvent({
      userId: auth.session.id,
      action: "UPDATE_SALESPERSON",
      entityType: "USER",
      entityId: id,
      details: { name: updated.name, isActive: updated.isActive, store: updated.store?.name },
    });

    return NextResponse.json({
      success: true,
      message: "Salesperson account updated successfully",
      salesperson: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to update salesperson", details: error.message },
      { status: 500 }
    );
  }
}
