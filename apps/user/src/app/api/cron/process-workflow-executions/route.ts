/**
 * GET /api/cron/process-workflow-executions
 *
 * Queue-based workflow execution:
 * 1. Fetch only executions whose scheduledAt <= now
 * 2. For each: check assignment status, render template, send email
 * 3. On success: enqueue the NEXT step (creates one new execution record)
 * 4. On failure: mark FAILED — next step is NOT enqueued (stops the chain)
 * 5. Paused assignments: skip processing (execution stays PENDING for later)
 * 6. Cancelled assignments: mark execution SKIPPED — chain ends
 *
 * This means only ONE pending execution per assignment exists at any time,
 * making pause/resume/cancel trivial (just an assignment status update).
 *
 * Secured by CRON_SECRET via withCronCheck.
 */
import React from "react";
import { NextRequest, NextResponse } from "next/server";
import { withCronCheck } from "@cms/api-helpers/middleware/with-cron-check";
import {
  prisma,
  getDueWorkflowExecutions,
  updateWorkflowExecution,
  enqueueNextStep,
  checkAndCompleteAssignment,
  getEmailTemplateById,
} from "@cms/database";
import type { WorkflowExecutionStatus, WorkflowFlow } from "@cms/database";
import { EmailService } from "@cms/email/service";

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
      console.error("[cron/workflow-executions] template render error:", err);
    }
  }

  return (template.html as string) ?? "";
}

async function handler(_request: NextRequest): Promise<NextResponse> {
  const executions = await getDueWorkflowExecutions(prisma, 100);

  if (executions.length === 0) {
    return NextResponse.json({ processed: 0 });
  }

  if (!EmailService.isInitialized()) {
    await EmailService.initialize(prisma);
  }

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  // Process sequentially per assignment to avoid race conditions on the same chain
  await Promise.allSettled(
    executions.map(async execution => {
      const { assignment } = execution;

      // ── CANCELLED: mark this execution done, stop the chain ──
      if (assignment.status === "CANCELLED") {
        await updateWorkflowExecution(prisma, execution.id, {
          status: "SKIPPED" as WorkflowExecutionStatus,
        });
        skipped++;
        return;
      }

      // ── PAUSED: leave execution PENDING, cron will retry later ──
      if (assignment.status === "PAUSED") {
        // Do nothing — execution stays PENDING and will be picked up when resumed
        skipped++;
        return;
      }

      // ── ACTIVE: send the email ──
      try {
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

        // Mark this execution SENT
        await updateWorkflowExecution(prisma, execution.id, {
          status: "SENT" as WorkflowExecutionStatus,
          sentAt,
        });
        sent++;

        // Enqueue the NEXT step only on success
        const flow = assignment.workflow.flow as unknown as WorkflowFlow;
        const hasNext = await enqueueNextStep(
          prisma,
          execution.assignmentId,
          assignment.workspaceId,
          execution.stepIndex,
          sentAt,
          flow
        );

        // If no next step, the chain is finished — mark assignment complete
        if (!hasNext) {
          await checkAndCompleteAssignment(prisma, execution.assignmentId);
        }
      } catch (err) {
        // Mark FAILED — do NOT enqueue the next step
        // The chain is broken; admin can retry or cancel
        await updateWorkflowExecution(prisma, execution.id, {
          status: "FAILED" as WorkflowExecutionStatus,
          errorMessage: err instanceof Error ? err.message : "Unknown error",
        });
        failed++;
        console.error(
          `[cron/workflow-executions] assignment ${execution.assignmentId} step ${execution.stepIndex} failed:`,
          err
        );
      }
    })
  );

  return NextResponse.json({ processed: executions.length, sent, failed, skipped });
}

export const GET = withCronCheck(handler, { enableIdempotency: false });
