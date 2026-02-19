import { NextRequest, NextResponse } from "next/server";
import { resolveLink } from "./lib/resolve-link";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip internal paths
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/"
  ) {
    return NextResponse.next();
  }

  // Extract key from pathname (e.g., "/github" -> "github")
  const key = pathname.slice(1);
  if (!key || key.includes("/")) {
    return NextResponse.next(); // Only handle single-segment paths
  }

  return resolveLink(request, key);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
