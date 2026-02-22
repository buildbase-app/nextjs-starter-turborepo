import { z } from "zod";

export const createDomainSchema = z.object({
  slug: z
    .string()
    .min(3)
    .max(253)
    .regex(/^([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/, "Must be a valid domain name")
    .transform(v => v.toLowerCase().trim()),
  placeholder: z.string().url().optional(),
  expiredUrl: z.string().url().optional(),
  notFoundUrl: z.string().url().optional(),
});

export const updateDomainSchema = z.object({
  placeholder: z.string().url().optional().nullable(),
  expiredUrl: z.string().url().optional().nullable(),
  notFoundUrl: z.string().url().optional().nullable(),
  primary: z.boolean().optional(),
  archived: z.boolean().optional(),
  logo: z.string().url().optional().nullable(),
  linkRetentionDays: z.number().int().min(1).max(365).optional().nullable(),
  caseSensitive: z.boolean().optional(),
  appleAppSiteAssociation: z.record(z.unknown()).optional().nullable(),
  assetLinks: z.array(z.record(z.unknown())).optional().nullable(),
});

export type CreateDomainFormData = z.infer<typeof createDomainSchema>;
export type UpdateDomainFormData = z.infer<typeof updateDomainSchema>;
