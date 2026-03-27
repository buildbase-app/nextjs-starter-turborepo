/**
 * GET  /api/workflows — list workflows for the current workspace
 * POST /api/workflows — create a new workflow
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, createWorkflow, listWorkflows } from "@cms/database";
import type { CreateWorkflowInput, WorkflowFlow } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string; userId?: string } };

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));

    const { workflows, total } = await listWorkflows(prisma, user.workspaceId, {
      skip: (page - 1) * limit,
      take: limit,
    });

    return NextResponse.json({
      workflows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error("[workflows GET]", err);
    return NextResponse.json({ error: "Failed to fetch workflows" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

    const body = (await request.json()) as Partial<CreateWorkflowInput>;
    if (!body.name?.trim()) return NextResponse.json({ error: "name is required" }, { status: 400 });
    if (!body.flow) return NextResponse.json({ error: "flow is required" }, { status: 400 });

    const workflow = await createWorkflow(prisma, {
      workspaceId: user.workspaceId,
      name: body.name.trim(),
      description: body.description,
      flow: body.flow as WorkflowFlow,
      createdById: user.userId,
    });

    return NextResponse.json({ workflow }, { status: 201 });
  } catch (err) {
    console.error("[workflows POST]", err);
    return NextResponse.json({ error: "Failed to create workflow" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
