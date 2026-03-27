/**
 * POST /api/workflows/execute-step
 *
 * Called by QStash when a scheduled workflow step is due.
 * Body: { assignmentId: string; stepIndex: number }
 *
 * Logic:
 *  1. Find the PENDING execution for this assignmentId + stepIndex
 *  2. If assignment is CANCELLED → mark execution SKIPPED, stop chain
 *  3. If assignment is PAUSED   → return 200 without processing;
 *                                  the execution stays PENDING.
 *                                  Call PATCH /assignments/[id] with ACTIVE to republish.
 *  4. If assignment is ACTIVE   → render template, send email, mark SENT
 *  5. On success                → create next execution record + publish to QStash
 *  6. On failure                → mark FAILED; chain stops (no next step published)
 *
 * Signature verified by QStash in production.
 * In development (QSTASH_CURRENT_SIGNING_KEY not set) requests are allowed through.
 */
import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { withQStashWebhook } from "@cms/qstash/middleware";
import {
  prisma,
  enqueueNextStep,
  updateWorkflowExecution,
  checkAndCompleteAssignment,
  getEmailTemplateById,
  parseFlowToSteps,
} from "@cms/database";
import type { WorkflowExecutionStatus, WorkflowFlow } from "@cms/database";
import { EmailService } from "@cms/email/service";
import { publishWorkflowStep } from "@/lib/qstash";

export const runtime = "nodejs";
export const maxDuration = 60;

function substituteVars(html: string, vars: Record<string, string>): string {
  return Object.entries(vars)
    .reduce((acc, [key, val]) => {
      const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return acc.replace(new RegExp(`\\{\\{\\s*${escapedKey}\\s*\\}\\}`, "gi"), () => String(val ?? ""));
    }, html)
    .replace(/\{\{\s*[\w.]+\s*\}\}/g, "");
}

async function renderTemplate(templateId: string): Promise<string> {
  const template = await getEmailTemplateById(prisma, templateId);
  if (!template) return "";

  if (template.design && template.design !== "[]") {
    try {
      const { EmailNodeToReact } = await import("@/components/email-editor/ReactEmailRenderer");
      const { render } = await import("@react-email/components");
      const nodes = JSON.parse(template.design) as import("@/types/email-editor").EmailNode[];
      const rootNode = nodes.find(n => n.type === "root");
      if (rootNode) {
        const component = EmailNodeToReact({ node: rootNode });
        return await render(component as React.ReactElement);
      }
    } catch (err) {
      console.error("[execute-step] template render error:", err);
    }
  }

  return (template.html as string) ?? "";
}

async function handler(request: NextRequest): Promise<NextResponse> {
  const body = (await request.json()) as { assignmentId?: string; stepIndex?: number };
  const { assignmentId, stepIndex } = body;

  if (!assignmentId || stepIndex === undefined) {
    return NextResponse.json({ error: "assignmentId and stepIndex are required" }, { status: 400 });
  }

  // Find the pending execution for this step
  const execution = await prisma.workflowExecution.findFirst({
    where: { assignmentId, stepIndex, status: "PENDING" },
    include: {
      assignment: {
        select: {
          userEmail: true,
          userName: true,
          status: true,
          workspaceId: true,
          workflow: { select: { flow: true } },
        },
      },
    },
  });

  if (!execution) {
    // Already processed or doesn't exist — idempotent, return OK
    return NextResponse.json({ skipped: true, reason: "execution not found or already processed" });
  }

  const { assignment } = execution;

  // ── CANCELLED: stop the chain ──────────────────────────────────────────────
  if (assignment.status === "CANCELLED") {
    await updateWorkflowExecution(prisma, execution.id, {
      status: "SKIPPED" as WorkflowExecutionStatus,
    });
    return NextResponse.json({ skipped: true, reason: "assignment cancelled" });
  }

  // ── PAUSED: leave execution PENDING, return OK ──────────────────────────────
  // When admin resumes (PATCH assignment → ACTIVE), a new QStash message is
  // published immediately for this same stepIndex.
  if (assignment.status === "PAUSED") {
    return NextResponse.json({ paused: true, reason: "assignment is paused — will re-process on resume" });
  }

  // ── ACTIVE: send the email ──────────────────────────────────────────────────
  try {
    if (!EmailService.isInitialized()) {
      await EmailService.initialize(prisma);
    }

    let html = "";

    if (execution.templateId) {
      html = await renderTemplate(execution.templateId);
      if (html) {
        const vars: Record<string, string> = {
          name: assignment.userName ?? "",
          first_name: (assignment.userName ?? "").split(" ")[0] ?? "",
          email: assignment.userEmail,
        };
        html = substituteVars(html, vars);
      }
    }

    if (!html) throw new Error("No HTML content for template");

    const result = await EmailService.sendDirect({
      to: assignment.userEmail,
      subject: execution.stepName ?? "Workflow Email",
      html,
      disableTracking: true,
    });

    if (!result.success) throw new Error("Email delivery failed");

    const sentAt = new Date();

    // Mark execution SENT
    await updateWorkflowExecution(prisma, execution.id, {
      status: "SENT" as WorkflowExecutionStatus,
      sentAt,
    });

    // Create next execution record in DB + get timing info for QStash
    const flow = assignment.workflow.flow as unknown as WorkflowFlow;
    const next = await enqueueNextStep(prisma, assignmentId, assignment.workspaceId, execution.stepIndex, sentAt, flow);

    if (next.enqueued) {
      // Publish next step to QStash with the exact delay
      await publishWorkflowStep({
        assignmentId,
        stepIndex: next.nextStepIndex,
        delaySeconds: next.delaySeconds,
      });
    } else {
      // No more steps — mark assignment complete
      await checkAndCompleteAssignment(prisma, assignmentId);
    }

    return NextResponse.json({ sent: true, stepIndex, next: next.enqueued ? next.nextStepIndex : null });
  } catch (err) {
    // Mark FAILED — do NOT publish next step
    await updateWorkflowExecution(prisma, execution.id, {
      status: "FAILED" as WorkflowExecutionStatus,
      errorMessage: err instanceof Error ? err.message : "Unknown error",
    });
    console.error(`[execute-step] assignment ${assignmentId} step ${stepIndex} failed:`, err);

    // Return 200 — don't let QStash retry automatically for email failures
    // (bad template/address won't be fixed by retrying immediately)
    return NextResponse.json({
      failed: true,
      error: err instanceof Error ? err.message : "Unknown",
    });
  }
}

// Use QStash signature verification in production;
// allow unauthenticated requests in dev (when signing keys aren't set)
export const POST = withQStashWebhook(handler, {
  allowWithoutAuth: !process.env.QSTASH_CURRENT_SIGNING_KEY,
});
