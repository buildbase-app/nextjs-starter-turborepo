/**
 * @cms/database - Vercel API Helpers
 *
 * Isolated helpers for managing domains via the Vercel API.
 * Requires VERCEL_AUTH_TOKEN, VERCEL_PROJECT_ID, and VERCEL_TEAM_ID env vars.
 */

import { VERCEL_API_BASE } from "./constants";

function getVercelConfig(): { token: string; projectId: string; teamId: string } {
  const token = process.env.VERCEL_AUTH_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID;

  if (!token) {
    throw new Error("VERCEL_AUTH_TOKEN is not configured");
  }
  if (!projectId) {
    throw new Error("VERCEL_PROJECT_ID is not configured");
  }
  if (!teamId) {
    throw new Error("VERCEL_TEAM_ID is not configured");
  }

  return { token, projectId, teamId };
}

function buildHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

/**
 * Add a domain to the Vercel project
 * POST /v10/projects/{projectId}/domains?teamId={teamId}
 */
export async function addDomainToVercel(domain: string): Promise<void> {
  const { token, projectId, teamId } = getVercelConfig();

  const response = await fetch(`${VERCEL_API_BASE}/v10/projects/${projectId}/domains?teamId=${teamId}`, {
    method: "POST",
    headers: buildHeaders(token),
    body: JSON.stringify({ name: domain }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = (body as Record<string, unknown>)?.error
      ? ((body as Record<string, Record<string, string>>).error?.message ?? "Unknown error")
      : "Unknown error";
    throw new Error(`Failed to add domain to Vercel: ${message}`);
  }
}

/**
 * Remove a domain from the Vercel project
 * DELETE /v9/projects/{projectId}/domains/{domain}?teamId={teamId}
 */
export async function removeDomainFromVercel(domain: string): Promise<void> {
  const { token, projectId, teamId } = getVercelConfig();

  const response = await fetch(`${VERCEL_API_BASE}/v9/projects/${projectId}/domains/${domain}?teamId=${teamId}`, {
    method: "DELETE",
    headers: buildHeaders(token),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = (body as Record<string, unknown>)?.error
      ? ((body as Record<string, Record<string, string>>).error?.message ?? "Unknown error")
      : "Unknown error";
    throw new Error(`Failed to remove domain from Vercel: ${message}`);
  }
}

/**
 * Get domain verification status from Vercel
 * GET /v9/projects/{projectId}/domains/{domain}?teamId={teamId}
 * Returns whether the domain is verified.
 */
export async function getDomainStatusFromVercel(domain: string): Promise<{ verified: boolean }> {
  const { token, projectId, teamId } = getVercelConfig();

  const response = await fetch(`${VERCEL_API_BASE}/v9/projects/${projectId}/domains/${domain}?teamId=${teamId}`, {
    method: "GET",
    headers: buildHeaders(token),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = (body as Record<string, unknown>)?.error
      ? ((body as Record<string, Record<string, string>>).error?.message ?? "Unknown error")
      : "Unknown error";
    throw new Error(`Failed to get domain status from Vercel: ${message}`);
  }

  const data = (await response.json()) as { verified: boolean };
  return { verified: data.verified };
}

/**
 * Get domain DNS configuration from Vercel
 * GET /v6/domains/{domain}/config?teamId={teamId}
 * Returns whether the domain is misconfigured and any conflicts.
 */
export async function getDomainConfigFromVercel(
  domain: string
): Promise<{ misconfigured: boolean; conflicts: Array<{ name: string; type: string; value: string }> }> {
  const { token, teamId } = getVercelConfig();

  const response = await fetch(`${VERCEL_API_BASE}/v6/domains/${domain}/config?teamId=${teamId}`, {
    method: "GET",
    headers: buildHeaders(token),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = (body as Record<string, unknown>)?.error
      ? ((body as Record<string, Record<string, string>>).error?.message ?? "Unknown error")
      : "Unknown error";
    throw new Error(`Failed to get domain config from Vercel: ${message}`);
  }

  const data = (await response.json()) as {
    misconfigured: boolean;
    conflicts?: Array<{ name: string; type: string; value: string }>;
  };

  return {
    misconfigured: data.misconfigured,
    conflicts: data.conflicts ?? [],
  };
}
