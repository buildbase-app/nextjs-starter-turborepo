/**
 * POST /api/contacts/import
 * Bulk upsert contacts from CSV file or JSON array.
 * Accepts multipart/form-data with a "file" field, or JSON { rows: ContactRow[] }.
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, importContacts } from "@cms/database";
import type { ContactRow } from "@cms/database";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };

function parseCSV(text: string): ContactRow[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2 || !lines[0]) return [];
  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/^"|"$/g, ""));
  return lines
    .slice(1)
    .filter(l => l.trim())
    .map(line => {
      const values = line.split(",").map(v => v.trim().replace(/^"|"$/g, ""));
      const obj = headers.reduce(
        (acc, h, i) => {
          acc[h] = values[i] ?? "";
          return acc;
        },
        {} as Record<string, string>
      );
      const { email, name, ...rest } = obj;
      return {
        email: email ?? "",
        name: name ?? undefined,
        metadata: Object.keys(rest).length > 0 ? (rest as Record<string, unknown>) : undefined,
      };
    });
}

async function handlePOST(request: NextRequest): Promise<NextResponse> {
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let rows: ContactRow[] = [];

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file") as File | null;
      if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
      rows = parseCSV(await file.text());
    } else {
      const body = (await request.json()) as { rows?: ContactRow[] };
      rows = body.rows ?? [];
    }

    if (rows.length === 0) return NextResponse.json({ error: "No rows found" }, { status: 400 });

    const result = await importContacts(prisma, user.workspaceId, rows);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[contacts/import POST]", err);
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
