/**
 * GET /api/workflow-executions — list executions for the current workspace
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, listExecutions } from "@cms/database";
import type { WorkflowExecutionStatus } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));
    const status = searchParams.get("status") as WorkflowExecutionStatus | null;

    const { executions, total } = await listExecutions(prisma, user.workspaceId, {
      skip: (page - 1) * limit,
      take: limit,
      ...(status ? { status } : {}),
    });

    return NextResponse.json({
      executions,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("[workflow-executions GET]", err);
    return NextResponse.json({ error: "Failed to fetch executions" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
