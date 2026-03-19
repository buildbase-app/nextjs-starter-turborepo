/**
 * GET    /api/email-providers/[id]              — get single provider
 * PATCH  /api/email-providers/[id]              — update provider
 * DELETE /api/email-providers/[id]              — delete provider
 * POST   /api/email-providers/[id]?action=test  — test connection
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";
import { getEmailProviderById, updateEmailProvider, deleteEmailProvider, setDefaultEmailProvider } from "@cms/database";
import { encryptConfig, decryptConfig } from "@cms/email";

type AuthedRequest = NextRequest & {
  authenticatedUser?: { workspaceId?: string; userId?: string };
};
type RouteContext = { params: Promise<{ id: string }> };

/** Verify provider belongs to the requesting workspace */
async function assertOwnership(id: string, workspaceId: string): Promise<boolean> {
  const provider = await getEmailProviderById(prisma, id);
  return provider?.workspaceId === workspaceId;
}

// ── GET ───────────────────────────────────────────────────────────────────────

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const { id } = await context.params;
    const includeConfig = new URL(request.url).searchParams.get("includeConfig") === "true";

    const provider = await getEmailProviderById(prisma, id);
    if (!provider || provider.workspaceId !== user.workspaceId) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    if (includeConfig) {
      const decrypted = decryptConfig<Record<string, unknown>>(provider.config);
      return NextResponse.json({ ...provider, config: decrypted });
    }

    return NextResponse.json({ ...provider, config: "[encrypted]" });
  } catch (err) {
    console.error("[email-providers/:id GET]", err);
    return NextResponse.json({ error: "Failed to fetch provider" }, { status: 500 });
  }
}

// ── PATCH ─────────────────────────────────────────────────────────────────────

async function handlePATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const { id } = await context.params;
    if (!(await assertOwnership(id, user.workspaceId))) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    const body = await request.json();

    // Special action: set as default
    if (body.action === "setDefault") {
      const provider = await setDefaultEmailProvider(prisma, id);
      return NextResponse.json({ ...provider, config: "[encrypted]" });
    }

    const encryptedConfig = body.config ? encryptConfig(body.config) : undefined;
    const isDefault = body.isDefault !== undefined ? Boolean(body.isDefault) : undefined;

    const provider = await prisma.$transaction(async tx => {
      if (isDefault === true) {
        await tx.emailProvider.updateMany({
          where: { workspaceId: user.workspaceId, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }

      return tx.emailProvider.update({
        where: { id },
        data: {
          ...(body.name && { name: body.name }),
          ...(body.description !== undefined && { description: body.description }),
          ...(encryptedConfig && { config: encryptedConfig }),
          ...(body.fromName && { fromName: body.fromName }),
          ...(body.fromEmail && { fromEmail: body.fromEmail }),
          ...(body.replyTo !== undefined && { replyTo: body.replyTo }),
          ...(body.isActive !== undefined && { isActive: body.isActive }),
          ...(isDefault !== undefined && { isDefault }),
          updatedById: user.userId,
        },
      });
    });

    return NextResponse.json({ ...provider, config: "[encrypted]" });
  } catch (err) {
    console.error("[email-providers/:id PATCH]", err);
    return NextResponse.json({ error: "Failed to update provider" }, { status: 500 });
  }
}

// ── DELETE ────────────────────────────────────────────────────────────────────

async function handleDELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const { id } = await context.params;
    if (!(await assertOwnership(id, user.workspaceId))) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    await deleteEmailProvider(prisma, id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[email-providers/:id DELETE]", err);
    return NextResponse.json({ error: "Failed to delete provider" }, { status: 500 });
  }
}

// ── POST (test connection) ────────────────────────────────────────────────────

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const { id } = await context.params;
    const action = new URL(request.url).searchParams.get("action");

    if (action !== "test") {
      return NextResponse.json({ error: "Invalid action. Use action=test" }, { status: 400 });
    }

    if (!(await assertOwnership(id, user.workspaceId))) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    }

    const { EmailFactory, EmailService, sendTestEmail } = await import("@cms/email");
    if (!EmailFactory.isInitialized()) {
      await EmailService.initialize(prisma);
    }

    const factory = EmailFactory.getInstance();
    const provider = await factory.getProvider(id);

    const connectionTest = await provider.testConnection();
    if (!connectionTest.success) {
      return NextResponse.json({
        success: false,
        error: connectionTest.error ?? "Connection test failed",
        connectionValid: false,
      });
    }

    const body = await request.json().catch(() => ({}));
    const testEmail = (body as { email?: string }).email;

    if (testEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(testEmail)) {
        return NextResponse.json({ success: false, error: "Invalid email address", connectionValid: true });
      }
      const result = await sendTestEmail(testEmail, id);
      return NextResponse.json({
        success: result.success,
        messageId: result.messageId,
        error: result.error,
        connectionValid: true,
        emailSent: result.success,
      });
    }

    return NextResponse.json({ success: true, connectionValid: true });
  } catch (err) {
    console.error("[email-providers/:id POST]", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Action failed" },
      { status: 500 }
    );
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);
