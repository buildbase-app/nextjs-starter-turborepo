/**
 * POST /api/workflows/[id]/assign — assign workflow to a user email
 * GET  /api/workflows/[id]/assign — list assignments for a workflow
 *
 * On POST: creates the assignment + first execution record in DB,
 * then publishes the first step to QStash with the appropriate delay.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, assignWorkflow, listAssignments } from "@cms/database";
import { publishWorkflowStep, isQStashConfigured } from "@/lib/qstash";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    const { id } = await context.params;
    const assignments = await listAssignments(prisma, id, user.workspaceId);
    return NextResponse.json({ assignments });
  } catch (err) {
    console.error("[workflows/[id]/assign GET]", err);
    return NextResponse.json({ error: "Failed to fetch assignments" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    const { id } = await context.params;
    const body = (await request.json()) as { userEmail?: string; userName?: string };

    if (!body.userEmail?.trim()) {
      return NextResponse.json({ error: "userEmail is required" }, { status: 400 });
    }

    const { assignment, firstStepIndex, firstStepDelaySeconds } = await assignWorkflow(prisma, {
      workspaceId: user.workspaceId,
      workflowId: id,
      userEmail: body.userEmail.trim(),
      userName: body.userName?.trim(),
    });

    // Publish first step to QStash — it will deliver after firstStepDelaySeconds
    if (isQStashConfigured()) {
      await publishWorkflowStep({
        assignmentId: assignment.id,
        stepIndex: firstStepIndex,
        delaySeconds: firstStepDelaySeconds,
      });
    } else {
      console.warn("[workflows/assign] QSTASH_TOKEN not set — step will not be delivered automatically");
    }

    return NextResponse.json({ assignment, message: "Workflow assigned successfully" }, { status: 201 });
  } catch (err) {
    console.error("[workflows/[id]/assign POST]", err);
    const msg = err instanceof Error ? err.message : "Failed to assign workflow";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
