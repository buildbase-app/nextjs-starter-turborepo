import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkById, getLinkByIdPublic, prisma } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/links/[id]/dashboard - Get or check dashboard settings
 * Public access if link has publicStats=true, otherwise requires auth.
 */
async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const { id } = await params;

    // Try public access first
    const publicLink = await getLinkByIdPublic(id);
    if (publicLink) {
      const dashboard = await prisma.dashboard.findUnique({ where: { linkId: id } });
      return NextResponse.json({
        success: true,
        data: {
          link: {
            id: publicLink.id,
            domain: publicLink.domain,
            key: publicLink.key,
            url: publicLink.url,
            shortLink: publicLink.shortLink,
            clicks: publicLink.clicks,
            leads: publicLink.leads,
            sales: publicLink.sales,
          },
          dashboard: dashboard || null,
        },
      });
    }

    // Fall back to auth check
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "Link not found or not public" }, { status: 404 });
    }

    const link = await getLinkById(id, authenticatedUser.workspaceId);
    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    const dashboard = await prisma.dashboard.findUnique({ where: { linkId: id } });
    return NextResponse.json({ success: true, data: { link, dashboard: dashboard || null } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get dashboard";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * POST /api/links/[id]/dashboard - Create dashboard settings
 */
async function handlePOST(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as
      | { workspaceId?: string; userId?: string }
      | undefined;
    if (!authenticatedUser?.workspaceId || !authenticatedUser?.userId) {
      return NextResponse.json({ success: false, message: "Authentication required" }, { status: 400 });
    }

    const { id } = await params;
    const { workspaceId, userId } = authenticatedUser;

    const link = await getLinkById(id, workspaceId);
    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    const existing = await prisma.dashboard.findUnique({ where: { linkId: id } });
    if (existing) {
      return NextResponse.json({ success: false, message: "Dashboard already exists for this link" }, { status: 409 });
    }

    const body = await request.json();
    const dashboard = await prisma.dashboard.create({
      data: {
        linkId: id,
        workspaceId,
        userId,
        showClicks: body.showClicks ?? true,
        showCountry: body.showCountry ?? true,
        showCity: body.showCity ?? false,
        showDevice: body.showDevice ?? true,
        showBrowser: body.showBrowser ?? true,
        showOs: body.showOs ?? true,
        showReferer: body.showReferer ?? true,
        showTimeseries: body.showTimeseries ?? true,
      },
    });

    // Also enable publicStats on the link if not already
    if (!link.publicStats) {
      await prisma.link.update({ where: { id }, data: { publicStats: true } });
    }

    return NextResponse.json({ success: true, data: dashboard }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create dashboard";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * PATCH /api/links/[id]/dashboard - Update dashboard settings
 */
async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    const link = await getLinkById(id, authenticatedUser.workspaceId);
    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    const existing = await prisma.dashboard.findUnique({ where: { linkId: id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Dashboard not found" }, { status: 404 });
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};
    if (body.showClicks !== undefined) updateData.showClicks = body.showClicks;
    if (body.showCountry !== undefined) updateData.showCountry = body.showCountry;
    if (body.showCity !== undefined) updateData.showCity = body.showCity;
    if (body.showDevice !== undefined) updateData.showDevice = body.showDevice;
    if (body.showBrowser !== undefined) updateData.showBrowser = body.showBrowser;
    if (body.showOs !== undefined) updateData.showOs = body.showOs;
    if (body.showReferer !== undefined) updateData.showReferer = body.showReferer;
    if (body.showTimeseries !== undefined) updateData.showTimeseries = body.showTimeseries;

    const dashboard = await prisma.dashboard.update({
      where: { linkId: id },
      data: updateData,
    });

    return NextResponse.json({ success: true, data: dashboard });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update dashboard";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

/**
 * DELETE /api/links/[id]/dashboard - Remove dashboard
 */
async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    const link = await getLinkById(id, authenticatedUser.workspaceId);
    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    const existing = await prisma.dashboard.findUnique({ where: { linkId: id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Dashboard not found" }, { status: 404 });
    }

    await prisma.dashboard.delete({ where: { linkId: id } });
    return NextResponse.json({ success: true, message: "Dashboard removed" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete dashboard";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = handleGET;

export const POST = withPermissionCheck(handlePOST, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);

export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);

export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
