import { readFile } from 'node:fs/promises';
import { URL as NodeURL } from 'node:url';
import { Miniflare } from 'miniflare';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app, { type Bindings } from '../src/index';
import { publicPortfolioSchema } from '@ugc/shared';

let mf: Miniflare;
let db: D1Database;
let env: Bindings;
async function sql(source: string) {
  const clean=source.replace(/--[^\n]*/g,'');
  const triggers=[...clean.matchAll(/CREATE TRIGGER[\s\S]*?\nEND;/g)].map(m=>m[0]);
  for (const statement of [...clean.replace(/CREATE TRIGGER[\s\S]*?\nEND;/g,'').split(';').filter(s=>s.trim()),...triggers]) await db.prepare(statement).run();
}
const request = (path: string, init?: RequestInit) => app.request(path, init, env);
beforeAll(async () => {
  mf = new Miniflare({ modules: true, script: 'export default {fetch(){return new Response("ok")}}',
    compatibilityDate: '2026-07-01', d1Databases: ['DB'], r2Buckets: ['MEDIA'] });
  db = await mf.getD1Database('DB') as unknown as D1Database;
  env = { DB: db, MEDIA: await mf.getR2Bucket('MEDIA') as unknown as R2Bucket, PUBLIC_ORIGINS: 'http://localhost:3000' };
  await sql(await readFile(new NodeURL('../../../packages/database/migrations/0001_initial.sql', import.meta.url), 'utf8'));
  await sql(await readFile(new NodeURL('../../../packages/database/migrations/0003_cms.sql', import.meta.url), 'utf8'));
  await sql(await readFile(new NodeURL('../../../packages/database/migrations/0005_site_config.sql', import.meta.url), 'utf8'));
  await sql(await readFile(new NodeURL('../../../packages/database/migrations/0006_item_metrics.sql', import.meta.url), 'utf8'));
  await sql(await readFile(new NodeURL('../../../packages/database/migrations/0007_contact_messages.sql', import.meta.url), 'utf8'));
  await sql(await readFile(new NodeURL('../../../packages/database/migrations/0008_contact_source.sql', import.meta.url), 'utf8'));
  await sql(await readFile(new NodeURL('../../../packages/database/migrations/0009_contact_phone.sql', import.meta.url), 'utf8'));
  await sql(await readFile(new NodeURL('../../../packages/database/seeds/demo.sql', import.meta.url), 'utf8'));
  await sql(`
    UPDATE tenants SET internal_notes = 'PRIVATE_TENANT' WHERE id = 'demo-caro';
    UPDATE portfolio_items SET internal_notes = 'PRIVATE_ITEM' WHERE id = 'demo-item';
    UPDATE services SET internal_price_cents = 987654 WHERE id = 'demo-service';
    INSERT INTO tenants(id,slug,display_name,status) VALUES ('other','other-demo','OTHER_TENANT','published'), ('draft','draft-demo','DRAFT_TENANT','draft'), ('empty','empty-demo','Empty','published'), ('archived','archived-demo','Archived','archived');
    INSERT INTO users(id,auth_subject,email) VALUES ('user','PRIVATE_SUBJECT','fictional@example.invalid');
    INSERT INTO tenant_members(tenant_id,user_id,role) VALUES ('demo-caro','user','owner');
    INSERT INTO domains(id,tenant_id,hostname) VALUES ('domain','demo-caro','private.example.invalid');
    INSERT INTO media(id,tenant_id,object_key,public_url,kind,status) VALUES
      ('private-media','demo-caro','PRIVATE_R2_KEY','https://example.invalid/PRIVATE_MEDIA','image','draft'),
      ('public-media','demo-caro','SECRET_PUBLIC_R2_KEY','https://example.invalid/public.jpg','image','published'),
      ('other-media','other','OTHER_KEY','https://example.invalid/other.jpg','image','published');
    INSERT INTO categories(id,tenant_id,slug,name,status) VALUES ('private-category','demo-caro','private','PRIVATE_CATEGORY','draft'), ('other-category','other','other','OTHER_CATEGORY','published');
    INSERT INTO portfolio_items(id,tenant_id,slug,title,category_id,media_id,status) VALUES
      ('private-item','demo-caro','private','PRIVATE_DRAFT',NULL,NULL,'draft'),
      ('archived-item','demo-caro','archived','PRIVATE_ARCHIVED',NULL,NULL,'archived'),
      ('public-private-links','demo-caro','filtered','Visible','private-category','private-media','published'),
      ('public-public-links','demo-caro','with-media','With media',NULL,'public-media','published'),
      ('other-item','other','other','OTHER_ITEM','other-category','other-media','published'),
      ('draft-child','draft','draft-child','PRIVATE_CHILD',NULL,NULL,'published');
    INSERT INTO brands(id,tenant_id,name,status) VALUES ('private-brand','demo-caro','PRIVATE_BRAND','draft'), ('other-brand','other','OTHER_BRAND','published');
    INSERT INTO services(id,tenant_id,title,status) VALUES ('private-service','demo-caro','PRIVATE_SERVICE','draft'), ('other-service','other','OTHER_SERVICE','published');
  `);
}, 30000);
afterAll(async () => { await mf?.dispose(); });

