/**
 * GET    /api/workflows/[id] — get workflow
 * PATCH  /api/workflows/[id] — update workflow
 * DELETE /api/workflows/[id] — delete workflow
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getWorkflowById, updateWorkflow, deleteWorkflow } from "@cms/database";
import type { UpdateWorkflowInput, WorkflowFlow } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    const { id } = await context.params;
    const workflow = await getWorkflowById(prisma, id, user.workspaceId);
    if (!workflow) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
    return NextResponse.json({ workflow });
  } catch (err) {
    console.error("[workflows/[id] GET]", err);
    return NextResponse.json({ error: "Failed to fetch workflow" }, { status: 500 });
  }
}

async function handlePATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    const { id } = await context.params;
    const body = (await request.json()) as Partial<UpdateWorkflowInput & { flow: WorkflowFlow }>;
    const workflow = await updateWorkflow(prisma, id, user.workspaceId, body);
    if (!workflow) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
    return NextResponse.json({ workflow });
  } catch (err) {
    console.error("[workflows/[id] PATCH]", err);
    return NextResponse.json({ error: "Failed to update workflow" }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    const { id } = await context.params;
    const result = await deleteWorkflow(prisma, id, user.workspaceId);
    if (!result) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });
    return NextResponse.json({ message: "Workflow deleted" });
  } catch (err) {
    console.error("[workflows/[id] DELETE]", err);
    return NextResponse.json({ error: "Failed to delete workflow" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
