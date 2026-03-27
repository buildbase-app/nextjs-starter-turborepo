/**
 * GET  /api/email-providers  — list workspace email providers
 * POST /api/email-providers  — create email provider for current workspace
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma } from "@cms/database";
import { listEmailProviders, createEmailProvider } from "@cms/database";
import { encryptConfig } from "@cms/email";
import { PROVIDER_REQUIRED_FIELDS } from "@cms/database";

type AuthedRequest = NextRequest & {
  authenticatedUser?: { workspaceId?: string; userId?: string };
};

async function handleGET(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const providers = await listEmailProviders(prisma, user.workspaceId);

    return NextResponse.json(providers.map(p => ({ ...p, config: "[encrypted]" })));
  } catch (err) {
    console.error("[email-providers GET]", err);
    return NextResponse.json({ error: "Failed to fetch providers" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const user = (request as AuthedRequest).authenticatedUser;
    if (!user?.workspaceId) {
      return NextResponse.json({ error: "No workspace selected" }, { status: 400 });
    }

    const body = await request.json();

    if (!body.name || !body.type || !body.fromName || !body.fromEmail) {
      return NextResponse.json({ error: "Missing required fields: name, type, fromName, fromEmail" }, { status: 400 });
    }

    // Validate provider-specific required fields
    const requiredFields = PROVIDER_REQUIRED_FIELDS[body.type as keyof typeof PROVIDER_REQUIRED_FIELDS] ?? [];
    for (const field of requiredFields) {
      if (!body.config?.[field]) {
        return NextResponse.json(
          { error: `Missing required field for ${body.type} provider: ${field}` },
          { status: 400 }
        );
      }
    }

    const encryptedConfig = encryptConfig(body.config ?? {});
    const isDefault = Boolean(body.isDefault);

    const provider = await prisma.$transaction(async tx => {
      // Clear existing defaults for this workspace if setting new default
      if (isDefault) {
        await tx.emailProvider.updateMany({
          where: { workspaceId: user.workspaceId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.emailProvider.create({
        data: {
          name: body.name,
          description: body.description,
          type: body.type,
          config: encryptedConfig,
          fromName: body.fromName,
          fromEmail: body.fromEmail,
          replyTo: body.replyTo,
          isDefault,
          workspaceId: user.workspaceId,
          createdById: user.userId,
        },
      });
    });

    return NextResponse.json({ ...provider, config: "[encrypted]" }, { status: 201 });
  } catch (err) {
    console.error("[email-providers POST]", err);
    return NextResponse.json({ error: "Failed to create provider" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN]);
