import { ApiController } from "@cms/http-client/controller";
import { HttpClientConfig } from "@cms/http-client/types";
import { env } from "@cms/env";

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

export interface IWebhook {
  id: string;
  name: string;
  url: string;
  secret?: string;
  triggers: string[];
  receiverType: string;
  active: boolean;
  consecutiveFailures: number;
  createdAt: string;
  updatedAt: string;
}

export interface IWebhookListParams {
  $page?: number;
  $limit?: number;
}

// ============================================================================
// Service
// ============================================================================

export class WebhookService extends ApiController {
  protected urlPath = "/webhooks";

  constructor() {
    super(getDefaultConfig());
  }

  async getWebhooks(params?: IWebhookListParams): Promise<IWebhook[]> {
    const query: Record<string, string> = {};
    if (params?.$page) query.$page = String(params.$page);
    if (params?.$limit) query.$limit = String(params.$limit);
    const response = await this.get("/webhooks", query);
    return response.data.data;
  }

  async getWebhook(id: string): Promise<IWebhook> {
    const response = await this.get(`/webhooks/${id}`, {}, {});
    return response.data.data;
  }

  async createWebhook(params: {
    name: string;
    url: string;
    triggers: string[];
    receiverType?: string;
  }): Promise<IWebhook> {
    const response = await this.post("/webhooks", {}, {}, params);
    return response.data.data;
  }

  async updateWebhook(
    id: string,
    params: {
      name?: string;
      url?: string;
      triggers?: string[];
      receiverType?: string;
      active?: boolean;
    }
  ): Promise<IWebhook> {
    const response = await this.patch(`/webhooks/${id}`, {}, {}, params);
    return response.data.data;
  }

  async deleteWebhook(id: string): Promise<void> {
    await this.delete(`/webhooks/${id}`, {}, {});
  }
}
