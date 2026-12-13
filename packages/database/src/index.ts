import { publicPortfolioSchema, siteConfigSchema, type PublicPortfolio, type SiteConfig } from '@ugc/shared';

type TenantRow = { id: string; slug: string; displayName: string; headline: string; bio: string };
type ItemRow = {
  slug: string; title: string; description: string; categorySlug: string | null;
  url: string | null; alt: string | null; kind: 'image' | 'video' | null;
  mediaId:string|null; state:string|null; thumbnailId:string|null; thumbnailAlt:string|null;
  publishedDate:string|null; metricsLabel:string|null;
};

export async function getPublicPortfolio(db: D1Database, slug: string, origin='http://localhost:8787'): Promise<PublicPortfolio | null> {
  // One D1 batch = one transaction/snapshot. Every child query also checks publication
  // of the tenant, so unpublishing cannot leave a partially public response.
  const tenant = db.prepare(`SELECT id, slug, display_name AS displayName, headline, bio
    FROM tenants WHERE slug = ? AND status = 'published'`).bind(slug);
  const categories = db.prepare(`SELECT c.slug, c.name FROM categories c
    JOIN tenants t ON t.id = c.tenant_id
    WHERE t.slug = ? AND t.status = 'published' AND c.status = 'published'
    ORDER BY c.sort_order, c.id`).bind(slug);
  const items = db.prepare(`SELECT p.slug, p.title, p.description, p.published_date AS publishedDate, p.metrics_label AS metricsLabel, c.slug AS categorySlug,
    m.public_url AS url, m.alt, m.kind, m.id AS mediaId,m.upload_state AS state,
    thumb.id AS thumbnailId,thumb.alt AS thumbnailAlt FROM portfolio_items p
    JOIN tenants t ON t.id = p.tenant_id
    LEFT JOIN categories c ON c.id = p.category_id AND c.tenant_id = p.tenant_id AND c.status = 'published'
    LEFT JOIN media m ON m.id = p.media_id AND m.tenant_id = p.tenant_id AND m.status = 'published' AND m.upload_state IN ('legacy','ready')
    LEFT JOIN project_thumbnails pt ON pt.tenant_id=p.tenant_id AND pt.project_id=p.id
    LEFT JOIN media thumb ON thumb.id=pt.media_id AND thumb.tenant_id=p.tenant_id AND thumb.kind='image' AND thumb.upload_state='ready' AND thumb.status='published'
    WHERE t.slug = ? AND t.status = 'published' AND p.status = 'published'
    ORDER BY p.sort_order, p.id`).bind(slug);
  const brands = db.prepare(`SELECT b.name FROM brands b JOIN tenants t ON t.id = b.tenant_id
    WHERE t.slug = ? AND t.status = 'published' AND b.status = 'published'
    ORDER BY b.sort_order, b.id`).bind(slug);
  const services = db.prepare(`SELECT s.title, s.description FROM services s JOIN tenants t ON t.id = s.tenant_id
    WHERE t.slug = ? AND t.status = 'published' AND s.status = 'published'
    ORDER BY s.sort_order, s.id`).bind(slug);
  const configStmt = db.prepare(`SELECT c.config_json AS configJson FROM tenant_site_config c JOIN tenants t ON t.id = c.tenant_id
    WHERE t.slug = ? AND t.status = 'published'`).bind(slug);
  const configMediaStmt = db.prepare(`SELECT tcm.media_id AS id FROM tenant_config_media tcm
    JOIN tenants t ON t.id = tcm.tenant_id
    JOIN media m ON m.id = tcm.media_id AND m.tenant_id = t.id
    WHERE t.slug = ? AND t.status = 'published' AND m.status = 'published' AND m.upload_state = 'ready'`).bind(slug);
  const results = await db.batch([tenant, categories, items, brands, services, configStmt, configMediaStmt]);
  const row = results[0]?.results[0] as TenantRow | undefined;
  if (!row) return null;
  const rawConfigRow = results[5]?.results[0] as { configJson?: string } | undefined;
  const readyConfigMedia = new Set(((results[6]?.results ?? []) as { id: string }[]).map((r) => r.id));
  let resolvedSiteConfig: SiteConfig | undefined;
  if (rawConfigRow?.configJson) {
    try {
      const parsed = siteConfigSchema.safeParse(JSON.parse(rawConfigRow.configJson));
      if (parsed.success) {
        const cfg = parsed.data;
        const mediaUrl = (id?: string | null, fallback?: string) =>
          id && readyConfigMedia.has(id) ? `${origin}/api/public/media/${id}` : fallback;
        resolvedSiteConfig = {
          ...cfg,
          hero: {
            ...cfg.hero,
            portraitUrl: mediaUrl(cfg.hero.portraitMediaId, cfg.hero.portraitUrl),
            floatingFrames: cfg.hero.floatingFrames?.map((frame) => ({
              ...frame,
              imageUrl: mediaUrl(frame.imageMediaId, frame.imageUrl),
            })),
          },
          scrollGuide: cfg.scrollGuide
            ? {
                ...cfg.scrollGuide,
                poses: {
                  ...cfg.scrollGuide.poses,
                  cameraUrl: mediaUrl(
                    cfg.scrollGuide.poses.cameraMediaId,
                    cfg.scrollGuide.poses.cameraUrl
                  ),
                  beautyUrl: mediaUrl(
                    cfg.scrollGuide.poses.beautyMediaId,
                    cfg.scrollGuide.poses.beautyUrl
                  ),
                  lifestyleUrl: mediaUrl(
                    cfg.scrollGuide.poses.lifestyleMediaId,
                    cfg.scrollGuide.poses.lifestyleUrl
                  ),
                },
              }
            : undefined,
          about: {
            ...cfg.about,
            imageUrl: mediaUrl(cfg.about.imageMediaId, cfg.about.imageUrl),
            accentImageUrl: mediaUrl(cfg.about.accentImageMediaId, cfg.about.accentImageUrl),
          },
          featuredReels: {
            ...cfg.featuredReels,
            items: cfg.featuredReels.items.map((reel) => ({
              ...reel,
              videoUrl: mediaUrl(reel.videoMediaId, reel.videoUrl),
              posterUrl: mediaUrl(reel.posterMediaId, reel.posterUrl),
            })),
          },
          featuredPhotos: cfg.featuredPhotos
            ? {
                ...cfg.featuredPhotos,
                items: cfg.featuredPhotos.items.map((photo) => ({
                  ...photo,
                  imageUrl: mediaUrl(photo.imageMediaId, photo.imageUrl),
                })),
              }
            : undefined,
          brandsSection: {
            ...cfg.brandsSection,
            items: cfg.brandsSection.items.map((brand) => ({
              ...brand,
              logoUrl: mediaUrl(brand.logoMediaId, brand.logoUrl),
            })),
          },
        };
      }
    } catch {
      resolvedSiteConfig = undefined;
    }
  }
  // Explicit projection: internal IDs and fields never cross this boundary.
  return publicPortfolioSchema.parse({
    slug: row.slug, displayName: row.displayName, headline: row.headline, bio: row.bio,
    categories: results[1]?.results,
    items: (results[2]?.results as ItemRow[]).map(({slug, title, description, categorySlug, url, alt, kind,mediaId,state,thumbnailId,thumbnailAlt,publishedDate,metricsLabel}) => ({
      slug, title, description, categorySlug,
      media: kind && (url || (state==='ready'&&mediaId)) ? { url:state==='ready'?`${origin}/api/public/media/${mediaId}`:url!, alt: alt ?? '', kind } : null,
      thumbnail: thumbnailId?{url:`${origin}/api/public/media/${thumbnailId}`,alt:thumbnailAlt??'',kind:'image'}:null,
      ...(publishedDate ? { publishedDate } : {}),
      ...(metricsLabel ? { metricsLabel } : {}),
    })),
    brands: results[3]?.results, services: results[4]?.results,
    ...(resolvedSiteConfig ? { siteConfig: resolvedSiteConfig } : {}),
  });
}
