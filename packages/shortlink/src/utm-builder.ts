export interface UTMParams {
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  term?: string | null;
  content?: string | null;
}

/**
 * Build a target URL with UTM parameters appended
 * @param baseUrl - The original target URL
 * @param utmParams - UTM parameters to append
 * @returns URL with UTM parameters
 */
export function buildTargetUrl(baseUrl: string, utmParams: UTMParams): string {
  if (!baseUrl) return baseUrl;

  const hasAnyParam = Object.values(utmParams).some(
    (v) => v !== null && v !== undefined && v !== "",
  );
  if (!hasAnyParam) return baseUrl;

  try {
    const url = new URL(baseUrl);

    if (utmParams.source) url.searchParams.set("utm_source", utmParams.source);
    if (utmParams.medium) url.searchParams.set("utm_medium", utmParams.medium);
    if (utmParams.campaign)
      url.searchParams.set("utm_campaign", utmParams.campaign);
    if (utmParams.term) url.searchParams.set("utm_term", utmParams.term);
    if (utmParams.content)
      url.searchParams.set("utm_content", utmParams.content);

    return url.toString();
  } catch {
    return baseUrl;
  }
}
