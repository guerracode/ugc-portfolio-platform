import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { HTTPException } from 'hono/http-exception';
import { slugSchema } from '@ugc/shared';
import { getPublicPortfolio } from '@ugc/database';
import privateApp from './private';
import contactApp from './contact';
import type { AuthBindings } from './auth';
import { serveMedia, type CmsBindings } from './cms';
import { runMaintenance } from './maintenance';

export type Bindings = CmsBindings & { PUBLIC_ORIGINS: string };
const app = new Hono<{ Bindings: Bindings }>();
app.use('*', (c, next) =>
  secureHeaders({
    crossOriginResourcePolicy: c.req.path.includes('/media/') ? 'cross-origin' : 'same-origin',
  })(c, next)
);
app.use('/api/public/*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  return cors({
    origin: (origin) => c.env.PUBLIC_ORIGINS.split(',').map(v => v.trim()).includes(origin) ? origin : undefined,
    allowMethods: ['GET', 'HEAD', 'OPTIONS'], credentials: false,
  })(c, next);
});
app.get('/health', c => c.json({ status: 'ok' }));
app.get('/api/public/resolve-host', async c => {
  const host = (c.req.query('host') ?? '').trim().toLowerCase().replace(/:\d+$/, '');
  if (!host || host.length > 253) return c.json({ error: 'Invalid host' }, 400);
  const row = await c.env.DB.prepare(`SELECT t.slug FROM domains d
    JOIN tenants t ON t.id = d.tenant_id
    WHERE d.hostname = ? AND t.status = 'published'`).bind(host).first<{ slug: string }>();
  if (!row) return c.json({ error: 'Domain not found' }, 404);
  return c.json({ slug: row.slug });
});
app.get('/api/public/portfolios/:slug', async c => {
  const parsed = slugSchema.safeParse(c.req.param('slug'));
  if (!parsed.success) return c.json({ error: 'Invalid slug' }, 400);
  const portfolio = await getPublicPortfolio(c.env.DB, parsed.data, c.env.AUTH_BASE_URL ?? new URL(c.req.url).origin);
  if (!portfolio) return c.json({ error: 'Portfolio not found' }, 404);
  return c.json(portfolio);
});
app.get('/api/public/media/:id',async c=>{
  const row=await c.env.DB.prepare(`SELECT m.object_key,m.mime_type FROM media m JOIN tenants t ON t.id=m.tenant_id
    WHERE m.id=? AND m.upload_state='ready' AND m.status='published' AND t.status='published'
    AND (EXISTS(SELECT 1 FROM portfolio_items p WHERE p.tenant_id=m.tenant_id AND p.media_id=m.id AND p.status='published')
      OR EXISTS(SELECT 1 FROM project_thumbnails pt JOIN portfolio_items p ON p.tenant_id=pt.tenant_id AND p.id=pt.project_id
        WHERE pt.tenant_id=m.tenant_id AND pt.media_id=m.id AND p.status='published')
      OR EXISTS(SELECT 1 FROM tenant_config_media tcm WHERE tcm.tenant_id=m.tenant_id AND tcm.media_id=m.id))`).bind(c.req.param('id')).first<{object_key:string;mime_type:string}>();
  if(!row) return c.json({error:'Not found'},404);
  const res = await serveMedia(c.env.MEDIA,row,c.req.header('range'));
  res.headers.set('Cross-Origin-Resource-Policy','cross-origin');
  return res;
});
app.route('/api/contact', contactApp);
app.route('/', privateApp);
app.notFound(c => c.json({ error: 'Not found' }, 404));
app.onError((error, c) => error instanceof HTTPException && error.status===413
  ? c.json({error:'Request too large'},413) : c.json({ error: 'Internal server error' }, 500));
// No cron is configured. This handler can be exercised locally and wired to a
// future Cron Trigger only after an explicit deployment/infrastructure review.
export default Object.assign(app,{
  scheduled(_event:ScheduledController,env:Bindings,ctx:ExecutionContext){
    ctx.waitUntil(runMaintenance(env,{apply:true}));
  },
});
