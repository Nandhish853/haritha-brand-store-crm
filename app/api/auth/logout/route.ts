import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookie, getSessionFromRequest } from "@/lib/auth";
import { logAuditEvent } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);

  if (session) {
    await logAuditEvent({
      userId: session.id,
      action: "LOGOUT",
      entityType: "USER",
      entityId: session.id,
      details: { role: session.role },
    });
  }

  const response = NextResponse.json({ success: true, message: "Logged out successfully" });
  clearAuthCookie(response);
  return response;
}
