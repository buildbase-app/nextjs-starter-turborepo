import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getLinkById } from "@cms/database";
import { getQRAsSVGDataUri } from "@cms/qr";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/links/[id]/qr - Generate QR code for a link
 *
 * Query params:
 *  - size: 64-4096 (default 1024)
 *  - fgColor: hex color (default #000000)
 *  - bgColor: hex color (default #ffffff)
 *  - level: L|M|Q|H (default Q)
 *  - format: json|svg|png (default json)
 *  - margin: 0-10 (default 4) — QR code margin/quiet zone
 *  - hideLogo: boolean — whether to hide the center logo
 */
async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { workspaceId } = authenticatedUser;
    if (!workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;

    const link = await getLinkById(id, workspaceId);
    if (!link) {
      return NextResponse.json({ success: false, message: "Link not found" }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const size = parseInt(searchParams.get("size") || "1024", 10);
    const fgColor = searchParams.get("fgColor") || "#000000";
    const bgColor = searchParams.get("bgColor") || "#ffffff";
    const level = searchParams.get("level") || "Q";
    const format = searchParams.get("format") || "json";
    const margin = parseInt(searchParams.get("margin") || "4", 10);
    const hideLogo = searchParams.get("hideLogo") === "true";

    const validLevels = ["L", "M", "Q", "H"];
    if (!validLevels.includes(level)) {
      return NextResponse.json(
        { success: false, message: "Invalid error correction level. Must be one of: L, M, Q, H" },
        { status: 400 }
      );
    }

    if (size < 64 || size > 4096) {
      return NextResponse.json({ success: false, message: "Size must be between 64 and 4096" }, { status: 400 });
    }

    if (margin < 0 || margin > 10) {
      return NextResponse.json({ success: false, message: "Margin must be between 0 and 10" }, { status: 400 });
    }

    const qrUrl = `${link.shortLink}?qr=1`;
    const qrProps = { value: qrUrl, size, fgColor, bgColor, level, margin };

    // SVG binary download
    if (format === "svg") {
      const { getQRAsSVGString } = await import("@cms/qr/svg-string");
      const svgString = getQRAsSVGString(qrProps);
      return new NextResponse(svgString, {
        headers: {
          "Content-Type": "image/svg+xml",
          "Content-Disposition": `attachment; filename="${link.key}-qr.svg"`,
        },
      });
    }

    // PNG binary download
    if (format === "png") {
      const { getQRAsPng } = await import("@cms/qr/server");
      const pngBuffer = getQRAsPng(qrProps);
      return new NextResponse(pngBuffer, {
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": `attachment; filename="${link.key}-qr.png"`,
        },
      });
    }

    // Default: JSON with SVG data URI
    // When hideLogo is false, include imageSettings for center logo overlay
    const dataUriProps = hideLogo ? qrProps : { ...qrProps, imageSettings: undefined };
    const svgDataUri = await getQRAsSVGDataUri(dataUriProps);

    return NextResponse.json({
      success: true,
      data: {
        url: qrUrl,
        svg: svgDataUri,
        size,
        fgColor,
        bgColor,
        level,
        margin,
        hideLogo,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to generate QR code";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

// GET: Allow all workspace members to generate QR codes
export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
