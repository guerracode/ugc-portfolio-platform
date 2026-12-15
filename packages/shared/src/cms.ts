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
  size: z.number().int().positive().max(300000000), alt: z.string().max(500),
  purpose: z.enum(['asset','thumbnail']),
}).strict();
export const contactSubmissionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(40).optional().default(''),
  brand: z.string().trim().max(120).optional().default(''),
  service: z.string().trim().max(120).optional().default(''),
  budget: z.string().trim().max(80).optional().default(''),
  message: z.string().trim().min(10).max(2500),
  source: z.enum(['portfolio', 'tarifario']).optional().default('portfolio'),
  website: z.string().max(200).optional().default(''),
  startedAt: z.number().int().positive(),
  challengeToken: z.string().min(10).max(400),
  challengeAnswer: z.string().trim().min(1).max(20),
}).strict();
export const contactMessageStatusSchema = z.enum(['unread', 'read', 'replied', 'archived']);
export type ContactSubmission = z.infer<typeof contactSubmissionSchema>;
export type ContactMessageStatus = z.infer<typeof contactMessageStatusSchema>;
export type ProjectInput = z.infer<typeof projectInputSchema>;
