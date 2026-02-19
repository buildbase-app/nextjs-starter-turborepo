import { NextRequest, NextResponse } from "next/server";
import { defaultRateLimiter, RATE_LIMIT_CONFIGS } from "@cms/cache/factory";

type RateLimitTier = "DEFAULT" | "STRICT" | "API" | "AUTH";

/**
 * Rate limiting middleware wrapper for API routes.
 * Uses @cms/cache UpstashRateLimiter with sliding window algorithm.
 */
export function withRateLimit(
  handler: (request: NextRequest, ...args: any[]) => Promise<NextResponse>,
  tier: RateLimitTier = "API"
) {
  return async (request: NextRequest, ...args: any[]): Promise<NextResponse> => {
    // Build identifier from IP + workspace (or IP only for unauthenticated routes)
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    const identifier = authenticatedUser?.workspaceId ? `${authenticatedUser.workspaceId}:${ip}` : ip;

    const config = RATE_LIMIT_CONFIGS[tier];
    const result = await defaultRateLimiter.checkRateLimit(identifier, config);

    if (!result.success) {
      return NextResponse.json(
        { success: false, message: "Rate limit exceeded. Please try again later." },
        {
          status: 429,
          headers: {
            "X-RateLimit-Limit": String(result.limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(result.reset),
            ...(result.retryAfter ? { "Retry-After": String(result.retryAfter) } : {}),
          },
        }
      );
    }

    const response = await handler(request, ...args);

    // Add rate limit headers to successful responses
    response.headers.set("X-RateLimit-Limit", String(result.limit));
    response.headers.set("X-RateLimit-Remaining", String(result.remaining));
    response.headers.set("X-RateLimit-Reset", String(result.reset));

    return response;
  };
}
