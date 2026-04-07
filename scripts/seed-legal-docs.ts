/**
 * seed-legal-docs.ts
 *
 * Seeds Privacy Policy, Terms of Service, and Disclaimer pages into the docs
 * system as published doc posts at the root level (no folder).
 *
 * Run from the monorepo root:
 *
 *   tsx scripts/seed-legal-docs.ts
 *
 * Optional env vars:
 *
 *   SKIP_IF_EXISTS=true   Skip creating a page if a doc with that slug already exists (default: true)
 *   PUBLISHED=true        Publish docs immediately (default: true)
 *
 * The admin can edit any of these pages later via the admin panel at:
 *   /docs/posts
 */

import "dotenv/config";
import { PrismaClient } from "@prisma/client";

// ── Config ────────────────────────────────────────────────────────────────────

const SKIP_IF_EXISTS = true;
const PUBLISHED = false;

// ── Legal page content ────────────────────────────────────────────────────────

const LEGAL_PAGES = [
  {
    title: "Privacy Policy",
    slug: "privacy-policy",
    order: 1,
    seoTitle: "Privacy Policy — EmailBuilder Studio",
    seoDescription: "Read how EmailBuilder Studio collects, uses, and protects your personal data.",
    seoKeywords: ["privacy policy", "data protection", "GDPR"],
    content: `# Privacy Policy

**Last updated:** ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}

## 1. Introduction

Welcome to **EmailBuilder Studio** ("we", "our", or "us"). We are committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our service.

## 2. Information We Collect

### Information you provide directly
- **Account data:** Name, email address, and password when you register.
- **Billing data:** Payment method details processed securely by our payment provider. We do not store full card numbers.
- **Content data:** Email templates, campaigns, and other content you create within the platform.

### Information collected automatically
- **Usage data:** Pages visited, features used, actions taken, and time spent.
- **Device data:** IP address, browser type, operating system, and referring URLs.
- **Cookies:** Session tokens and preference cookies. See our Cookie Policy section below.

## 3. How We Use Your Information

We use the information we collect to:
- Provide, operate, and improve our services.
- Process transactions and send related billing information.
- Send transactional emails (password resets, security alerts).
- Respond to your support requests.
- Monitor usage and detect abuse or security incidents.
- Comply with legal obligations.

We do **not** sell your personal data to third parties.

## 4. Sharing Your Information

We may share your information with:
- **Service providers** who help us operate the platform (hosting, payment processing, analytics) — under strict data processing agreements.
- **Legal authorities** if required by law, court order, or to protect the rights and safety of our users or the public.
- **Business transfers** in the event of a merger, acquisition, or sale of assets.

## 5. Data Retention

We retain your data for as long as your account is active or as necessary to provide services. You may request deletion of your account and associated data at any time by contacting us.

## 6. Cookies

We use essential cookies for authentication and session management, and optional analytics cookies to understand how the service is used. You can disable non-essential cookies in your browser settings.

## 7. Your Rights

Depending on your location, you may have the right to:
- Access the personal data we hold about you.
- Correct inaccurate data.
- Request deletion of your data.
- Object to or restrict processing.
- Data portability.

To exercise any of these rights, contact us at the email below.

## 8. Security

We implement industry-standard security measures including encryption at rest and in transit, access controls, and regular security audits. However, no system is 100% secure.

## 9. Children's Privacy

Our service is not directed to children under 16. We do not knowingly collect personal data from children.

## 10. Changes to This Policy

We may update this policy from time to time. We will notify you of significant changes by email or via an in-app notice. Continued use of the service after changes constitutes acceptance.

## 11. Contact Us

If you have questions about this Privacy Policy, please contact us at:

**Email:** support@emailbuilderstudio.com
`,
  },
  {
    title: "Terms of Service",
    slug: "terms-of-service",
    order: 2,
    seoTitle: "Terms of Service — EmailBuilder Studio",
    seoDescription: "Review the Terms of Service governing your use of EmailBuilder Studio.",
    seoKeywords: ["terms of service", "terms and conditions", "user agreement"],
    content: `# Terms of Service

**Last updated:** ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}

## 1. Acceptance of Terms

By accessing or using **EmailBuilder Studio** ("Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the Service.

## 2. Description of Service

EmailBuilder Studio is a cloud-based email design and delivery platform. We provide tools to create, send, and track email campaigns. The Service is provided on a subscription basis with tiered plans.

## 3. Accounts

- You must be at least 18 years old to create an account.
- You are responsible for maintaining the confidentiality of your login credentials.
- You are responsible for all activity that occurs under your account.
- You must notify us immediately of any unauthorized use of your account.

## 4. Subscription and Payment

- Paid features require a valid credit card on file.
- Subscriptions are billed in advance on a monthly or annual basis.
- All fees are non-refundable except where required by law or at our sole discretion.
- We reserve the right to change pricing with 30 days' notice. Continued use after a price change constitutes acceptance.
- Failure to pay may result in suspension or termination of your account.

## 5. Acceptable Use

You agree **not** to use the Service to:
- Send unsolicited bulk email (spam) or violate anti-spam laws (CAN-SPAM, GDPR, etc.).
- Transmit any content that is unlawful, harmful, threatening, abusive, or defamatory.
- Infringe on any intellectual property rights.
- Attempt to gain unauthorized access to any part of the Service or its infrastructure.
- Use the Service to distribute malware or phishing content.
- Resell or sublicense the Service without our written permission.

Violation of these rules may result in immediate termination of your account without refund.

## 6. Intellectual Property

- The Service and all its components (software, UI, branding) are owned by us and protected by intellectual property laws.
- You retain ownership of the content you create using the Service.
- By using the Service, you grant us a limited license to store and process your content solely to provide the Service.

## 7. Availability and Uptime

We strive to provide a reliable service but do not guarantee 100% uptime. We may perform maintenance that temporarily interrupts the Service, and we will endeavor to provide advance notice where possible.

## 8. Termination

We may suspend or terminate your account at any time for violation of these Terms or for any other reason at our discretion, with or without notice. You may cancel your account at any time from your account settings.

## 9. Limitation of Liability

To the maximum extent permitted by law, we shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits or data, arising out of your use of or inability to use the Service.

Our total liability to you for any claims arising from your use of the Service shall not exceed the amount you paid us in the 12 months preceding the claim.

## 10. Disclaimer of Warranties

The Service is provided "as is" and "as available" without warranties of any kind, either express or implied, including but not limited to fitness for a particular purpose or non-infringement.

## 11. Governing Law

These Terms are governed by the laws of the jurisdiction in which we operate, without regard to conflict of law principles.

## 12. Changes to Terms

We reserve the right to modify these Terms at any time. We will provide notice of material changes. Your continued use of the Service after such notice constitutes acceptance of the updated Terms.

## 13. Contact

For questions about these Terms, contact us at:

**Email:** support@emailbuilderstudio.com
`,
  },
  {
    title: "Disclaimer",
    slug: "disclaimer",
    order: 3,
    seoTitle: "Disclaimer — EmailBuilder Studio",
    seoDescription: "Important disclaimers regarding the use of EmailBuilder Studio and its content.",
    seoKeywords: ["disclaimer", "legal disclaimer", "liability"],
    content: `# Disclaimer

**Last updated:** ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}

## General Disclaimer

The information provided by **EmailBuilder Studio** on this platform is for general informational and operational purposes only. While we make every effort to keep the information accurate and up to date, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, suitability, or availability of the Service or the information, products, or related graphics contained herein.

## No Professional Advice

Nothing on this platform constitutes legal, financial, compliance, or professional advice of any kind. You should consult qualified professionals before making decisions based on information provided through the Service.

## Email Deliverability

EmailBuilder Studio provides tools for designing and sending emails. However, we cannot guarantee:
- Delivery of emails to recipients' inboxes (deliverability depends on many factors including recipient mail servers, spam filters, and sender reputation).
- That emails will not be marked as spam.
- The accuracy of open rates, click rates, or other analytics metrics (these depend on recipient client behavior).

You are solely responsible for complying with all applicable email marketing laws and regulations (including CAN-SPAM, GDPR, CASL) when using the Service.

## Third-Party Services

The Service integrates with third-party email providers and services. We are not responsible for the availability, accuracy, or practices of those third-party services. Use of third-party services is subject to their own terms and policies.

## External Links

The Service may contain links to external websites. These links are provided for your convenience only. We have no control over the content of those sites and accept no responsibility for them or for any loss or damage that may arise from your use of them.

## Limitation of Liability

To the fullest extent permitted by applicable law, EmailBuilder Studio shall not be liable for any loss or damage arising directly or indirectly from your use of or reliance on the Service or any information provided through it.

## Changes

We reserve the right to modify this disclaimer at any time. Changes will be effective immediately upon posting to the platform.

## Contact

If you have any questions about this disclaimer, please contact us at:

**Email:** support@emailbuilderstudio.com
`,
  },
];

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log("\n📄  Seeding legal doc pages (root level)...");
  console.log(`   Published: ${PUBLISHED}`);
  console.log(`   Skip if exists: ${SKIP_IF_EXISTS}\n`);

  const prisma = new PrismaClient();

  try {
    let created = 0;
    let skipped = 0;

    for (const page of LEGAL_PAGES) {
      // Check if a root-level doc post with this slug already exists
      const existing = await prisma.docPost.findFirst({
        where: { slug: page.slug, folderId: null, deleted: false },
      });

      if (existing) {
        if (SKIP_IF_EXISTS) {
          console.log(`   SKIP  "${page.title}" — already exists (id: ${existing.id})`);
          skipped++;
          continue;
        }
        // Update existing
        await prisma.docPost.update({
          where: { id: existing.id },
          data: {
            title: page.title,
            content: page.content,
            order: page.order,
            seoTitle: page.seoTitle,
            seoDescription: page.seoDescription,
            seoKeywords: page.seoKeywords,
            published: PUBLISHED,
            publishedAt: PUBLISHED ? new Date() : null,
          },
        });
        console.log(`   UPDATE "${page.title}" → /docs/${page.slug} (id: ${existing.id})`);
        created++;
        continue;
      }

      const doc = await prisma.docPost.create({
        data: {
          title: page.title,
          slug: page.slug,
          content: page.content,
          order: page.order,
          folderId: null,
          published: PUBLISHED,
          publishedAt: PUBLISHED ? new Date() : null,
          seoTitle: page.seoTitle,
          seoDescription: page.seoDescription,
          seoKeywords: page.seoKeywords,
        },
      });

      console.log(`   CREATE "${page.title}" → /docs/${page.slug} (id: ${doc.id})`);
      created++;
    }

    console.log(`\n✅  Done! ${created} page(s) created/updated, ${skipped} skipped.`);
    console.log(`\n   Edit these pages anytime in the admin panel at /docs/posts`);
    console.log(`\n   Pages are accessible at:`);
    for (const page of LEGAL_PAGES) {
      console.log(`   · /docs/${page.slug}`);
    }
    console.log();
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(err => {
  console.error("❌  Error:", err instanceof Error ? err.message : err);
  // process.exit(1);
});
