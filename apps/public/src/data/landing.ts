/**
 * Landing page content constants
 * All text content for the public marketing site sections
 */

// ─── Stats Bar ──────────────────────────────────────────────────────────────

export const STATS = [
  { label: "Email Blocks", value: 13, suffix: "+" },
  { label: "Email Providers", value: 6, suffix: "" },
  { label: "Starter Templates", value: 8, suffix: "" },
  { label: "Export Formats", value: 3, suffix: "" },
] as const;

// ─── Architecture ──────────────────────────────────────────────────────────

export interface ArchNode {
  name: string;
  description: string;
  color: string;
}

export const ARCH_APPS: ArchNode[] = [
  { name: "public", description: "Marketing & Tracking", color: "#6366F1" },
  { name: "admin", description: "Platform Admin", color: "#06B6D4" },
  { name: "user", description: "Email Editor & Campaigns", color: "#10B981" },
  { name: "docs", description: "API Documentation", color: "#F59E0B" },
  { name: "video", description: "Media Assets", color: "#EC4899" },
];

export const ARCH_PACKAGES: ArchNode[] = [
  { name: "ui", description: "Shared Components", color: "#6366F1" },
  { name: "database", description: "Prisma + Models", color: "#06B6D4" },
  { name: "email", description: "Multi-Provider Sending", color: "#8B5CF6" },
  { name: "components", description: "Email Editor UI", color: "#EC4899" },
  { name: "storage", description: "Asset Storage", color: "#14B8A6" },
  { name: "cache", description: "Redis Caching", color: "#10B981" },
  { name: "qstash", description: "Email Queue", color: "#F59E0B" },
  { name: "env", description: "Environment Config", color: "#F97316" },
];

// ─── Tech Stack ─────────────────────────────────────────────────────────────

export interface TechItem {
  name: string;
  category: string;
}

export const TECH_CATEGORIES = [
  "Framework",
  "Email",
  "Database",
  "Styling",
  "Deployment",
  "Tools",
] as const;

export const TECH_STACK: TechItem[] = [
  { name: "Next.js 16", category: "Framework" },
  { name: "React 19", category: "Framework" },
  { name: "TypeScript 5.9", category: "Framework" },
  { name: "Turborepo", category: "Framework" },
  { name: "react-email", category: "Email" },
  { name: "Resend / SES / SendGrid", category: "Email" },
  { name: "Handlebars Templates", category: "Email" },
  { name: "QStash Queue", category: "Email" },
  { name: "MongoDB", category: "Database" },
  { name: "Prisma ORM", category: "Database" },
  { name: "Upstash Redis", category: "Database" },
  { name: "Tailwind CSS", category: "Styling" },
  { name: "shadcn/ui", category: "Styling" },
  { name: "Framer Motion", category: "Styling" },
  { name: "Vercel", category: "Deployment" },
  { name: "Docker", category: "Deployment" },
  { name: "ESLint", category: "Tools" },
  { name: "Prettier", category: "Tools" },
  { name: "Vitest", category: "Tools" },
  { name: "Playwright", category: "Tools" },
];

// ─── How It Works ───────────────────────────────────────────────────────────

export const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: "Design Visually",
    description:
      "Open the drag-and-drop editor. Pick from 13+ block types — text, buttons, images, columns — and arrange them on the canvas. See changes in real-time.",
    code: "yarn dev --filter=user",
  },
  {
    step: 2,
    title: "Export & Send",
    description:
      "Export your template as react-email JSX, raw HTML, or plain text. Send test emails directly from the editor, or use the API to trigger sends programmatically.",
    code: "POST /api/v1/templates/render",
  },
  {
    step: 3,
    title: "Automate Campaigns",
    description:
      "Create campaigns with audience segmentation, schedule sends, and build automation workflows. Track opens, clicks, and unsubscribes — all from one dashboard.",
    code: "POST /api/campaigns/send",
  },
] as const;

// ─── Code Preview ───────────────────────────────────────────────────────────

