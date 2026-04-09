import { NextRequest, NextResponse } from "next/server";
import {
  syncUser,
  syncAllWorkspaces,
  getWorkspaceMemberRole,
  APP_ROLES,
  WORKSPACE_ROLES,
  type SDKWorkspaceData,
} from "@cms/database/user";
import { createResponseWithAuthToken } from "@cms/helpers/auth";
import { verifySDKToken } from "@cms/sass-sdk";

export async function POST(request: NextRequest) {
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

    const { sessionId, user: userData, workspaces = [] } = sdkResponse;

    if (!userData.id && !userData._id) {
      return NextResponse.json({
        success: false,
        message: "User ID is missing from SDK response",
      });
    }

    const userId = userData.id || userData._id || "";

    // Sync user to database - allow role update during login
    // Default to USER if role is not provided from SDK
    const syncResult = await syncUser(
      {
        id: userId,
        email: userData.email,
        name: userData.name,
        image: userData.image,
        role: userData.role || APP_ROLES.USER, // Default to USER if not provided
      },
      true // Allow role update during login
    );

    if (!syncResult.success) {
      console.error("Failed to sync user:", syncResult.error);
      // Continue anyway - authentication can proceed even if DB sync fails
    }

    // Sync workspaces if provided
    let workspacesSyncResult = null;
    if (workspaces && Array.isArray(workspaces) && workspaces.length > 0) {
      // Transform workspaces to SDKWorkspaceData format
      const workspaceData: SDKWorkspaceData[] = workspaces.map((ws: any) => {
        // Prefer ws.role (SDK-provided workspace role for this user) over ws.users[].role.
        // IUser.role in the users array is the APP_ROLE ("user"/"admin"), not the workspace role.
        // Using it here would corrupt every member's workspace role on every login.
        const userRole = ws.role || WORKSPACE_ROLES.VIEWER;

        return {
          id: ws.id || ws._id || ws.workspaceId,
          name: ws.name || `Workspace ${ws.id || ws._id}`,
          image: ws.image,
          slug: ws.slug,
          description: ws.description,
          role: userRole,
        };
      });

      // Sync all workspaces
      workspacesSyncResult = await syncAllWorkspaces(
        userId,
        workspaceData,
        userData.workspaceId || userData.currentWorkspaceId
      );

      if (!workspacesSyncResult.success) {
        console.error(
          "Failed to sync workspaces:",
          "error" in workspacesSyncResult ? workspacesSyncResult.error : "Unknown error"
        );
        // Continue anyway - authentication can proceed
      }
    }

    // Resolve workspace role for the current workspace so it's in the JWT from the start.
    // This avoids a "Viewer" flash on profile/permission UI before any workspace event fires.
    const currentSdkWorkspaceId = userData.workspaceId || userData.currentWorkspaceId;
    let workspaceRole: string | undefined;
    if (currentSdkWorkspaceId && userId) {
      const roleResult = await getWorkspaceMemberRole(userId, currentSdkWorkspaceId);
      workspaceRole = roleResult.role ?? undefined;
    }

    // Create response with auth token set as HTTP-only cookie
    // IMPORTANT: role must be at top level for withServerAuth to work correctly
    const userRole = syncResult.user?.role || userData.role || APP_ROLES.USER;

    return createResponseWithAuthToken(
      {
        success: true,
        message: "Token verified successfully",
        sessionId: sessionId,
        user: userData,
        workspaces: workspacesSyncResult
          ? {
              synced: workspacesSyncResult.syncedCount || 0,
              total: workspacesSyncResult.totalCount || 0,
            }
          : undefined,
      },
      {
        sessionId: sessionId,
        sdkUserId: userData.id || userData._id,
        userId: syncResult.user?.id,
        email: userData.email,
        role: userRole, // APP_ROLE — must be at top level for withServerAuth role check
        user: userData,
        workspaceId: currentSdkWorkspaceId,
        workspaceName: userData.workspaceName,
        workspaceRole, // workspace-level role for permission UI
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
