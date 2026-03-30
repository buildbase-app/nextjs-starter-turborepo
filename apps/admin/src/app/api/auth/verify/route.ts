import { NextRequest, NextResponse } from "next/server";
import { syncUser, APP_ROLES } from "@cms/database/user";
import { createResponseWithAuthToken } from "@cms/helpers/auth";
import { verifySDKToken } from "@cms/sass-sdk";
import { applyRateLimit } from "@cms/api-helpers/middleware/rate-limit-helper";

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const { code } = await request.json();

    // Verify token with SDK
    const sdkResponse = await verifySDKToken({ code });

    if (!sdkResponse.success || !sdkResponse.user) {
      return NextResponse.json({
        success: false,
        message: sdkResponse.message || "Failed to verify token",
      });
    }

    const { sessionId, user: userData } = sdkResponse;

    // Check if user's app role is admin
    const userRole = userData.role || APP_ROLES.USER;
    if (userRole !== APP_ROLES.ADMIN) {
      return NextResponse.json(
        {
          success: false,
          message: "Access denied. Admin role required.",
        },
        { status: 403 }
      );
    }

    // Sync user to database - allow role update during login
    const syncResult = await syncUser(
      {
        id: userData.id || userData._id || "",
        email: userData.email,
        name: userData.name,
        image: userData.image,
        role: APP_ROLES.ADMIN, // Ensure admin role is set
      },
      true // Allow role update during login
    );

    if (!syncResult.success) {
      console.error("Failed to sync user:", syncResult.error);
      // Continue anyway - authentication can proceed even if DB sync fails
    }

    // Create response with auth token set as HTTP-only cookie
    // IMPORTANT: role must be at top level for withServerAuth to work correctly
    return createResponseWithAuthToken(
      {
        success: true,
        message: "Token verified successfully",
        sessionId: sessionId,
        user: userData,
      },
      {
        sessionId: sessionId,
        sdkUserId: userData.id || userData._id,
        userId: syncResult.user?.id,
        email: userData.email,
        role: APP_ROLES.ADMIN, // Must be at top level for withServerAuth role check
        user: userData,
      }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({
      success: false,
      message: "Failed to verify token",
    });
  }
}

export async function POST(request: NextRequest) {
  return applyRateLimit(request, handlePOST, {
    config: { windowMs: 60000, maxRequests: 5 },
    errorMessage: "Too many login attempts. Please try again later.",
  });
}
