import { NextRequest, NextResponse } from "next/server";
import { prisma, createNewsletterSubscriber } from "@cms/database";
import { EmailService, EMAIL_TEMPLATES } from "@cms/email";
import { env } from "@cms/env";
import type { NewsletterSubscribeRequest } from "@/types/api";

// Initialize email service
let emailInitialized = false;
async function initEmail() {
  if (!emailInitialized) {
    await EmailService.initialize(prisma);
    emailInitialized = true;
  }
}

export async function POST(request: NextRequest) {
  try {
    const data: NewsletterSubscribeRequest = await request.json();

    if (!data.email) {
      return NextResponse.json(
        { success: false, message: "Email is required" },
        { status: 400 }
      );
    }

    // Get request metadata
    const sourceIp = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || undefined;
    const referrer = request.headers.get("referer") || undefined;

    // Get UTM params from URL if present
    const url = new URL(request.url);
    const utmSource = url.searchParams.get("utm_source") || undefined;
    const utmMedium = url.searchParams.get("utm_medium") || undefined;
    const utmCampaign = url.searchParams.get("utm_campaign") || undefined;

    // Save to database with double opt-in
    const { subscriber, isNew } = await createNewsletterSubscriber(prisma, {
      email: data.email,
      source: "website",
      sourceIp,
      referrer,
      utmSource,
      utmMedium,
      utmCampaign,
      requireConfirmation: true,
    });

    console.log("[Newsletter API] Subscriber created/found:", {
      email: subscriber.email,
      isNew,
      isConfirmed: subscriber.isConfirmed,
      id: subscriber.id,
    });

    // Already confirmed — nothing more to do
    if (!isNew && subscriber.isConfirmed) {
      return NextResponse.json(
        {
          success: true,
          message: "You are already subscribed to our newsletter",
        },
        { status: 200 }
      );
    }

    // Initialize email service
    await initEmail();

    // Build confirmation URL
    const baseUrl = env.NEXT_PUBLIC_PUBLIC_APP_URL || "";
    const confirmationUrl = `${baseUrl}/api/public/newsletter/confirm?token=${subscriber.confirmToken}`;

    // Send confirmation email (new subscriber or unconfirmed re-subscriber)
    try {
      await EmailService.sendTemplate(EMAIL_TEMPLATES.NEWSLETTER_CONFIRMATION, {
        to: subscriber.email,
        variables: {
          email: subscriber.email,
          companyName: env.COMPANY_NAME || "Our Company",
          confirmationUrl,
          siteUrl: baseUrl || "#",
        },
      });
      console.log("[Newsletter API] Confirmation email sent to:", subscriber.email);
    } catch (emailError) {
      // Log but don't fail the subscription
      console.error("[Newsletter API] Failed to send confirmation email:", emailError);
    }

    // Send admin notification for new subscribers
    const adminEmail = env.ADMIN_EMAIL;
    if (adminEmail && isNew) {
      try {
        await EmailService.sendTemplate(EMAIL_TEMPLATES.NEWSLETTER_ADMIN_NOTIFICATION, {
          to: adminEmail,
          variables: {
            email: subscriber.email,
            source: "website",
            subscribedAt: new Date().toISOString(),
            adminUrl: env.ADMIN_URL || "#",
          },
        });
        console.log("[Newsletter API] Admin notification sent");
      } catch (adminEmailError) {
        console.error("[Newsletter API] Failed to send admin notification:", adminEmailError);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Please check your email to confirm your subscription",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Newsletter API] Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to subscribe to newsletter",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
