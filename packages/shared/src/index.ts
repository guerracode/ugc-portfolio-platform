import { z } from 'zod';
import { siteConfigSchema } from './site-config';
export * from './cms';
export * from './upload-recovery';
export * from './site-config';

export const slugSchema = z.string().min(1).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = z.string();
const publicMediaSchema = z.object({
  url: z.url().refine((v) => v.startsWith('https://') || (new URL(v).protocol === 'http:' && new URL(v).hostname === 'localhost'), 'HTTPS or local development required'),
  alt: text, kind: z.enum(['image', 'video']),
});
export const publicPortfolioSchema = z.object({
  slug: slugSchema, displayName: text, headline: text, bio: text,
  categories: z.array(z.object({ slug: slugSchema, name: text })),
  items: z.array(z.object({
    slug: slugSchema, title: text, description: text,
    categorySlug: slugSchema.nullable(), media: publicMediaSchema.nullable(), thumbnail: publicMediaSchema.nullable().optional(),
    publishedDate: text.optional(), metricsLabel: text.optional(),
  })),
  brands: z.array(z.object({ name: text })),
  services: z.array(z.object({ title: text, description: text })),
  siteConfig: siteConfigSchema.nullable().optional(),
});
export type PublicPortfolio = z.infer<typeof publicPortfolioSchema>;
