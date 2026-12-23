import { NextRequest, NextResponse } from "next/server";
import { resetRateLimitsForUser, clearAllRateLimits, getRateLimitStatus } from "@/lib/rate-limiter";

export async function POST(req: NextRequest) {
  try {
    let username = "admin";
    try {
      const body = await req.json();
      if (body.username) username = body.username;
    } catch {
      // fallback to query or default admin
    }

    resetRateLimitsForUser(username);
    clearAllRateLimits();

    return NextResponse.json({
      success: true,
      message: `Login lockout and attempt counters reset for all users and "${username}". You may log in now.`,
      userStatus: getRateLimitStatus(username)
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get("username") || "admin";
  const reset = searchParams.get("reset");

  if (reset === "true" || reset === "1") {
    resetRateLimitsForUser(username);
    clearAllRateLimits();
    return NextResponse.json({
      success: true,
      message: `Lockout reset for all accounts and "${username}". You can now log in immediately.`,
      status: getRateLimitStatus(username)
    });
  }

  const status = getRateLimitStatus(username);
  return NextResponse.json({
    username,
    lockoutStatus: status,
    instructions: "Send POST or visit ?reset=true to clear the lockout for this account."
  });
}
