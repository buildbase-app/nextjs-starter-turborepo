/**
 * PATCH /api/workflows/[id]/assignments/[assignmentId]
 * Pause, resume, or cancel a workflow assignment.
 *
 * Body: { status: "PAUSED" | "ACTIVE" | "CANCELLED" }
 *
 * PAUSED    — QStash message arrives, sees PAUSED, returns 200 without processing.
 *             Execution stays PENDING in DB.
 * ACTIVE    — Re-publishes the pending execution to QStash immediately (delay=0)
 *             so it gets picked up on the next QStash delivery.
 * CANCELLED — Next QStash delivery sees CANCELLED, marks execution SKIPPED, stops chain.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, updateAssignmentStatus } from "@cms/database";
import type { WorkflowAssignmentStatus } from "@cms/database";
import { publishWorkflowStep, isQStashConfigured } from "@/lib/qstash";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string; assignmentId: string }> };

const ALLOWED_TRANSITIONS: WorkflowAssignmentStatus[] = ["PAUSED", "ACTIVE", "CANCELLED"];

async function handlePATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

    const { assignmentId } = await context.params;
    const body = (await request.json()) as { status?: string };
    const status = body.status as WorkflowAssignmentStatus;

    if (!status || !ALLOWED_TRANSITIONS.includes(status)) {
      return NextResponse.json({ error: `status must be one of: ${ALLOWED_TRANSITIONS.join(", ")}` }, { status: 400 });
    }

    const assignment = await updateAssignmentStatus(prisma, assignmentId, user.workspaceId, status);
    if (!assignment) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });

    // On RESUME: find the pending execution and re-publish to QStash immediately.
    // When paused, the original QStash message was delivered but skipped (returned 200).
    // We need to publish a new message so the step gets processed.
    if (status === "ACTIVE" && isQStashConfigured()) {
      const pendingExecution = await prisma.workflowExecution.findFirst({
        where: { assignmentId, status: "PENDING" },
        orderBy: { stepIndex: "asc" },
      });

      if (pendingExecution) {
        await publishWorkflowStep({
          assignmentId,
          stepIndex: pendingExecution.stepIndex,
          delaySeconds: 0, // deliver immediately
        });
      }
    }

    return NextResponse.json({
      assignment,
      message: `Assignment ${status === "ACTIVE" ? "resumed" : status.toLowerCase()}`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update assignment";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
