/**
 * setup-email-provider.ts
 *
 * One-time script to add a real email provider to the database.
 * Run from the monorepo root:
 *
 *   tsx scripts/setup-email-provider.ts
 *
 * Configure via environment variables (or .env):
 *
 *   PROVIDER_TYPE   = RESEND | SMTP | MAILGUN | SENDGRID   (default: RESEND)
 *   FROM_EMAIL      = noreply@yourdomain.com
 *   FROM_NAME       = My App
 *   RESEND_API_KEY  = re_...                               (for RESEND)
 *   SMTP_HOST       = smtp.mailersend.com                  (for SMTP)
 *   SMTP_PORT       = 587
 *   SMTP_USER       = user@domain.com
 *   SMTP_PASS       = password
 *   SMTP_SECURE     = false
 *   WORKSPACE_ID    = (optional — scopes provider to a workspace)
 */

import "dotenv/config";
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { PrismaClient } from "@prisma/client";

// ── Config ───────────────────────────────────────────────────────────────────

const PROVIDER_TYPE = (process.env.PROVIDER_TYPE ?? "RESEND") as "RESEND" | "SMTP" | "MAILGUN" | "SENDGRID" | "SES";
const FROM_EMAIL = process.env.FROM_EMAIL ?? "";
const FROM_NAME = process.env.FROM_NAME ?? "App";
const WORKSPACE_ID = process.env.WORKSPACE_ID ?? undefined;

// ── Encryption (mirrors packages/email/src/core/encryption.ts) ───────────────

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

function getKey(): Buffer {
  const raw = process.env.EMAIL_ENCRYPTION_KEY;
  if (!raw) {
    // Generate and print a new key — user must add it to .env
    const key = randomBytes(32).toString("base64");
    console.log("\n⚠️  EMAIL_ENCRYPTION_KEY is not set.");
    console.log("   Add this to your apps/user/.env (and any other app that sends email):\n");
    console.log(`   EMAIL_ENCRYPTION_KEY=${key}\n`);
    console.log("   Then re-run this script.");
    process.exit(1);
  }
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) {
    console.error(`❌  EMAIL_ENCRYPTION_KEY must be 32 bytes base64. Got ${buf.length} bytes.`);
    console.error(
      "   Generate a new one: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\""
    );
    process.exit(1);
  }
  return buf;
}

function encryptConfig(config: Record<string, unknown>): string {
  const key = getKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(JSON.stringify(config), "utf8", "base64");
  encrypted += cipher.final("base64");
  const authTag = cipher.getAuthTag();
  const combined = Buffer.concat([iv, authTag, Buffer.from(encrypted, "base64")]);
  return combined.toString("base64");
}

// ── Provider config builders ──────────────────────────────────────────────────

function buildConfig(): Record<string, unknown> {
  switch (PROVIDER_TYPE) {
    case "RESEND": {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) throw new Error("RESEND_API_KEY is required for RESEND provider");
      return { apiKey };
    }
    case "SMTP": {
      const host = process.env.SMTP_HOST;
      const user = process.env.SMTP_USER;
      const pass = process.env.SMTP_PASS;
      if (!host || !user || !pass)
        throw new Error("SMTP_HOST, SMTP_USER, and SMTP_PASS are required for SMTP provider");
      return {
        host,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === "true",
        username: user,
        password: pass,
      };
    }
    case "MAILGUN": {
      const apiKey = process.env.MAILGUN_API_KEY;
      const domain = process.env.MAILGUN_DOMAIN;
      if (!apiKey || !domain) throw new Error("MAILGUN_API_KEY and MAILGUN_DOMAIN are required");
      return { apiKey, domain, region: process.env.MAILGUN_REGION ?? "us" };
    }
    case "SENDGRID": {
      const apiKey = process.env.SENDGRID_API_KEY;
      if (!apiKey) throw new Error("SENDGRID_API_KEY is required");
      return { apiKey };
    }
    default:
      throw new Error(`Unsupported PROVIDER_TYPE: ${PROVIDER_TYPE}`);
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  if (!FROM_EMAIL) {
    console.error("❌  FROM_EMAIL is required (e.g. noreply@yourdomain.com)");
    process.exit(1);
  }

  console.log(`\n🔧  Setting up ${PROVIDER_TYPE} email provider...`);
  console.log(`   From: ${FROM_NAME} <${FROM_EMAIL}>`);
  if (WORKSPACE_ID) console.log(`   Workspace: ${WORKSPACE_ID}`);
  else console.log("   Workspace: global (shared across all workspaces)");

  const config = buildConfig();
  const encryptedConfig = encryptConfig(config);

  const prisma = new PrismaClient();

  try {
    // Clear existing defaults for this workspace scope
    await prisma.emailProvider.updateMany({
      where: { workspaceId: WORKSPACE_ID ?? null, isDefault: true },
      data: { isDefault: false },
    });

    const provider = await prisma.emailProvider.create({
      data: {
        name: `${PROVIDER_TYPE} (${FROM_EMAIL})`,
        type: PROVIDER_TYPE,
        config: encryptedConfig,
        fromName: FROM_NAME,
        fromEmail: FROM_EMAIL,
        isDefault: true,
        isActive: true,
        workspaceId: WORKSPACE_ID ?? null,
      },
    });

    console.log(`\n✅  Provider created!`);
    console.log(`   ID:   ${provider.id}`);
    console.log(`   Name: ${provider.name}`);
    console.log(`   Default: yes\n`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(err => {
  console.error("❌  Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