describe('public API with real local D1 SQL', () => {
  it('reports liveness without returning bindings', async () => {
    const response = await request('/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });
  it('returns the public contract and only published tenant content', async () => {
    const response = await request('/api/public/portfolios/caro-demo?tenant_id=other');
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(publicPortfolioSchema.safeParse(body).success).toBe(true);
    expect(Object.keys(body as object).sort()).toEqual(['slug','displayName','headline','bio','categories','items','brands','services'].sort());
    const serialized = JSON.stringify(body);
    for (const privateValue of ['PRIVATE_', 'OTHER_', 'SECRET_', 'example.invalid/private', 'auth_subject', 'tenant_id', 'internal_', 'object_key', '987654', 'fictional@', 'user_id', 'verified_at']) {
      expect(serialized).not.toContain(privateValue);
    }
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
  it('redacts unpublished related category and media, allows explicitly public media', async () => {
    const data = publicPortfolioSchema.parse(await (await request('/api/public/portfolios/caro-demo')).json());
    expect(data.items.find(i => i.slug === 'filtered')).toMatchObject({ media: null, categorySlug: null });
    expect(data.items.find(i => i.slug === 'with-media')?.media?.url).toBe('https://example.invalid/public.jpg');
    expect(data.categories).toEqual([{ slug: 'lifestyle', name: 'Lifestyle' }]);
    expect(data.brands).toEqual([{ name: 'Marca de ejemplo' }]);
    expect(data.services).toEqual([{ title: 'Video UGC', description: 'Concepto, narrativa y edición para una historia breve.' }]);
  });
  it.each(['missing','draft-demo','archived-demo'] )('returns indistinguishable 404 for %s', async slug => {
    const response = await request(`/api/public/portfolios/${slug}`);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Portfolio not found' });
  });
  it('supports a published empty portfolio', async () => {
    const data = publicPortfolioSchema.parse(await (await request('/api/public/portfolios/empty-demo')).json());
    expect(data.items).toEqual([]);
    expect(data.services).toEqual([]);
  });
  it('stops serving content immediately after tenant unpublication', async () => {
    await db.prepare("UPDATE tenants SET status = 'draft' WHERE id = ?").bind('demo-caro').run();
    try {
      const response = await request('/api/public/portfolios/caro-demo');
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({ error: 'Portfolio not found' });
      expect(response.headers.get('cache-control')).toBe('no-store');
    } finally {
      await db.prepare("UPDATE tenants SET status = 'published' WHERE id = ?").bind('demo-caro').run();
    }
  });
  it.each(["x' OR 1=1--", 'UPPERCASE', 'a'.repeat(81)])('rejects invalid slug %s', async slug => {
    expect((await request(`/api/public/portfolios/${encodeURIComponent(slug)}`)).status).toBe(400);
  });
  it('enforces cross-tenant media and category references at SQL level', async () => {
    for (const [column, id] of [['media_id','other-media'],['category_id','other-category']]) {
      await expect(db.prepare(`UPDATE portfolio_items SET ${column} = ? WHERE id = ?`).bind(id, 'demo-item').run()).rejects.toThrow();
    }
    expect((await db.prepare('PRAGMA foreign_key_check').all()).results).toEqual([]);
  });
  it.each(['POST','PUT','PATCH','DELETE'])('does not allow public %s', async method => {
    expect((await request('/api/public/portfolios/caro-demo', { method })).status).toBe(404);
  });
  it('only allows configured browser origins without credentials', async () => {
    const allowed = await request('/api/public/portfolios/caro-demo', { headers: { Origin: 'http://localhost:3000' } });
    expect(allowed.headers.get('access-control-allow-origin')).toBe('http://localhost:3000');
    expect(allowed.headers.has('access-control-allow-credentials')).toBe(false);
    const denied = await request('/api/public/portfolios/caro-demo', { headers: { Origin: 'https://untrusted.example.invalid' } });
    expect(denied.headers.get('access-control-allow-origin')).toBeNull();
  });
  it('hides SQL errors and infrastructure details', async () => {
    const broken = { ...env, DB: { prepare() { throw new Error('SECRET_DB_DETAILS'); } } as unknown as D1Database };
    const response = await app.request('/api/public/portfolios/caro-demo', {}, broken);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Internal server error' });
  });
});
