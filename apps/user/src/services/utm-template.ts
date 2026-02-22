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

export interface IUtmTemplate {
  id: string;
  name: string;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  ref?: string | null;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Service
// ============================================================================

export class UtmTemplateService extends ApiController {
  protected urlPath = "/utm-templates";

  constructor() {
    super(getDefaultConfig());
  }

  async getTemplates(): Promise<IUtmTemplate[]> {
    const response = await this.get("/utm-templates", {});
    return response.data.data;
  }

  async getTemplate(id: string): Promise<IUtmTemplate> {
    const response = await this.get(`/utm-templates/${id}`, {}, {});
    return response.data.data;
  }

  async createTemplate(params: {
    name: string;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
    utmTerm?: string;
    utmContent?: string;
    ref?: string;
  }): Promise<IUtmTemplate> {
    const response = await this.post("/utm-templates", {}, {}, params);
    return response.data.data;
  }

  async updateTemplate(
    id: string,
    params: {
      name?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      utmTerm?: string;
      utmContent?: string;
      ref?: string;
    }
  ): Promise<IUtmTemplate> {
    const response = await this.patch(`/utm-templates/${id}`, {}, {}, params);
    return response.data.data;
  }

  async deleteTemplate(id: string): Promise<void> {
    await this.delete(`/utm-templates/${id}`, {}, {});
  }
}
