/**
 * API Key Management: /api/v1/api-keys
 *
 * These routes use session auth (not API key auth) since they manage keys.
 *
 * GET  — List API keys for current workspace
 * POST — Create a new API key
 *
 * Task #282
 */

import { NextRequest, NextResponse } from "next/server";
import { createApiKey, listApiKeys, revokeApiKey } from "@cms/database/api-key";

// Note: These routes should be protected by session auth middleware.
// For now, workspace ID comes from a header or session.
// TODO: Wire into existing auth middleware when integrating.

export async function GET(req: NextRequest) {
  const workspaceId = req.headers.get("x-workspace-id");
  if (!workspaceId) {
    return NextResponse.json({ error: "Missing workspace ID" }, { status: 400 });
  }

  const keys = await listApiKeys(workspaceId);
  return NextResponse.json({ data: keys });
}

export async function POST(req: NextRequest) {
  const workspaceId = req.headers.get("x-workspace-id");
  if (!workspaceId) {
    return NextResponse.json({ error: "Missing workspace ID" }, { status: 400 });
  }

  const body = await req.json();
  if (!body.name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const result = await createApiKey({
    name: body.name,
    workspaceId,
    scopes: body.scopes,
    rateLimitPerMinute: body.rateLimitPerMinute,
  });

  return NextResponse.json(
    {
      data: result,
      message: "API key created. Save the key now — it will not be shown again.",
    },
    { status: 201 }
  );
}

export async function DELETE(req: NextRequest) {
  const workspaceId = req.headers.get("x-workspace-id");
  const url = new URL(req.url);
  const id = url.searchParams.get("id");

  if (!workspaceId || !id) {
    return NextResponse.json({ error: "Missing workspace ID or key ID" }, { status: 400 });
  }

  await revokeApiKey(id, workspaceId);
  return NextResponse.json({ message: "API key revoked" });
}
