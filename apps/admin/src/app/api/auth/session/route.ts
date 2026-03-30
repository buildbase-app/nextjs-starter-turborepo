/**
 * Session Check API Route
 *
 * GET /api/auth/session
 * Returns current session status by validating the HTTP-only cookie.
 * Used by the login page to verify if the server recognizes the session
 * before trusting the client-side SDK auth state.
 *
 * IMPORTANT: This also validates that the user has the correct APP_ROLE
 * for accessing the admin dashboard. If the token has an invalid/missing role,
 * it returns unauthenticated to force re-login and get a fresh token.
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerSession, clearAuthTokenCookie } from "@cms/helpers/auth";
import { APP_ROLES } from "@cms/database/user";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
async function handleGET(_request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession();

    if (!session || !session.user) {
      return NextResponse.json(
        {
          authenticated: false,
          message: "No valid session",
        },
        { status: 401 }
      );
    }

    // Validate that the user has a valid app role for the admin dashboard
    // The admin app requires APP_ROLES.ADMIN role
    const userRole = session.user.role;
    const isValidRole = userRole === APP_ROLES.ADMIN;

    if (!isValidRole) {
      // Token exists but has invalid/missing role - likely an old token or non-admin user
      // Clear it and force re-login to get a fresh token with correct structure
      const response = NextResponse.json(
        {
          authenticated: false,
          message: "Invalid session role, please re-login",
        },
        { status: 401 }
      );
      return clearAuthTokenCookie(response);
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: session.user.id || session.user.userId || session.user.sdkUserId,
        email: session.user.email,
        role: session.user.role,
      },
    });
  } catch (error) {
    console.error("[Session Check] Error:", error);
    return NextResponse.json(
      {
        authenticated: false,
        message: "Session validation failed",
      },
      { status: 401 }
    );
  }
}

export async function GET(request: NextRequest) {
  return applyRateLimit(request, handleGET, {
    config: { windowMs: 60000, maxRequests: 30 },
    errorMessage: "Too many session checks. Please try again later.",
  });
}
