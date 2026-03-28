import { NextRequest, NextResponse } from "next/server";
import { prisma, confirmNewsletterSubscriber, getNewsletterSubscriberByToken } from "@cms/database";
import { EmailService, EMAIL_TEMPLATES } from "@cms/email";
import { env } from "@cms/env";

// Initialize email service
let emailInitialized = false;
async function initEmail() {
  if (!emailInitialized) {
    await EmailService.initialize(prisma);
    emailInitialized = true;
  }
}

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const token = url.searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Token is required" },
        { status: 400 }
      );
    }

    // Look up subscriber by token to check expiry before confirming
    const subscriber = await getNewsletterSubscriberByToken(prisma, token);

    if (!subscriber) {
      return NextResponse.json(
        { success: false, message: "Invalid or already used confirmation link" },
        { status: 404 }
      );
    }

    // Check token expiration (48 hours from subscription date)
    const hoursDiff = (Date.now() - subscriber.subscribedAt.getTime()) / (1000 * 60 * 60);
    if (hoursDiff > 48) {
      return NextResponse.json(
        { success: false, message: "Confirmation link has expired. Please subscribe again to receive a new link." },
        { status: 400 }
      );
    }

    // Confirm the subscriber
    const confirmed = await confirmNewsletterSubscriber(prisma, token);

    if (!confirmed) {
      return NextResponse.json(
        { success: false, message: "Invalid or already used confirmation link" },
        { status: 404 }
      );
    }

    console.log("[Newsletter Confirm API] Subscriber confirmed:", {
      email: confirmed.email,
      id: confirmed.id,
    });

    // Initialize email service
    await initEmail();

    // Send welcome email now that they've confirmed
    try {
      await EmailService.sendTemplate(EMAIL_TEMPLATES.NEWSLETTER_WELCOME, {
        to: confirmed.email,
        variables: {
          email: confirmed.email,
          companyName: env.COMPANY_NAME || "Our Company",
          siteUrl: env.NEXT_PUBLIC_PUBLIC_APP_URL || "#",
        },
      });
      console.log("[Newsletter Confirm API] Welcome email sent to:", confirmed.email);
    } catch (emailError) {
      // Log but don't fail the confirmation
      console.error("[Newsletter Confirm API] Failed to send welcome email:", emailError);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Email confirmed! Welcome to our newsletter.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Newsletter Confirm API] Error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to confirm subscription",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