export const CODE_PREVIEW = `// WelcomeEmail.tsx — react-email component

import {
  Html, Head, Body, Container,
  Text, Button, Img, Hr,
} from "@react-email/components";

export function WelcomeEmail({ name, actionUrl }) {
  return (
    <Html>
      <Head />
      <Body style={{ fontFamily: "sans-serif", background: "#f9fafb" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Img src="/logo.png" width={120} alt="Logo" />
          <Text style={{ fontSize: "24px", fontWeight: "bold" }}>
            Welcome, {name}!
          </Text>
          <Text>We're excited to have you on board.</Text>
          <Button
            href={actionUrl}
            style={{ background: "#6366F1", color: "#fff",
                     padding: "12px 24px", borderRadius: "8px" }}
          >
            Get Started
          </Button>
          <Hr />
          <Text style={{ color: "#666", fontSize: "12px" }}>
            Unsubscribe · Manage preferences
          </Text>
        </Container>
      </Body>
    </Html>
  );
}`;

// ─── Comparison Table ───────────────────────────────────────────────────────

export interface ComparisonFeature {
  feature: string;
  reactMail: boolean | string;
  reactEmail: boolean | string;
  mailchimp: boolean | string;
  mjml: boolean | string;
}

export const COMPARISON_FEATURES: ComparisonFeature[] = [
  { feature: "Visual Drag & Drop Editor", reactMail: true, reactEmail: false, mailchimp: true, mjml: false },
  { feature: "react-email JSX Output", reactMail: true, reactEmail: true, mailchimp: false, mjml: false },
  { feature: "Multi-Provider Sending", reactMail: true, reactEmail: false, mailchimp: false, mjml: false },
  { feature: "Open & Click Tracking", reactMail: true, reactEmail: false, mailchimp: true, mjml: false },
  { feature: "Campaign Automation", reactMail: true, reactEmail: false, mailchimp: true, mjml: false },
  { feature: "Workflow Builder", reactMail: true, reactEmail: false, mailchimp: "Paid", mjml: false },
  { feature: "Template Variables", reactMail: true, reactEmail: true, mailchimp: true, mjml: true },
  { feature: "Self-Hosted", reactMail: true, reactEmail: true, mailchimp: false, mjml: true },
  { feature: "Open Source", reactMail: true, reactEmail: true, mailchimp: false, mjml: true },
  { feature: "REST API", reactMail: true, reactEmail: false, mailchimp: true, mjml: "Limited" },
  { feature: "Contact Management", reactMail: true, reactEmail: false, mailchimp: true, mjml: false },
  { feature: "Unsubscribe Management", reactMail: true, reactEmail: false, mailchimp: true, mjml: false },
];

export const COMPARISON_HEADERS = [
  { key: "reactMail", label: "ReactMail", highlight: true },
  { key: "reactEmail", label: "react-email", highlight: false },
  { key: "mailchimp", label: "Mailchimp", highlight: false },
  { key: "mjml", label: "MJML", highlight: false },
] as const;

// ─── Testimonials ───────────────────────────────────────────────────────────

export const CMS_TESTIMONIALS = [
  {
    text: "We switched from manually coding email templates to ReactMail's visual editor and cut our template creation time by 80%. The react-email JSX export means our devs can still tweak things in code.",
    name: "Alex Thompson",
    job: "Head of Engineering at CloudNest",
    company: "CloudNest",
    highlightSentences: ["cut our template creation time by 80%"],
  },
  {
    text: "The multi-provider support is incredible. We route transactional emails through SES and marketing through SendGrid — all from one dashboard with built-in tracking and analytics.",
    name: "Priya Sharma",
    job: "Director of Engineering at ScaleOps",
    company: "ScaleOps",
    highlightSentences: ["all from one dashboard with built-in tracking and analytics"],
  },
  {
    text: "We evaluated Mailchimp, SendGrid's editor, and Loops. ReactMail gave us full control, self-hosting, and zero per-email fees. The open-source model was the deciding factor.",
    name: "Michael Chen",
    job: "CTO at NovaTech",
    company: "NovaTech",
    highlightSentences: ["full control, self-hosting, and zero per-email fees"],
  },
  {
    text: "Our marketing team builds beautiful emails with drag-and-drop, and our engineering team gets clean react-email components. The workflow automation alone replaced three other tools for us.",
    name: "Sarah Williams",
    job: "VP of Product at Elevate Labs",
    company: "Elevate Labs",
    highlightSentences: ["workflow automation alone replaced three other tools"],
  },
];
