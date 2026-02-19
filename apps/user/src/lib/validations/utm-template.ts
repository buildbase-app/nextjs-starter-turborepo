import { z } from "zod";

export const createUtmTemplateSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
  utmTerm: z.string().max(100).optional(),
  utmContent: z.string().max(100).optional(),
  ref: z.string().max(100).optional(),
});

export const updateUtmTemplateSchema = createUtmTemplateSchema.partial();

export type CreateUtmTemplateFormData = z.infer<typeof createUtmTemplateSchema>;
export type UpdateUtmTemplateFormData = z.infer<typeof updateUtmTemplateSchema>;
