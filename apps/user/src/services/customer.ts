import { ApiController } from "@cms/http-client/controller";
import { HttpClientConfig } from "@cms/http-client/types";
import { env } from "@cms/env";
import type { IPaginationResponse } from "./shortlink";

const getDefaultConfig = (): HttpClientConfig => {
  const baseUrl = typeof window !== "undefined" ? window.location.origin : env.NEXT_PUBLIC_USER_APP_URL;
  return {
    serverUrl: `${baseUrl}/api`,
    secretKey: env.NEXT_PUBLIC_API_SECRET,
    encryptData: false,
    storageKeys: { TOKEN: "token" },
  };
};

// ============================================================================
// Types
// ============================================================================

export interface ICustomer {
  id: string;
  name?: string | null;
  email?: string | null;
  externalId?: string | null;
  leadsCount: number;
  salesTotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface ILeadEvent {
  id: string;
  eventName: string;
  linkId?: string | null;
  clickId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ISaleEvent {
  id: string;
  eventName: string;
  amount: number;
  currency: string;
  linkId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface ICustomerListParams {
  $page?: number;
  $limit?: number;
  search?: string;
}

// ============================================================================
// Service
// ============================================================================

export class CustomerService extends ApiController {
  protected urlPath = "/customers";

  constructor() {
    super(getDefaultConfig());
  }

  async getCustomers(params?: ICustomerListParams): Promise<IPaginationResponse<ICustomer>> {
    const query: Record<string, string> = {};
    if (params?.$page) query.$page = String(params.$page);
    if (params?.$limit) query.$limit = String(params.$limit);
    if (params?.search) query.search = params.search;
    const response = await this.get("/customers", query);
    return response.data.data;
  }

  async getCustomer(id: string): Promise<ICustomer> {
    const response = await this.get(`/customers/${id}`, {}, {});
    return response.data.data;
  }

  async createCustomer(params: { name?: string; email?: string; externalId?: string }): Promise<ICustomer> {
    const response = await this.post("/customers", {}, {}, params);
    return response.data.data;
  }

  async updateCustomer(id: string, params: { name?: string; email?: string; externalId?: string }): Promise<ICustomer> {
    const response = await this.patch(`/customers/${id}`, {}, {}, params);
    return response.data.data;
  }

  async deleteCustomer(id: string): Promise<void> {
    await this.delete(`/customers/${id}`, {}, {});
  }

  async getLeadEvents(customerId: string): Promise<ILeadEvent[]> {
    const response = await this.get(`/customers/${customerId}/leads`, {}, {});
    return response.data.data;
  }

  async getSaleEvents(customerId: string): Promise<ISaleEvent[]> {
    const response = await this.get(`/customers/${customerId}/sales`, {}, {});
    return response.data.data;
  }
}
