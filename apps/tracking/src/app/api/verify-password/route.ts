import { NextRequest, NextResponse } from "next/server";
import { getLinkByDomainKey } from "@cms/database";
import { verifyPassword, buildTargetUrl, detectBot, detectQr } from "@cms/shortlink";
import { recordClickEvent } from "../../../lib/record-click";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const domain = formData.get("domain") as string | null;
  const key = formData.get("key") as string | null;
  const password = formData.get("password") as string | null;

  if (!domain || !key || !password) {
    return NextResponse.redirect(new URL("/", request.url), { status: 302 });
  }

  const link = await getLinkByDomainKey(domain, key.toLowerCase());
  if (!link || !link.password) {
    return NextResponse.redirect(new URL("/", request.url), { status: 302 });
  }

  const isValid = await verifyPassword(password, link.password);
  if (!isValid) {
    const errorUrl = new URL("/password", request.url);
    errorUrl.searchParams.set("domain", domain);
    errorUrl.searchParams.set("key", key);
    errorUrl.searchParams.set("error", "1");
    return NextResponse.redirect(errorUrl.toString(), { status: 302 });
  }

  // Build target URL with UTM params
  const targetUrl = buildTargetUrl(link.url, {
    source: link.utmSource,
    medium: link.utmMedium,
    campaign: link.utmCampaign,
    term: link.utmTerm,
    content: link.utmContent,
  });

  // Record click (fire-and-forget)
  const userAgent = request.headers.get("user-agent") || "";
  const isBot = detectBot(userAgent);
  const isQr = detectQr(request.url);

  if (!isBot) {
    const workspaceId = (link as unknown as { workspaceId: string }).workspaceId;
    recordClickEvent({
      linkId: link.id,
      workspaceId,
      request,
      trigger: isQr ? "qr" : "link",
    }).catch(() => {});
  }

  return NextResponse.redirect(targetUrl, { status: 302 });
}
