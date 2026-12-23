import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyPassword, signToken, setAuthCookie } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";
import {
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
} from "@/lib/rate-limiter";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    const cleanUsername = username.toLowerCase().trim();
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rateLimitKey = `${cleanUsername}:${ip}`;

    const limit = checkRateLimit(rateLimitKey);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please try again after ${limit.remainingMinutes} minutes.`,
        },
        { status: 429 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: cleanUsername },
          { email: cleanUsername },
        ],
      },
      include: {
        store: true,
      },
    });

    if (!user) {
      recordFailedAttempt(rateLimitKey);
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "Account is inactive. Please contact the administrator." },
        { status: 403 }
      );
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      recordFailedAttempt(rateLimitKey);
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    // Reset rate limit counter upon successful authentication
    resetRateLimit(rateLimitKey);

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    await logAuditEvent({
      userId: user.id,
      action: "LOGIN",
      entityType: "USER",
      entityId: user.id,
      ipAddress: ip,
      details: { role: user.role, store: user.store?.name || "All Stores" },
    });

    const token = signToken({
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role as "ADMIN" | "SALESPERSON",
      storeId: user.storeId,
      storeName: user.store?.name || null,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
        storeId: user.storeId,
        storeName: user.store?.name || null,
      },
    });

    setAuthCookie(response, token);
    return response;
  } catch (error: any) {
    return NextResponse.json(
      { error: "Internal server error during authentication", details: error.message },
      { status: 500 }
    );
  }
}
