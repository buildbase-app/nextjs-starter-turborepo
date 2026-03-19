/**
 * GET  /api/campaigns/[id]/recipients  — list recipients (paginated)
 * POST /api/campaigns/[id]/recipients  — upload recipients from CSV text
 */
import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { prisma, getCampaignById, listCampaignRecipients, addCampaignRecipients } from "@cms/database";
import type { CampaignRecipientStatus } from "@prisma/client";

type AuthedRequest = NextRequest & { authenticatedUser?: { workspaceId?: string } };
type RouteContext = { params: Promise<{ id: string }> };

// Simple RFC 4180-compatible CSV parser (no external deps)
function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase());
  return lines
    .slice(1)
    .filter(l => l.trim())
    .map(line => {
      const values = parseCSVLine(line);
      return headers.reduce(
        (obj, header, i) => {
          obj[header] = values[i]?.trim() ?? "";
          return obj;
        },
        {} as Record<string, string>
      );
    });
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

async function handleGET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, id, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "20", 10)));
  const statusParam = searchParams.get("status");

  // OPENED / CLICKED are virtual filters (openedAt / clickedAt not null) — handle at query level
  let recipients: Awaited<ReturnType<typeof listCampaignRecipients>>["recipients"];
  let total: number;

  if (statusParam === "OPENED") {
    const where = { campaignId: id, workspaceId: user.workspaceId, openedAt: { not: null } };
    [recipients, total] = await Promise.all([
      prisma.campaignRecipient.findMany({
        where,
        orderBy: { openedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.campaignRecipient.count({ where }),
    ]);
  } else if (statusParam === "CLICKED") {
    const where = { campaignId: id, workspaceId: user.workspaceId, clickedAt: { not: null } };
    [recipients, total] = await Promise.all([
      prisma.campaignRecipient.findMany({
        where,
        orderBy: { clickedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.campaignRecipient.count({ where }),
    ]);
  } else {
    const status = statusParam as CampaignRecipientStatus | null;
    ({ recipients, total } = await listCampaignRecipients(prisma, id, user.workspaceId, {
      skip: (page - 1) * limit,
      take: limit,
      status: status ?? undefined,
    }));
  }

  return NextResponse.json({
    recipients,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

async function handlePOST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = (request as AuthedRequest).authenticatedUser;
  if (!user?.workspaceId) return NextResponse.json({ error: "No workspace selected" }, { status: 400 });

  const campaign = await getCampaignById(prisma, id, user.workspaceId);
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  if (!["DRAFT", "SCHEDULED"].includes(campaign.status)) {
    return NextResponse.json({ error: "Cannot add recipients to an active campaign" }, { status: 422 });
  }

  try {
    // Support both form-data (file) and JSON (csv text)
    const contentType = request.headers.get("content-type") ?? "";
    let csvText = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file") as File | null;
      if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
      csvText = await file.text();
    } else {
      const body = (await request.json()) as { csv?: string };
      csvText = body.csv ?? "";
    }

    if (!csvText.trim()) return NextResponse.json({ error: "Empty CSV" }, { status: 400 });

    const rows = parseCSV(csvText);
    if (rows.length === 0) return NextResponse.json({ error: "No rows found in CSV" }, { status: 400 });

    const first = rows[0];
    if (!("email" in first)) {
      return NextResponse.json({ error: 'CSV must have an "email" column' }, { status: 400 });
    }

    // Filter rows with valid emails
    const valid = rows.filter(r => r.email?.includes("@"));
    const { name: _n, email: _e, ...rest } = first;

    const { added, skipped } = await addCampaignRecipients(
      prisma,
      id,
      user.workspaceId,
      valid.map(r => ({
        email: r.email,
        name: r.name ?? "",
        metadata: Object.keys(rest).length > 0 ? (r as Record<string, unknown>) : undefined,
      }))
    );

    return NextResponse.json({ added, skipped, invalid: rows.length - valid.length });
  } catch (error) {
    console.error("[campaign recipients POST]", error);
    return NextResponse.json({ error: "Failed to upload recipients" }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
