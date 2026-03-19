import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/components";
import { Html, Head, Body, Container } from "@react-email/components";
import React from "react";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";

/**
 * POST /api/export/render
 * Render EmailNode JSON to HTML string (requires authentication)
 * Body: { nodes: EmailNode[], fileName?: string }
 * Returns: { html: string, fileName: string }
 */
async function handlePOST(request: NextRequest): Promise<NextResponse> {
  try {
    const { nodes, fileName } = (await request.json()) as {
      nodes?: unknown[];
      fileName?: string;
    };

    if (!Array.isArray(nodes) || nodes.length === 0) {
      return NextResponse.json({ error: "nodes array is required and must not be empty" }, { status: 400 });
    }

    const { EmailNodeToReact } = await import("@/components/email-editor/ReactEmailRenderer");

    let html = "";
    try {
      const hasRoot = nodes.some(n => (n as { type?: string }).type === "root");
      let component: React.ReactElement;

      if (hasRoot) {
        const rootNode = nodes.find(n => (n as { type?: string }).type === "root");
        if (rootNode) {
          component = EmailNodeToReact({ node: rootNode as never }) as React.ReactElement;
        } else {
          throw new Error("Root node not found");
        }
      } else {
        const elements = nodes.map(node => EmailNodeToReact({ node: node as never }));
        component = React.createElement(
          Html,
          {},
          React.createElement(Head),
          React.createElement(Body, {}, React.createElement(Container, {}, elements))
        );
      }

      html = await render(component);
    } catch (renderError) {
      console.error("Render error:", renderError);
      throw new Error("Failed to render email nodes to HTML");
    }

    return NextResponse.json({ html, fileName: fileName ?? "email.html" });
  } catch (error) {
    console.error("[API] Failed to export HTML:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to export HTML" },
      { status: 500 }
    );
  }
}

export const POST = withPermissionCheck(handlePOST, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
