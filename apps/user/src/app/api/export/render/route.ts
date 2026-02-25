import { NextRequest, NextResponse } from "next/server";
import { render } from "@react-email/components";
import { Html, Head, Body, Container } from "@react-email/components";
import type { EmailNode } from "@/types/email-editor";
import React from "react";

// Import the renderer function dynamically to avoid circular deps
// In production, this would be properly separated

/**
 * POST /api/export/render
 * Render EmailNode JSON to HTML string
 * Body: { nodes: EmailNode[], fileName?: string }
 * Returns: { html: string, fileName: string }
 */
export async function POST(request: NextRequest) {
  try {
    const { nodes, fileName } = await request.json();

    if (!Array.isArray(nodes) || nodes.length === 0) {
      return NextResponse.json(
        { error: "nodes array is required and must not be empty" },
        { status: 400 }
      );
    }

    // Dynamically import the renderer to avoid SSR issues
    const { EmailNodeToReact } = await import("@/components/email-editor/ReactEmailRenderer");

    // Render nodes to HTML using @react-email/render
    let html = "";
    try {
      // Check if we have a root node
      const hasRoot = nodes.some(n => n.type === "root");
      
      let component: React.ReactElement;

      if (hasRoot) {
        // Render root node directly
        const rootNode = nodes.find(n => n.type === "root");
        if (rootNode) {
          component = EmailNodeToReact({ node: rootNode }) as React.ReactElement;
        } else {
          throw new Error("Root node not found");
        }
      } else {
        // Wrap nodes in a default root
        const elements = nodes.map(node => 
          EmailNodeToReact({ node })
        );
        
        component = React.createElement(Html, {},
          React.createElement(Head),
          React.createElement(Body, {},
            React.createElement(Container, {},
              elements
            )
          )
        );
      }

      // Render to HTML string
      html = await render(component);
    } catch (renderError) {
      console.error("Render error:", renderError);
      throw new Error("Failed to render email nodes to HTML");
    }

    return NextResponse.json({
      html,
      fileName: fileName || "email.html",
    });
  } catch (error) {
    console.error("[API] Failed to export HTML:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to export HTML" },
      { status: 500 }
    );
  }
}
