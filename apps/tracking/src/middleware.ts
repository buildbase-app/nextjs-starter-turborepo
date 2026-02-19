import { NextRequest, NextResponse } from "next/server";
import { resolveLink } from "./lib/resolve-link";

const ROOT_LINK_KEY = "_root";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip internal paths
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/password"
  ) {
    return NextResponse.next();
  }

  // Root path: try to resolve a _root link for this domain
  if (pathname === "/") {
    return resolveLink(request, ROOT_LINK_KEY);
  }

  // Extract key from pathname (e.g., "/github" -> "github")
  const key = pathname.slice(1);
  if (!key || key.includes("/")) {
    return NextResponse.next(); // Only handle single-segment paths
  }

  return resolveLink(request, key);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
