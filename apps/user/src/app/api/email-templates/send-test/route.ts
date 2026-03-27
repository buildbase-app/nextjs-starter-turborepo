/**
 * POST /api/email-templates/send-test
 *
 * Send a test email with rendered HTML to the specified recipient.
 * Uses the workspace's configured email provider via @cms/email.
 *
 * Body: { to: string, subject: string, html: string, text?: string }
 */

import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";
import { EmailService } from "@cms/email/service";

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (
      request as NextRequest & { authenticatedUser?: { workspaceId?: string; userId?: string; email?: string } }
    ).authenticatedUser;

    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const body = (await request.json()) as {
      to?: string;
      subject?: string;
      html?: string;
      text?: string;
    };

    const { to, subject, html, text } = body;

    if (!to || !to.includes("@")) {
      return NextResponse.json({ success: false, message: "Valid recipient email is required" }, { status: 400 });
    }

    if (!html) {
      return NextResponse.json({ success: false, message: "HTML content is required" }, { status: 400 });
    }

    // Initialize EmailService with Prisma
    if (!EmailService.isInitialized()) {
      await EmailService.initialize(prisma);
    }

    // Send the test email directly (no queue)
    const result = await EmailService.sendDirect({
      to,
      subject: subject ?? "(Test Email)",
      html,
      text: text ?? "",
      disableTracking: true,
    });

    if (result.success) {
      return NextResponse.json({ success: true, message: `Test email sent to ${to}` });
    }

    return NextResponse.json({ success: false, message: result.errors?.join(", ") ?? "Send failed" }, { status: 500 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send test email";

    // Surface provider-not-configured errors helpfully
    if (message.includes("provider") || message.includes("initialized") || message.includes("configured")) {
      return NextResponse.json(
        {
          success: false,
          message: "No email provider configured. Set up a provider in Settings → Email.",
        },
        { status: 422 }
      );
    }

    console.error("[send-test]", err);
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
