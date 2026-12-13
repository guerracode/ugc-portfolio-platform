import { z } from 'zod';
const slug = z.string().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const publicationSchema = z.enum(['draft','published','archived']);
export const projectInputSchema = z.object({
  slug, title: z.string().trim().min(1).max(160), description: z.string().max(5000),
  status: publicationSchema, sortOrder: z.number().int().min(0).max(100000),
  categoryId: z.string().max(100).nullable(), mediaId: z.string().max(100).nullable(), thumbnailId: z.string().max(100).nullable(),
  publishedDate: z.string().max(40).optional(),
  metricsLabel: z.string().max(160).optional(),
}).strict();
export const categoryInputSchema = z.object({slug, name:z.string().trim().min(1).max(100), status:publicationSchema, sortOrder:z.number().int().min(0).max(100000)}).strict();
export const uploadInputSchema = z.object({
  filename: z.string().min(1).max(180).regex(/^[^/\\\x00-\x1f]+$/),
  mime: z.enum(['image/jpeg','image/png','image/webp','video/mp4','video/webm']),
  size: z.number().int().positive().max(100000000), alt: z.string().max(500),
  purpose: z.enum(['asset','thumbnail']),
}).strict();
export type ProjectInput = z.infer<typeof projectInputSchema>;
