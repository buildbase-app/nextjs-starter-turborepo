/**
 * GET  /api/contacts  — list contacts (paginated + search)
 * POST /api/contacts  — create a single contact
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, createContact, listContacts } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

async function handleGET(request: NextRequest): Promise<NextResponse> {
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));
  const search = searchParams.get("search") ?? undefined;
  const excludeListId = searchParams.get("excludeListId") ?? undefined;

  const { contacts, total } = await listContacts(prisma, user.workspaceId, {
    skip: (page - 1) * limit,
    take: limit,
    search,
    excludeListId,
  });

  return NextResponse.json({
    contacts,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const body = (await request.json()) as { email?: string; name?: string; metadata?: Record<string, unknown> };
  if (!body.email?.includes("@")) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
  }

  try {
    const contact = await createContact(prisma, user.workspaceId, {
      email: body.email,
      name: body.name,
      metadata: body.metadata,
    });
    return NextResponse.json(contact, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("Unique constraint")) {
      return NextResponse.json({ error: "A contact with this email already exists" }, { status: 409 });
    }
    console.error("[contacts POST]", err);
    return NextResponse.json({ error: "Failed to create contact" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
