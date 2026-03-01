/**
 * Public API: /api/v1/templates/:id
 *
 * GET    — Get template by ID or slug
 * PATCH  — Update template
 * DELETE — Delete template
 *
 * Auth: API key
 * Task #282
 */

import { NextRequest, NextResponse } from "next/server";
import { withApiKeyAuth } from "@cms/api-helpers/middleware/with-api-key-auth";
import { prisma } from "@cms/database";

export const GET = withApiKeyAuth(async (req, ctx, params) => {
  const id = params?.id;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  // Try by ID first, then by slug
  const template = await prisma.emailTemplate.findFirst({
    where: {
      workspaceId: ctx.workspaceId,
      OR: [{ id }, { slug: id }],
    },
  });

  if (!template) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      ...template,
      design: template.design ? JSON.parse(template.design) : null,
      variables: JSON.parse(template.variables),
    },
  });
}, "templates:read");

export const PATCH = withApiKeyAuth(async (req, ctx, params) => {
  const id = params?.id;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const body = await req.json();

  // Verify template belongs to workspace
  const existing = await prisma.emailTemplate.findFirst({
    where: { id, workspaceId: ctx.workspaceId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  const updateData: Record<string, unknown> = {};
  if (body.name !== undefined) updateData.name = body.name;
  if (body.description !== undefined) updateData.description = body.description;
  if (body.subject !== undefined) updateData.subject = body.subject;
  if (body.html !== undefined) updateData.html = body.html;
  if (body.text !== undefined) updateData.text = body.text;
  if (body.design !== undefined) updateData.design = JSON.stringify(body.design);
  if (body.category !== undefined) updateData.category = body.category;
  if (body.tags !== undefined) updateData.tags = body.tags;
  if (body.variables !== undefined) updateData.variables = JSON.stringify(body.variables);
  if (body.isActive !== undefined) updateData.isActive = body.isActive;

  const template = await prisma.emailTemplate.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json({ data: template });
}, "templates:write");

export const DELETE = withApiKeyAuth(async (req, ctx, params) => {
  const id = params?.id;
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const existing = await prisma.emailTemplate.findFirst({
    where: { id, workspaceId: ctx.workspaceId },
  });

  if (!existing) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  await prisma.emailTemplate.delete({ where: { id } });

  return NextResponse.json({ message: "Deleted" });
}, "templates:write");
