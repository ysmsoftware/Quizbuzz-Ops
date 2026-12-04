import { z } from 'zod';

export const appLogoUploadSchema = z.object({
  fileData: z.string().min(1, 'fileData is required'),
  fileName: z.string().min(1, 'fileName is required'),
});

export type AppLogoUploadInput = z.infer<typeof appLogoUploadSchema>;

/** The main app owns the allowed range and refuses anything outside it. */
export const auditRetentionSchema = z.object({ days: z.number().int() }).strict();
export const orgAuditRetentionSchema = z.object({ days: z.number().int().nullable() }).strict();
