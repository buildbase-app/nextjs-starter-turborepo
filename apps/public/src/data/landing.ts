import { SiteConfig } from "../config";
/**
 * Landing page content constants
 * All text content for the public marketing site sections
 */

// ─── Stats Bar ──────────────────────────────────────────────────────────────

export const STATS = [
  { label: "Emails Sent", value: 500, suffix: "K+" },
  { label: "Templates Created", value: 10, suffix: "K+" },
  { label: "Email Providers", value: 6, suffix: "" },
  { label: "Happy Teams", value: 200, suffix: "+" },
] as const;

// ─── How It Works ───────────────────────────────────────────────────────────

export const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: "Design Your Email",
    description:
      "Open the visual editor, drag blocks onto the canvas, style everything with the properties panel, and preview on desktop and mobile — all without writing a single line of code.",
    code: null,
  },
  {
    step: 2,
    title: "Send & Track",
    description:
      "Choose your email provider, pick a contact list, and hit send. EmailBuilder Studio tracks opens, clicks, and unsubscribes automatically so you know exactly how each email performs.",
    code: null,
  },
  {
    step: 3,
    title: "Automate Workflows",
    description:
      "Build multi-step automation workflows with the visual workflow builder. Trigger welcome sequences, follow-ups, and drip campaigns — set it once and let it run.",
    code: null,
  },
] as const;

// ─── Code Preview (API Usage) ──────────────────────────────────────────────

export const CODE_PREVIEW = `// Send an email using the EmailBuilder Studio API

const response = await fetch("${SiteConfig.userAppUrl}/api/v1/send", {
  method: "POST",
  headers: {
    "Authorization": "Bearer rm_live_abc123...",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    from: "hello@yourcompany.com",
    to: "customer@example.com",
    subject: "Welcome to our platform!",
    template: "welcome-email",
    variables: {
      name: "Sarah",
      actionUrl: "https://app.yourcompany.com/onboard",
    },
    tracking: {
      opens: true,
      clicks: true,
    },
  }),
});

// { success: true, messageId: "msg_xyz...", trackingId: "trk_abc..." }`;

// ─── Comparison Table ───────────────────────────────────────────────────────

export interface ComparisonFeature {
  feature: string;
  emailBuilderStudio: boolean | string;
  mailchimp: boolean | string;
  sendgrid: boolean | string;
  loops: boolean | string;
}

export const COMPARISON_FEATURES: ComparisonFeature[] = [
  { feature: "Visual Drag & Drop Editor", emailBuilderStudio: true, mailchimp: true, sendgrid: true, loops: true },
  { feature: "react-email JSX Export", emailBuilderStudio: true, mailchimp: false, sendgrid: false, loops: false },
  { feature: "Multi-Provider Sending", emailBuilderStudio: true, mailchimp: false, sendgrid: false, loops: false },
  { feature: "Open & Click Tracking", emailBuilderStudio: true, mailchimp: true, sendgrid: true, loops: true },
  { feature: "Campaign Scheduling", emailBuilderStudio: true, mailchimp: true, sendgrid: true, loops: true },
  { feature: "Workflow Automation", emailBuilderStudio: true, mailchimp: "Paid", sendgrid: "Paid", loops: true },
  { feature: "Template Variables", emailBuilderStudio: true, mailchimp: true, sendgrid: true, loops: true },
  { feature: "REST API", emailBuilderStudio: true, mailchimp: true, sendgrid: true, loops: true },
  { feature: "Contact Management", emailBuilderStudio: true, mailchimp: true, sendgrid: true, loops: true },
  { feature: "Unsubscribe Management", emailBuilderStudio: true, mailchimp: true, sendgrid: true, loops: true },
  { feature: "No Per-Email Fees", emailBuilderStudio: true, mailchimp: false, sendgrid: false, loops: false },
  { feature: "Unlimited Team Members", emailBuilderStudio: true, mailchimp: false, sendgrid: false, loops: false },
];

export const COMPARISON_HEADERS = [
  { key: "emailBuilderStudio", label: "EmailBuilder Studio", highlight: true },
  { key: "mailchimp", label: "Mailchimp", highlight: false },
  { key: "sendgrid", label: "SendGrid", highlight: false },
  { key: "loops", label: "Loops", highlight: false },
] as const;

// ─── Testimonials ───────────────────────────────────────────────────────────

export const CMS_TESTIMONIALS = [
  {
    text: "We switched from manually coding email templates to EmailBuilder Studio's visual editor and cut our template creation time by 80%. Our marketing team loves the drag-and-drop builder.",
    name: "Alex Thompson",
    job: "Head of Engineering at CloudNest",
    company: "CloudNest",
    highlightSentences: ["cut our template creation time by 80%"],
  },
  {
    text: "The multi-provider support is incredible. We route transactional emails through one provider and marketing through another — all from one dashboard with built-in tracking and analytics.",
    name: "Priya Sharma",
    job: "Director of Engineering at ScaleOps",
    company: "ScaleOps",
    highlightSentences: ["all from one dashboard with built-in tracking and analytics"],
  },
  {
    text: "We evaluated Mailchimp, SendGrid, and Loops. EmailBuilder Studio gave us the best editor, flexible sending, and zero per-email fees. It was an easy decision for our team.",
    name: "Michael Chen",
    job: "CTO at NovaTech",
    company: "NovaTech",
    highlightSentences: ["best editor, flexible sending, and zero per-email fees"],
  },
  {
    text: "Our marketing team builds beautiful emails with drag-and-drop, and our engineering team uses the API for transactional sends. The workflow automation alone replaced three other tools for us.",
    name: "Sarah Williams",
    job: "VP of Product at Elevate Labs",
    company: "Elevate Labs",
    highlightSentences: ["workflow automation alone replaced three other tools"],
  },
];
