import { NextRequest, NextResponse } from "next/server";
import { resolveLink } from "./lib/resolve-link";
import { resolveWellKnown } from "./lib/resolve-well-known";
import { ROOT_LINK_KEY } from "@cms/database/constants";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Handle .well-known paths for deep linking
  if (pathname.startsWith("/.well-known/")) {
    const wellKnownPath = pathname.replace("/.well-known/", "");
    return resolveWellKnown(request, wellKnownPath);
  }

  // Skip internal paths and pages served by the app
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/password" ||
    pathname === "/inspect" ||
    pathname === "/stats" ||
    pathname === "/cloaked"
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

  // Inspect mode: key ending with "+" shows a preview page instead of redirecting
  if (key.endsWith("+")) {
    const actualKey = key.slice(0, -1);
    if (actualKey) {
      const inspectUrl = new URL("/inspect", request.url);
      inspectUrl.searchParams.set("key", actualKey);
      return NextResponse.rewrite(inspectUrl);
    }
  }

  return resolveLink(request, key);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
