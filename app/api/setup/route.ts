import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { hashPassword, signToken, setAuthCookie } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function GET() {
  try {
    const adminCount = await prisma.user.count({
      where: { role: "ADMIN", isActive: true },
    });
    const storeCount = await prisma.store.count();

    return NextResponse.json({
      isConfigured: adminCount > 0,
      adminCount,
      storeCount,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Database connection failed", details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const adminCount = await prisma.user.count({
      where: { role: "ADMIN", isActive: true },
    });

    if (adminCount > 0) {
      return NextResponse.json(
        { error: "Setup has already been completed. System already has an administrator." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { name, username, email, password } = body;

    if (!name || !username || !email || !password) {
      return NextResponse.json(
        { error: "Name, username, email, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long" },
        { status: 400 }
      );
    }

    // Seed default stores if they don't exist
    const defaultStores = [
      { name: "Whitefield", code: "BLR-WF", address: "ITPL Main Rd, Whitefield, Bengaluru, Karnataka 560066", phone: "+91 80 4123 4561" },
      { name: "Battarahalli", code: "BLR-BH", address: "Old Madras Rd, Battarahalli, KR Puram, Bengaluru, Karnataka 560049", phone: "+91 80 4123 4562" },
      { name: "Basavanagudi", code: "BLR-BG", address: "Gandhi Bazaar Main Rd, Basavanagudi, Bengaluru, Karnataka 560004", phone: "+91 80 4123 4563" },
    ];

    for (const store of defaultStores) {
      await prisma.store.upsert({
        where: { code: store.code },
        update: {},
        create: store,
      });
    }

    const passwordHash = await hashPassword(password);

    const adminUser = await prisma.user.create({
      data: {
        name,
        username: username.toLowerCase().trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
    });

    await logAuditEvent({
      userId: adminUser.id,
      action: "INITIAL_SETUP",
      entityType: "SYSTEM",
      details: { message: "Initial administrator account created during setup" },
    });

    const token = signToken({
      id: adminUser.id,
      username: adminUser.username,
      name: adminUser.name,
      email: adminUser.email,
      role: "ADMIN",
    });

    const response = NextResponse.json({
      success: true,
      message: "Admin account and initial store nodes configured successfully",
      user: {
        id: adminUser.id,
        username: adminUser.username,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });

    setAuthCookie(response, token);
    return response;
  } catch (error: any) {
    return NextResponse.json(
      { error: "Failed to initialize setup", details: error.message },
      { status: 500 }
    );
  }
}
