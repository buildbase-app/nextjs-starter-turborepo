/**
 * GET /api/email-templates/starters
 * Returns the list of built-in starter templates (metadata + design JSON).
 * No auth required — these are read-only defaults.
 */

import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const STARTERS_METADATA = [
  {
    id: "blank",
    name: "Blank",
    description: "Start with a clean canvas",
    accentColor: "#6366F1",
    emoji: "📄",
  },
  {
    id: "welcome-email",
    name: "Welcome Email",
    description: "Onboard new users with style",
    accentColor: "#0e7dc2",
    emoji: "👋",
  },
  {
    id: "password-reset",
    name: "Password Reset",
    description: "Secure reset with expiry notice",
    accentColor: "#f44336",
    emoji: "🔐",
  },
  {
    id: "magic-link",
    name: "Magic Link",
    description: "Passwordless one-click sign-in",
    accentColor: "#6366f1",
    emoji: "✨",
  },
  {
    id: "newsletter",
    name: "Newsletter",
    description: "Rich layout for featured articles",
    accentColor: "#059669",
    emoji: "📰",
  },
  {
    id: "invoice-receipt",
    name: "Invoice / Receipt",
    description: "Itemized billing with totals",
    accentColor: "#D97706",
    emoji: "🧾",
  },
  {
    id: "order-confirmation",
    name: "Order Confirmation",
    description: "Order success with tracking section",
    accentColor: "#16A34A",
    emoji: "✅",
  },
  {
    id: "changelog",
    name: "Changelog / Update",
    description: "Feature highlights and improvements",
    accentColor: "#0891B2",
    emoji: "🚀",
  },
] as const;

// Resolve path to the DND templates directory.
// In Turborepo, process.cwd() is the app directory (apps/user),
// so we go up two levels to the monorepo root then into packages.
function getDndDir(): string {
  return path.join(process.cwd(), "../../packages/email/src/templates/defaults/dnd");
}

export async function GET() {
  const dndDir = getDndDir();

  const starters = await Promise.all(
    STARTERS_METADATA.map(async meta => {
      try {
        const filePath = path.join(dndDir, `${meta.id}.json`);
        const content = await fs.readFile(filePath, "utf-8");
        const parsed = JSON.parse(content) as unknown;
        // The editor store expects nodes as an array [rootNode].
        // JSON files may be stored as a bare root object — wrap if needed.
        const design = Array.isArray(parsed) ? parsed : [parsed];
        return { ...meta, design };
      } catch {
        return { ...meta, design: null };
      }
    })
  );

  return NextResponse.json({ success: true, data: starters });
}
