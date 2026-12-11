import { readFile } from 'node:fs/promises';
import { URL as NodeURL } from 'node:url';
import { randomBytes } from 'node:crypto';
import { Miniflare } from 'miniflare';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getMigrations } from 'better-auth/db/migration';
import app, { type Bindings } from '../src/index';
import { createAuth, authSettings } from '../src/auth';

let mf: Miniflare;
let db: D1Database;
let env: Bindings;
const cookies: Record<string, string> = {};
const authIds: Record<string, string> = {};
const passwords: Record<string, string> = {};
const origin = 'http://localhost:3001';
const url = 'http://localhost:8787';
const cookieHeader = (response: Response) => response.headers.getSetCookie().map(v => v.split(';')[0]).join('; ');
const req = (path: string, cookie?: string, body?: object, extra: Record<string,string> = {}) => app.request(url + path, {
  method: body ? 'POST' : 'GET', headers: { Origin: origin, ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...extra },
  ...(body ? { body: JSON.stringify(body) } : {}),
}, env);
async function sql(source: string) {
  const clean=source.replace(/--[^\n]*/g,'');
  const triggers=[...clean.matchAll(/CREATE TRIGGER[\s\S]*?\nEND;/g)].map(m=>m[0]);
  for (const statement of [...clean.replace(/CREATE TRIGGER[\s\S]*?\nEND;/g,'').split(';').filter(s=>s.trim()),...triggers]) await db.prepare(statement).run();
}
beforeAll(async () => {
  mf = new Miniflare({ modules: true, script: 'export default {fetch(){return new Response("ok")}}',
    compatibilityDate: '2026-07-01', d1Databases: ['DB'], r2Buckets: ['MEDIA'] });
  db = await mf.getD1Database('DB') as unknown as D1Database;
  env = { DB: db, MEDIA: await mf.getR2Bucket('MEDIA') as unknown as R2Bucket, PUBLIC_ORIGINS: 'http://localhost:3000',
    AUTH_ENV: 'local', AUTH_BASE_URL: url, ADMIN_ORIGIN: origin, AUTH_SECRET: randomBytes(48).toString('base64url') };
  for (const file of ['0001_initial.sql', '0002_auth.sql','0003_cms.sql']) await sql(await readFile(new NodeURL(`../../../packages/database/migrations/${file}`, import.meta.url), 'utf8'));
  const auth = createAuth(env);
  for (const [index, role] of ['owner', 'editor', 'viewer', 'outsider'].entries()) {
    const password = randomBytes(24).toString('base64url');
    passwords[role] = password;
    const email = `${role}@example.invalid`;
    const result = await auth.api.signUpEmail({ body: { email, name: role, password } });
    authIds[role] = result.user.id;
    await db.batch([
      db.prepare('INSERT INTO users(id,auth_subject,email) VALUES(?,?,?)').bind(role, `better-auth:${result.user.id}`, email),
      db.prepare('INSERT INTO auth_identity_links(auth_user_id,user_id) VALUES(?,?)').bind(result.user.id, role),
      db.prepare("INSERT INTO tenants(id,slug,display_name,status,internal_notes) VALUES(?,?,?,'draft','PRIVATE_NOTE')").bind(role, `tenant-${index}`, `Tenant ${index}`),
      db.prepare('INSERT INTO tenant_members(tenant_id,user_id,role) VALUES(?,?,?)').bind(role, role, role === 'outsider' ? 'viewer' : role),
      db.prepare("INSERT INTO portfolio_items(id,tenant_id,slug,title,status,internal_notes) VALUES(?,?,? ,?,'draft','SECRET_NOTE')").bind(role, role, `item-${index}`, `Private project ${index}`),
    ]);
    const response = await req('/api/auth/sign-in/email', undefined, { email, password });
    expect(response.status).toBe(200);
    cookies[role] = cookieHeader(response);
    expect(response.headers.get('set-cookie')).toMatch(/HttpOnly/i);
    expect(response.headers.get('set-cookie')).toMatch(/SameSite=Lax/i);
    expect(await response.json()).toEqual({ ok: true });
  }
  await db.prepare("INSERT INTO tenant_members(tenant_id,user_id,role) VALUES('editor','owner','viewer')").run();
}, 60000);
afterAll(async () => { await mf?.dispose(); });

