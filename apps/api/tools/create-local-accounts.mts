import { getPlatformProxy } from 'wrangler';
import { randomBytes, randomUUID } from 'node:crypto';
import { createAuth, type AuthBindings } from '../src/auth.ts';

// CLI only: never imported by the Worker and no provisioning HTTP endpoint.
const rotate = process.argv.includes('--rotate');
const proxy = await getPlatformProxy<AuthBindings>({ configPath: 'wrangler.jsonc' });
try {
  const env = proxy.env;
  if (env.AUTH_ENV !== 'local' || env.AUTH_BASE_URL !== 'http://localhost:8787') throw new Error('Local configuration required');
  const auth = createAuth(env);
  const accounts = [];
  for (let index = 1; index <= 4; index++) {
    const email = `creator-${index}@example.invalid`;
    const existing = await env.DB.prepare('SELECT id FROM auth_user WHERE email=?').bind(email).first();
    if (existing && !rotate) throw new Error('Demo identity exists. Use --rotate to replace local passwords and revoke sessions.');
    if (!existing && rotate) throw new Error('Create all four fictional accounts before rotating.');
  }
  for (let index = 1; index <= 4; index++) {
    const email = `creator-${index}@example.invalid`;
    const password = randomBytes(24).toString('base64url');
    if (rotate) {
      const identity = await env.DB.prepare('SELECT id FROM auth_user WHERE email=?').bind(email).first<{id:string}>();
      if (!identity) throw new Error('Missing demo identity');
      const context = await auth.$context;
      await context.internalAdapter.updatePassword(identity.id, await context.password.hash(password));
      await context.internalAdapter.deleteUserSessions(identity.id);
      accounts.push({ email, password, tenant: `creator-${index}-demo` });
      continue;
    }
    const result = await auth.api.signUpEmail({ body: { name: `Creadora ficticia ${index}`, email, password } });
    const userId = randomUUID();
    const tenantId = randomUUID();
    const slug = `creator-${index}-demo`;
    await env.DB.batch([
      env.DB.prepare('INSERT INTO users(id,auth_subject,email) VALUES(?,?,?)').bind(userId, `better-auth:${result.user.id}`, email),
      env.DB.prepare('INSERT INTO auth_identity_links(auth_user_id,user_id) VALUES(?,?)').bind(result.user.id, userId),
      env.DB.prepare("INSERT INTO tenants(id,slug,display_name,headline,status) VALUES(?,?,?,?,'draft')").bind(tenantId, slug, `Creadora ficticia ${index}`, 'Perfil privado de prueba'),
      env.DB.prepare("INSERT INTO tenant_members(tenant_id,user_id,role) VALUES(?,?,'owner')").bind(tenantId, userId),
      env.DB.prepare("INSERT INTO portfolio_items(id,tenant_id,slug,title,status) VALUES(?,?,?,?,'draft')").bind(randomUUID(), tenantId, 'primer-borrador', `Borrador ficticio ${index}`),
    ]);
    accounts.push({ email, password, tenant: slug });
  }
  // Show once, or pipe directly to the smoke test. Never persist plaintext passwords.
  if (process.argv.includes('--json')) console.log('LOCAL_ACCOUNT_JSON=' + JSON.stringify(accounts));
  else {
    console.log('Local credentials (shown once; not saved). Store in a password manager if needed.');
    for (const account of accounts) console.log(`${account.email}  ${account.password}  ${account.tenant}`);
  }
} finally { await proxy.dispose(); }
