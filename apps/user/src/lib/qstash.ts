/**
 * QStash client helper for workflow step scheduling.
 *
 * QStash is used instead of Vercel cron jobs so each workflow step is
 * delivered exactly at the right time (no polling). The delay is set
 * per-message at publish time:
 *
 *   step 0  → delay = 0s           (send immediately)
 *   step 1  → delay = 7d * 86400   (7 days after step 0 was sent)
 *   step 2  → delay = 7d * 86400   (7 days after step 1 was sent)
 *
 * Pause/resume is handled by checking assignment.status when the message
 * arrives — no need to cancel messages in QStash.
 */
import { defaultQStashClient } from "@cms/qstash/factory";

/**
 * Returns the absolute URL for the execute-step endpoint.
 * Requires NEXT_PUBLIC_USER_APP_URL to be set (e.g. https://app.example.com).
 */
function getExecuteStepUrl(): string {
  const base = process.env.NEXT_PUBLIC_USER_APP_URL;
  if (!base) throw new Error("NEXT_PUBLIC_USER_APP_URL is not set — QStash needs a public URL to call back");
  return `${base.replace(/\/$/, "")}/api/workflows/execute-step`;
}

export interface PublishStepOptions {
  assignmentId: string;
  stepIndex: number;
  /** Delay in seconds before QStash delivers the message. 0 = immediate. */
  delaySeconds: number;
}

/**
 * Publishes a workflow step execution to QStash.
 * Returns the QStash message ID.
 */
export async function publishWorkflowStep(options: PublishStepOptions): Promise<string> {
  const url = getExecuteStepUrl();

  const result = await defaultQStashClient.publishJSON({
    url,
    body: {
      assignmentId: options.assignmentId,
      stepIndex: options.stepIndex,
    },
    delay: options.delaySeconds,
    retries: 3,
  });

  return result.messageId;
}

/** Returns true if QStash is configured (QSTASH_TOKEN is set). */
export function isQStashConfigured(): boolean {
  return Boolean(process.env.QSTASH_TOKEN);
}
