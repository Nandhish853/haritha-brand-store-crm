import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("crm_auth_token")?.value;

  // Static and public routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/setup") ||
    pathname.startsWith("/setup") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/public") ||
    pathname.startsWith("/visitor-form") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/api/public") ||
    pathname.startsWith("/api/auth/unlock") ||
    pathname === "/salesperson/login"
  ) {
    return NextResponse.next();
  }

  // Allow login API and check API
  if (pathname.startsWith("/api/auth/login")) {
    return NextResponse.next();
  }

  // Parse JWT token payload safely if present (without full crypto verify in edge)
  let sessionPayload: any = null;
  if (token) {
    try {
      const parts = token.split(".");
      if (parts.length === 3) {
        const payloadJson = Buffer.from(parts[1], "base64").toString("utf-8");
        sessionPayload = JSON.parse(payloadJson);
      }
    } catch {
      sessionPayload = null;
    }
  }

  // Redirect to login if unauthenticated on protected routes
  const isProtectedPage =
    pathname.startsWith("/admin") ||
    (pathname.startsWith("/salesperson") && pathname !== "/salesperson/login") ||
    pathname.startsWith("/customers");

  if (isProtectedPage && !sessionPayload) {
    const loginUrl = new URL(
      pathname.startsWith("/salesperson") ? "/salesperson/login" : "/login",
      request.url
    );
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If user is already logged in and visits login pages, redirect to their home
  if ((pathname === "/login" || pathname === "/salesperson/login") && sessionPayload) {
    if (sessionPayload?.role === "ADMIN") {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    } else {
      return NextResponse.redirect(new URL("/salesperson/dashboard", request.url));
    }
  }

  // Role checks: Admin routes require role ADMIN
  if (pathname.startsWith("/admin") && sessionPayload && sessionPayload?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/salesperson/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/salesperson/:path*",
    "/register",
    "/register/:path*",
    "/customers",
    "/customers/:path*",
    "/login",
  ],
};