describe('authentication and membership authorization', { timeout: 20000 }, () => {
  it('matches the installed Better Auth schema without missing tables or columns', async () => {
    const migration = await getMigrations(createAuth(env).options);
    expect(migration.toBeCreated).toEqual([]);
    expect(migration.toBeAdded).toEqual([]);
    expect(migration.schemaProblems).toEqual([]);
  });
  it('rejects unauthenticated and forged sessions', async () => {
    for (const cookie of [undefined, 'ugc-admin.session_token=forged']) {
      expect((await req('/api/private/me', cookie)).status).toBe(401);
      expect((await req('/api/private/dashboard', cookie)).status).toBe(401);
      expect((await req('/api/private/select-tenant', cookie, { slug: 'tenant-0' })).status).toBe(401);
    }
  });
  it.each(['owner','editor','viewer'])('allows %s to read only its selected tenant, including drafts', async role => {
    const index = ['owner','editor','viewer'].indexOf(role);
    const selected = await req('/api/private/select-tenant', cookies[role], { slug: `tenant-${index}`, tenant_id: 'outsider', role: 'owner' });
    expect(selected.status).toBe(200);
    const response = await req('/api/private/dashboard?tenant_id=outsider', cookies[role]);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const data = await response.json() as { tenant: { slug: string; role: string }; items: {title:string;status:string}[] };
    expect(data.tenant.slug).toBe(`tenant-${index}`);
    expect(data.tenant.role).toBe(role);
    expect(data.items).toEqual([{slug:`item-${index}`, title:`Private project ${index}`, description:'',status:'draft'}]);
    const serialized = JSON.stringify(data);
    for (const field of ['password','token','auth_subject','internal_notes','SECRET_NOTE','PRIVATE_NOTE','object_key']) expect(serialized).not.toContain(field);
  });
  it('denies cross-tenant selection and enumeration without changing selection', async () => {
    for (const slug of ['tenant-3', 'missing-tenant']) {
      const response = await req('/api/private/select-tenant', cookies.owner, { slug });
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: 'Forbidden' });
    }
    const data = await (await req('/api/private/dashboard', cookies.owner)).json() as {tenant:{slug:string}};
    expect(data.tenant.slug).toBe('tenant-0');
  });
  it('lists only memberships and validates multi-tenant selection on the server', async () => {
    const me = await (await req('/api/private/me', cookies.owner)).json() as {tenants:{slug:string;role:string}[]};
    expect(me.tenants.map(t=>t.slug)).toEqual(['tenant-0','tenant-1']);
    expect((await req('/api/private/select-tenant', cookies.owner, { slug:'tenant-1' })).status).toBe(200);
    const data = await (await req('/api/private/dashboard', cookies.owner)).json() as {tenant:{slug:string;role:string}};
    expect(data.tenant).toMatchObject({slug:'tenant-1',role:'viewer'});
  });
  it('revalidates membership after revocation, even with an existing session/selection', async () => {
    await db.prepare("DELETE FROM tenant_members WHERE tenant_id='editor' AND user_id='owner'").run();
    expect((await req('/api/private/dashboard', cookies.owner)).status).toBe(403);
    expect((await req('/api/private/select-tenant', cookies.owner, {slug:'tenant-1'})).status).toBe(403);
  });
  it('does not allow any role to edit content', async () => {
    for (const role of ['owner','editor','viewer']) expect((await req('/api/private/items', cookies[role], { title:'injected' })).status).toBe(404);
  });
  it('requires approved Origin and JSON on mutations, including login and logout', async () => {
    for (const path of ['/api/auth/sign-in/email','/api/auth/sign-out','/api/private/select-tenant']) {
      for (const headers of [{ Origin: 'https://evil.example.invalid' }, { Origin: '' }, { 'Sec-Fetch-Site': 'cross-site' }]) {
        expect((await req(path,cookies.owner, {slug:'tenant-0'}, headers)).status).toBe(403);
      }
      expect((await req(path,cookies.owner, {}, { 'Content-Type': 'text/plain' })).status).toBe(415);
    }
  });
  it('keeps credentialed CORS restricted to the admin origin', async () => {
    const allowed = await req('/api/private/me', cookies.owner);
    expect(allowed.headers.get('access-control-allow-origin')).toBe(origin);
    expect(allowed.headers.get('access-control-allow-credentials')).toBe('true');
    const denied = await req('/api/private/me', cookies.owner, undefined, { Origin:'http://localhost:3000' });
    expect(denied.headers.get('access-control-allow-origin')).not.toBe('http://localhost:3000');
    const preflight = await app.request(url+'/api/private/select-tenant', { method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST'} },env);
    expect(preflight.status).toBe(204);
  });
  it('does not expose registration, password changes or raw session tokens', async () => {
    for (const path of ['/api/auth/sign-up/email','/api/auth/change-password']) expect((await req(path, cookies.owner, {})).status).toBe(404);
    expect((await req('/api/auth/get-session',cookies.owner)).status).toBe(404);
  });
  it('stores a library password hash instead of plaintext', async () => {
    const account = await db.prepare('SELECT password FROM auth_account WHERE userId=?').bind(authIds.owner).first<{password:string}>();
    expect(account?.password).toBeTruthy();
    expect(account?.password).not.toBe(passwords.owner);
  });
  it('denies expired sessions', async () => {
    await db.prepare('UPDATE auth_session SET expiresAt=? WHERE userId=?').bind(new Date(0).toISOString(),authIds.editor).run();
    expect((await req('/api/private/me',cookies.editor)).status).toBe(401);
  });
  it('denies an authenticated identity without an application link', async () => {
    await db.prepare('DELETE FROM auth_identity_links WHERE auth_user_id=?').bind(authIds.outsider).run();
    expect((await req('/api/private/me',cookies.outsider)).status).toBe(403);
  });
  it('invalidates the session server-side on logout', async () => {
    expect((await req('/api/auth/sign-out',cookies.viewer, {})).status).toBe(200);
    expect((await req('/api/private/me',cookies.viewer)).status).toBe(401);
  });
  it('rejects an incorrect password and rate limits repeated logins', async () => {
    const bad = await req('/api/auth/sign-in/email',undefined,{email:'owner@example.invalid',password:randomBytes(24).toString('hex')});
    expect(bad.status).toBe(401);
    const limited = await req('/api/auth/sign-in/email',undefined,{email:'owner@example.invalid',password:passwords.owner});
    expect(limited.status).toBe(429);
  });
  it('requires HTTPS and Secure cookies outside explicit localhost mode', async () => {
    expect(()=>authSettings({...env,AUTH_ENV:'production'})).toThrow();
    const prod = createAuth({...env,AUTH_ENV:'production',AUTH_BASE_URL:'https://api.example.invalid',ADMIN_ORIGIN:'https://admin.example.invalid'});
    const response = await prod.api.signInEmail({body:{email:'owner@example.invalid',password:passwords.owner!},asResponse:true});
    expect(response.status).toBe(200);
    expect(response.headers.get('set-cookie')).toMatch(/Secure/);
    expect(response.headers.get('set-cookie')).toMatch(/HttpOnly/);
    expect(response.headers.get('set-cookie')).not.toMatch(/Domain=/i);
  });
  it('fails closed when the secret is absent', async () => {
    const { AUTH_SECRET: _secret, ...missing } = env;
    const response = await app.request(url+'/api/private/me',{},missing);
    expect(response.status).toBe(503);
  });
});
