/**
 * POST /api/workflows/default — creates the default "Welcome Sequence" workflow template
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, createWorkflow } from "@cms/database";
import type { WorkflowFlow } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string; userId?: string } };

const DEFAULT_FLOW: WorkflowFlow = {
  nodes: [
    { id: "start-1", type: "start", data: { label: "Start" }, position: { x: 200, y: 50 } },
    {
      id: "email-1",
      type: "email",
      data: { templateId: "", templateName: "Welcome Email" },
      position: { x: 200, y: 200 },
    },
    { id: "delay-1", type: "delay", data: { days: 7 }, position: { x: 200, y: 350 } },
    {
      id: "email-2",
      type: "email",
      data: { templateId: "", templateName: "Follow-up Email" },
      position: { x: 200, y: 500 },
    },
    { id: "delay-2", type: "delay", data: { days: 7 }, position: { x: 200, y: 650 } },
    { id: "email-3", type: "email", data: { templateId: "", templateName: "CTA Email" }, position: { x: 200, y: 800 } },
  ],
  edges: [
    { id: "e1", source: "start-1", target: "email-1" },
    { id: "e2", source: "email-1", target: "delay-1" },
    { id: "e3", source: "delay-1", target: "email-2" },
    { id: "e4", source: "email-2", target: "delay-2" },
    { id: "e5", source: "delay-2", target: "email-3" },
  ],
};

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

    const workflow = await createWorkflow(prisma, {
      workspaceId: user.workspaceId,
      name: "Welcome Sequence",
      description: "Day 0 welcome → Day 7 follow-up → Day 14 CTA",
      flow: DEFAULT_FLOW,
      createdById: user.userId,
    });

    return NextResponse.json({ workflow }, { status: 201 });
  } catch (err) {
    console.error("[workflows/default POST]", err);
    return NextResponse.json({ error: "Failed to create default workflow" }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
