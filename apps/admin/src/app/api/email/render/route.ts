import { NextRequest, NextResponse } from "next/server";
import { renderTemplate } from "@cms/email/templates/renderer";

/**
 * POST /api/email/render
 * Render email HTML with provided variables
 * Body: { html: string, variables: Record<string, unknown> }
 */
export async function POST(request: NextRequest) {
  try {
    const { html, variables = {} } = await request.json();

    if (!html || typeof html !== "string") {
      return NextResponse.json(
        { error: "HTML content is required and must be a string" },
        { status: 400 }
      );
    }

    // Render the template with provided variables
    const rendered = renderTemplate(html, variables);

    return NextResponse.json({ html: rendered });
  } catch (error) {
    console.error("[API] Failed to render email:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to render email" },
      { status: 500 }
    );
  }
}
