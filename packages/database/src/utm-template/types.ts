export interface CreateUtmTemplateInput {
  name: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  ref?: string;
  workspaceId: string;
  userId: string;
}

export interface UpdateUtmTemplateInput {
  name?: string;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  utmTerm?: string | null;
  utmContent?: string | null;
  ref?: string | null;
}

export interface UtmTemplateWithDetails {
  id: string;
  name: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  ref: string | null;
  workspaceId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}
