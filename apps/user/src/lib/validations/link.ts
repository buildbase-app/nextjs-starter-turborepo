import { z } from "zod";

export const createLinkSchema = z.object({
  url: z.string().url("Must be a valid URL"),
  key: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-zA-Z0-9_-]+$/, "Key can only contain letters, numbers, hyphens, and underscores")
    .optional(),
  domain: z.string().optional().default("mtiny.link"),
  title: z.string().max(120).optional(),
  description: z.string().max(280).optional(),
  image: z.string().url().optional(),
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
  utmTerm: z.string().max(100).optional(),
  utmContent: z.string().max(100).optional(),
  expiresAt: z.string().datetime().optional(),
  expiredUrl: z.string().url().optional(),
  password: z.string().min(1).max(100).optional(),
  proxy: z.boolean().optional(),
  publicStats: z.boolean().optional(),
  rewrite: z.boolean().optional(),
  doIndex: z.boolean().optional(),
  trackConversion: z.boolean().optional(),
  ios: z.string().url().optional(),
  android: z.string().url().optional(),
  geo: z.record(z.string(), z.string().url()).optional().nullable(),
  video: z.string().url().optional(),
  externalId: z.string().max(255).optional(),
  tenantId: z.string().max(255).optional(),
  ref: z.string().max(100).optional(),
  testVariants: z
    .array(
      z.object({
        url: z.string().url(),
        percentage: z.number().min(1).max(100),
      })
    )
    .max(10)
    .optional()
    .refine(variants => !variants || variants.reduce((sum, v) => sum + v.percentage, 0) === 100, {
      message: "Variant percentages must sum to 100",
    }),
  folderId: z.string().optional().nullable(),
  tagIds: z.array(z.string()).max(20).optional(),
});

export const updateLinkSchema = createLinkSchema.partial().extend({
  archived: z.boolean().optional(),
});

export const bulkOperationSchema = z.object({
  action: z.enum(["delete", "archive", "unarchive", "move", "assignTags", "removeTags"]),
  linkIds: z.array(z.string()).min(1).max(100),
  folderId: z.string().optional().nullable(),
  tagIds: z.array(z.string()).optional(),
});

export const bulkCreateSchema = z.object({
  links: z
    .array(
      createLinkSchema.extend({
        url: z.string().url("Must be a valid URL"),
      })
    )
    .min(1)
    .max(100),
});

export const bulkUpdateSchema = z.object({
  linkIds: z.array(z.string()).min(1).max(100),
  data: updateLinkSchema,
});

export type CreateLinkFormData = z.infer<typeof createLinkSchema>;
export type UpdateLinkFormData = z.infer<typeof updateLinkSchema>;
export type BulkOperationFormData = z.infer<typeof bulkOperationSchema>;
export type BulkCreateFormData = z.infer<typeof bulkCreateSchema>;
export type BulkUpdateFormData = z.infer<typeof bulkUpdateSchema>;
