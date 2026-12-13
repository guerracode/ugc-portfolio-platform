import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { slugSchema } from '@ugc/shared';
import { createAuth, authSettings, type AuthBindings } from './auth';
import cms, { PART_BYTES, type CmsBindings } from './cms';

type Principal = { userId: string; authId: string; sessionId: string; email: string; name: string };
const privateApp = new Hono<{ Bindings: CmsBindings; Variables: { principal: Principal } }>();
const isPart = (path:string) => /^\/api\/private\/cms\/uploads\/[^/]+\/parts\/\d+$/.test(path);
const isSiteConfig = (path:string) => path === '/api/private/cms/site-config';
privateApp.use('*', async (c, next) => {
  if (!c.req.path.startsWith('/api/auth/') && !c.req.path.startsWith('/api/private/')) return next();
  c.header('Cache-Control', 'no-store');
  c.header('Pragma', 'no-cache');
  c.header('X-Robots-Tag', 'noindex, nofollow');
  let settings;
  try { settings = authSettings(c.env); } catch { return c.json({ error: 'Authentication unavailable' }, 503); }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    if (c.req.header('origin') !== settings.admin || c.req.header('sec-fetch-site') === 'cross-site') {
      return c.json({ error: 'Forbidden origin' }, 403);
    }
    const required=isPart(c.req.path)?'application/octet-stream':'application/json';
    if (c.req.header('content-type')?.split(';')[0] !== required) return c.json({ error: 'Invalid content type' }, 415);
  }
  return cors({ origin: settings.admin, credentials: true, allowMethods: ['GET', 'POST', 'OPTIONS'], allowHeaders: ['Content-Type'] })(c, next);
});
privateApp.use('*', (c,next)=>bodyLimit({maxSize:isPart(c.req.path)?PART_BYTES:isSiteConfig(c.req.path)?65536:16384})(c,next));

// Only these two Better Auth endpoints are exposed. No public registration,
// password changes, account linking or raw get-session/token response.
privateApp.post('/api/auth/sign-in/email', async c => {
  const response = await createAuth(c.env).handler(c.req.raw);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json');
  return new Response(JSON.stringify(response.ok ? { ok: true } : { error: 'Sign in failed' }), { status: response.status, headers });
});
privateApp.post('/api/auth/sign-out', c => createAuth(c.env).handler(c.req.raw));
privateApp.use('/api/private/*', async (c, next) => {
  const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: 'Unauthorized' }, 401);
  const link = await c.env.DB.prepare('SELECT user_id FROM auth_identity_links WHERE auth_user_id = ?').bind(session.user.id).first<{user_id: string}>();
  if (!link) return c.json({ error: 'Forbidden' }, 403);
  c.set('principal', { userId: link.user_id, authId: session.user.id, sessionId: session.session.id, email: session.user.email, name: session.user.name });
  await next();
});
privateApp.get('/api/private/me', async c => {
  const p = c.get('principal');
  const tenants = await c.env.DB.prepare(`SELECT t.slug, t.display_name AS displayName, m.role FROM tenant_members m
    JOIN tenants t ON t.id = m.tenant_id WHERE m.user_id = ? ORDER BY t.slug`).bind(p.userId).all();
  return c.json({ profile: { name: p.name, email: p.email }, tenants: tenants.results });
});
privateApp.post('/api/private/select-tenant', async c => {
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: 'Invalid request' }, 400); }
  const parsed = slugSchema.safeParse(body && typeof body === 'object' && 'slug' in body ? body.slug : undefined);
  if (!parsed.success) return c.json({ error: 'Invalid slug' }, 400);
  const p = c.get('principal');
  // Candidate slug never grants access: membership and role are authoritative.
  const member = await c.env.DB.prepare(`SELECT m.tenant_id FROM tenant_members m JOIN tenants t ON t.id = m.tenant_id
    WHERE m.user_id = ? AND t.slug = ? AND m.role IN ('owner','editor','viewer')`).bind(p.userId, parsed.data).first<{tenant_id: string}>();
  if (!member) return c.json({ error: 'Forbidden' }, 403);
  await c.env.DB.prepare(`INSERT INTO admin_tenant_selection(session_id,tenant_id,user_id) VALUES(?,?,?)
    ON CONFLICT(session_id) DO UPDATE SET tenant_id=excluded.tenant_id,user_id=excluded.user_id`).bind(p.sessionId, member.tenant_id, p.userId).run();
  return c.json({ ok: true });
});
privateApp.get('/api/private/dashboard', async c => {
  const p = c.get('principal');
  const membership = c.env.DB.prepare(`SELECT t.slug, t.display_name AS displayName, t.headline, t.bio, t.status, m.role
    FROM admin_tenant_selection s JOIN tenant_members m ON m.tenant_id=s.tenant_id AND m.user_id=s.user_id
    JOIN tenants t ON t.id=m.tenant_id
    WHERE s.session_id=? AND s.user_id=? AND m.role IN ('owner','editor','viewer')`).bind(p.sessionId, p.userId);
  // Constant SQL fragments, no client interpolation. D1 batch keeps membership
  // and all content reads in one transaction; every query enforces membership.
  const scope = `tenant_id IN (SELECT s.tenant_id FROM admin_tenant_selection s
    JOIN tenant_members m ON m.tenant_id=s.tenant_id AND m.user_id=s.user_id
    WHERE s.session_id=? AND s.user_id=? AND m.role IN ('owner','editor','viewer'))`;
  const results = await c.env.DB.batch([
    membership,
    c.env.DB.prepare(`SELECT slug,title,description,status FROM portfolio_items WHERE ${scope} ORDER BY sort_order,id`).bind(p.sessionId,p.userId),
    c.env.DB.prepare(`SELECT slug,name,status FROM categories WHERE ${scope} ORDER BY sort_order,id`).bind(p.sessionId,p.userId),
    c.env.DB.prepare(`SELECT name,status FROM brands WHERE ${scope} ORDER BY sort_order,id`).bind(p.sessionId,p.userId),
    c.env.DB.prepare(`SELECT title,description,status FROM services WHERE ${scope} ORDER BY sort_order,id`).bind(p.sessionId,p.userId),
  ]);
  const member = results[0]?.results[0] as {
    slug: string; displayName: string; headline: string; bio: string; status: string; role: string;
  } | undefined;
  if (!member) return c.json({ error: 'Select an authorized tenant' }, 403);
  return c.json({ profile: { name: p.name, email: p.email }, tenant: {
    slug: member.slug, displayName: member.displayName, headline: member.headline, bio: member.bio, status: member.status, role: member.role,
  }, items: results[1]?.results, categories: results[2]?.results, brands: results[3]?.results, services: results[4]?.results });
});
privateApp.route('/api/private/cms',cms);
export default privateApp;
