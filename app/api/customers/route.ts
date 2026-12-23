import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if (auth.error || !auth.session) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim() || "";
  const status = searchParams.get("status");
  const storeId = searchParams.get("storeId");
  const salespersonId = searchParams.get("salespersonId");
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "50", 10);

  const whereClause: any = {};

  if (auth.session.role === "SALESPERSON") {
    whereClause.assignedSalespersonId = auth.session.id;
  } else if (salespersonId) {
    whereClause.assignedSalespersonId = salespersonId;
  }

  if (storeId) {
    whereClause.storeId = storeId;
  }

  if (status) {
    whereClause.currentStatus = status;
  }

  if (search) {
    whereClause.OR = [
      { name: { contains: search } },
      { phone: { contains: search } },
      { email: { contains: search } },
    ];
  }

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where: whereClause }),
    prisma.customer.findMany({
      where: whereClause,
      include: {
        store: { select: { id: true, name: true, code: true } },
        assignedSalesperson: { select: { id: true, name: true, username: true } },
        _count: {
          select: { visits: true, followUps: true, sales: true },
        },
        followUps: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            nextFollowUpDate: true,
            contactMethod: true,
            outcome: true,
            createdAt: true,
          },
        },
        visits: {
          orderBy: { visitDate: "desc" },
          take: 1,
          select: {
            id: true,
            visitorId: true,
            productCategory: true,
            modelNumber: true,
            visitDate: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({
    customers,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}
