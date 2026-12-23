import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import prisma from "./prisma";

const JWT_SECRET = process.env.JWT_SECRET || "brand_store_crm_super_secure_session_secret_key_windows_2026";
const TOKEN_COOKIE_NAME = "crm_auth_token";

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: "ADMIN" | "SALESPERSON";
  storeId?: string | null;
  storeName?: string | null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(user: SessionUser): string {
  const expiryHours = parseInt(process.env.SESSION_EXPIRY_HOURS || "12", 10);
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role,
      storeId: user.storeId,
      storeName: user.storeName,
    },
    JWT_SECRET,
    { expiresIn: `${expiryHours}h` }
  );
}

export function verifyToken(token: string): SessionUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as SessionUser;
    return decoded;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(TOKEN_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: NextRequest): SessionUser | null {
  const token = req.cookies.get(TOKEN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function setAuthCookie(response: NextResponse, token: string): void {
  const expiryHours = parseInt(process.env.SESSION_EXPIRY_HOURS || "12", 10);
  response.cookies.set({
    name: TOKEN_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * expiryHours,
  });
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set({
    name: TOKEN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function requireAuth(req: NextRequest, allowedRoles?: string[]) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return { error: "Authentication required", status: 401, session: null };
  }

  // Check if user is still active in database
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { isActive: true, role: true, storeId: true },
  });

  if (!user || !user.isActive) {
    return { error: "User account is deactivated or invalid", status: 403, session: null };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return { error: "Access denied. Insufficient permissions", status: 403, session: null };
  }

  return { error: null, status: 200, session };
}
