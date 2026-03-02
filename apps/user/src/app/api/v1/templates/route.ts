/**
 * Public API: /api/v1/templates
 *
 * GET  — List all templates for the workspace
 * POST — Create a new template
 *
 * Auth: API key (Bearer rk_live_... or x-api-key header)
 * Task #282
 */

import { NextRequest, NextResponse } from "next/server";
import { withApiKeyAuth } from "@cms/api-helpers/middleware/with-api-key-auth";
import { prisma } from "@cms/database";

export const GET = withApiKeyAuth(async (req, ctx) => {
  const url = new URL(req.url);
  const category = url.searchParams.get("category");
  const page = Math.max(1, Number(url.searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? "20")));

  const where: Record<string, unknown> = {
    workspaceId: ctx.workspaceId,
    isActive: true,
  };
  if (category) where.category = category;

  const [templates, total] = await Promise.all([
    prisma.emailTemplate.findMany({
      where,
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        subject: true,
        category: true,
        tags: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.emailTemplate.count({ where }),
  ]);

  return NextResponse.json({
    data: templates,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}, "templates:read");

export const POST = withApiKeyAuth(async (req, ctx) => {
  const body = await req.json();

  if (!body.name || !body.subject) {
    return NextResponse.json({ error: "Bad Request", message: "name and subject are required" }, { status: 400 });
  }

  // Generate slug from name
  const slug =
    body.slug ??
    body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
      "-" +
      Date.now().toString(36);

  const template = await prisma.emailTemplate.create({
    data: {
      slug,
      name: body.name,
      description: body.description ?? null,
      subject: body.subject,
      html: body.html ?? "",
      text: body.text ?? null,
      design: body.design ? JSON.stringify(body.design) : null,
      category: body.category ?? "TRANSACTIONAL",
      tags: body.tags ?? [],
      variables: body.variables ? JSON.stringify(body.variables) : "[]",
      workspaceId: ctx.workspaceId,
    },
  });

  return NextResponse.json({ data: template }, { status: 201 });
}, "templates:write");
