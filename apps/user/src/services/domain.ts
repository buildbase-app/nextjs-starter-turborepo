/**
 * Domain API Service
 *
 * Client-side API for interacting with domain endpoints.
 * Handles custom domain CRUD, verification, and configuration.
 */

import { ApiController } from "@cms/http-client/controller";
import { HttpClientConfig } from "@cms/http-client/types";
import { env } from "@cms/env";

/**
 * Default HTTP client configuration for domain service
 */
const getDefaultConfig = (): HttpClientConfig => {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : env.NEXT_PUBLIC_USER_APP_URL;

  return {
    serverUrl: `${baseUrl}/api`,
    secretKey: env.NEXT_PUBLIC_API_SECRET,
    encryptData: false,
    storageKeys: {
      TOKEN: "token",
    },
  };
};

// ============================================================================
// Types
// ============================================================================

export interface IDomain {
  id: string;
  slug: string;
  verified: boolean;
  primary: boolean;
  placeholder: string | null;
  expiredUrl: string | null;
  notFoundUrl: string | null;
  archived: boolean;
  lastChecked: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IDomainVerification {
  slug: string;
  verified: boolean;
  misconfigured: boolean;
  conflicts: Array<{ name: string; type: string; value: string }>;
  dnsType: "A" | "CNAME";
  dnsName: string;
  dnsValue: string;
}

// ============================================================================
// Service
// ============================================================================

export class DomainService extends ApiController {
  protected urlPath = "/domains";

  constructor() {
    super(getDefaultConfig());
  }

  async listDomains(): Promise<IDomain[]> {
    const response = await this.get("/domains", {});
    return response.data.data;
  }

  async getDomain(id: string): Promise<IDomain> {
    const response = await this.get(`/domains/${id}`, {}, {});
    return response.data.data;
  }

  async createDomain(params: {
    slug: string;
    placeholder?: string;
    expiredUrl?: string;
    notFoundUrl?: string;
  }): Promise<IDomain> {
    const response = await this.post("/domains", {}, {}, params);
    return response.data.data;
  }

  async updateDomain(
    id: string,
    params: {
      primary?: boolean;
      placeholder?: string;
      expiredUrl?: string;
      notFoundUrl?: string;
      archived?: boolean;
    }
  ): Promise<IDomain> {
    const response = await this.patch(`/domains/${id}`, {}, {}, params);
    return response.data.data;
  }

  async deleteDomain(id: string): Promise<void> {
    await this.delete(`/domains/${id}`, {}, {});
  }

  async verifyDomain(id: string): Promise<IDomainVerification> {
    const response = await this.post(`/domains/${id}/verify`, {}, {}, {});
    return response.data.data;
  }
}
