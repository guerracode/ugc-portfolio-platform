import { getPlatformProxy } from 'wrangler';
import { randomBytes, randomUUID } from 'node:crypto';
import { DEFAULT_SITE_CONFIG } from '../../../packages/shared/src/site-config.ts';
import { createAuth, type AuthBindings } from '../src/auth.ts';

function validateSlug(value: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length > 80) {
    throw new Error(`Invalid slug: ${value}`);
  }
  return value;
}

function readArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

const purgeDemos = process.argv.includes('--purge-demos');
const rotate = process.argv.includes('--rotate');
const publish = process.argv.includes('--publish');
const remote = process.argv.includes('--remote');
const email = readArg('--email')?.trim().toLowerCase();
const name = readArg('--name')?.trim();
const slugRaw = readArg('--slug')?.trim().toLowerCase();

const proxy = await getPlatformProxy<AuthBindings>(
  remote
    ? { configPath: 'wrangler.jsonc', environment: 'production', remoteBindings: true }
    : { configPath: 'wrangler.jsonc' }
);
try {
  const env: AuthBindings = remote && process.env.AUTH_SECRET
    ? { ...proxy.env, AUTH_SECRET: process.env.AUTH_SECRET }
    : proxy.env;
  if (remote) {
    if (env.AUTH_ENV !== 'production' || !env.AUTH_BASE_URL || env.AUTH_BASE_URL.includes('<tu-subdominio>')) {
      throw new Error('Configure env.production.vars.AUTH_BASE_URL with your real workers.dev or custom domain first.');
    }
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) {
      throw new Error('Set AUTH_SECRET (>= 32 chars) in your shell environment before running with --remote.');
    }
  } else if (env.AUTH_ENV !== 'local' || env.AUTH_BASE_URL !== 'http://localhost:8787') {
    throw new Error('Local configuration required');
  }

  const auth = createAuth(env);

  if (purgeDemos) {
    const demoEmails = [1, 2, 3, 4].map((i) => `creator-${i}@example.invalid`);
    const demoSlugs = [1, 2, 3, 4].map((i) => `creator-${i}-demo`);

    for (const demoEmail of demoEmails) {
      const authRow = await env.DB.prepare('SELECT id FROM auth_user WHERE email=?')
        .bind(demoEmail)
        .first<{ id: string }>();
      const userRow = await env.DB.prepare('SELECT id FROM users WHERE email=?')
        .bind(demoEmail)
        .first<{ id: string }>();

      const stmts: D1PreparedStatement[] = [];
      if (userRow) {
        stmts.push(
          env.DB.prepare('DELETE FROM admin_tenant_selection WHERE user_id=?').bind(userRow.id),
          env.DB.prepare('DELETE FROM tenant_members WHERE user_id=?').bind(userRow.id),
          env.DB.prepare('DELETE FROM auth_identity_links WHERE user_id=?').bind(userRow.id),
          env.DB.prepare('DELETE FROM users WHERE id=?').bind(userRow.id)
        );
      }
      if (authRow) {
        stmts.push(
          env.DB.prepare('DELETE FROM auth_session WHERE userId=?').bind(authRow.id),
          env.DB.prepare('DELETE FROM auth_account WHERE userId=?').bind(authRow.id),
          env.DB.prepare('DELETE FROM auth_user WHERE id=?').bind(authRow.id)
        );
      }
      if (stmts.length) await env.DB.batch(stmts);
    }

    for (const demoSlug of demoSlugs) {
      await env.DB.prepare('DELETE FROM tenants WHERE slug=?').bind(demoSlug).run();
    }
    console.log('Removed old fictional demo accounts (creator-1..4@example.invalid) and demo tenants.');
  }

  if (email || name || slugRaw) {
    if (!email || !name || !slugRaw) {
      throw new Error('Provide --email, --name, and --slug together.');
    }
    const slug = validateSlug(slugRaw);
    const password = randomBytes(18).toString('base64url');
    const existingAuth = await env.DB.prepare('SELECT id FROM auth_user WHERE email=?')
      .bind(email)
      .first<{ id: string }>();

    let authUserId: string;
    if (existingAuth) {
      if (!rotate) {
        throw new Error(`Account ${email} already exists. Pass --rotate to reset its local password.`);
      }
      const ctx = await auth.$context;
      await ctx.internalAdapter.updatePassword(existingAuth.id, await ctx.password.hash(password));
      await ctx.internalAdapter.deleteUserSessions(existingAuth.id);
      authUserId = existingAuth.id;
    } else {
      const created = await auth.api.signUpEmail({ body: { name, email, password } });
      authUserId = created.user.id;
    }

    let userRow = await env.DB.prepare('SELECT id FROM users WHERE email=?')
      .bind(email)
      .first<{ id: string }>();
    const userId = userRow?.id ?? randomUUID();

    let tenantRow = await env.DB.prepare('SELECT id FROM tenants WHERE slug=?')
      .bind(slug)
      .first<{ id: string }>();
    const tenantId = tenantRow?.id ?? randomUUID();

    const stmts: D1PreparedStatement[] = [];
    if (!userRow) {
      stmts.push(
        env.DB.prepare('INSERT INTO users(id,auth_subject,email) VALUES(?,?,?)').bind(
          userId,
          `better-auth:${authUserId}`,
          email
        )
      );
    }
    stmts.push(
      env.DB.prepare(
        'INSERT INTO auth_identity_links(auth_user_id,user_id) VALUES(?,?) ON CONFLICT(auth_user_id) DO UPDATE SET user_id=excluded.user_id'
      ).bind(authUserId, userId)
    );

    if (!tenantRow) {
      stmts.push(
        env.DB.prepare(
          'INSERT INTO tenants(id,slug,display_name,headline,bio,status) VALUES(?,?,?,?,?,?)'
        ).bind(
          tenantId,
          slug,
          name,
          'Creadora UGC · Storytelling digital',
          DEFAULT_SITE_CONFIG.about.paragraphs[0] ?? '',
          publish ? 'published' : 'draft'
        )
      );
    } else if (publish) {
      stmts.push(
        env.DB.prepare(
          "UPDATE tenants SET display_name=?, status='published', updated_at=CURRENT_TIMESTAMP WHERE id=?"
        ).bind(name, tenantId)
      );
    }

    const nameParts = name.split(/\s+/).filter(Boolean);
    const firstName = (nameParts[0] ?? name).toUpperCase();
    const lastName = (nameParts.slice(1).join(' ') || '').toUpperCase();
    const brandMark = nameParts.length >= 2
      ? `${nameParts[0]![0]}${nameParts[1]![0]}`.toUpperCase()
      : firstName.slice(0, 2);
    const initialSiteConfig = {
      ...DEFAULT_SITE_CONFIG,
      hero: {
        ...DEFAULT_SITE_CONFIG.hero,
        brandMark,
        firstName,
        lastName: lastName || DEFAULT_SITE_CONFIG.hero.lastName,
      },
      contact: {
        ...DEFAULT_SITE_CONFIG.contact,
        email,
      },
      tarifario: {
        ...DEFAULT_SITE_CONFIG.tarifario,
        creatorName: name,
      },
    };

    stmts.push(
      env.DB.prepare(
        "INSERT INTO tenant_members(tenant_id,user_id,role) VALUES(?,?,'owner') ON CONFLICT(tenant_id,user_id) DO UPDATE SET role='owner'"
      ).bind(tenantId, userId),
      env.DB.prepare(
        'INSERT OR IGNORE INTO tenant_site_config(tenant_id,config_json) VALUES(?,?)'
      ).bind(tenantId, JSON.stringify(initialSiteConfig))
    );

    await env.DB.batch(stmts);

    console.log('');
    console.log(`Creator account provisioned (${remote ? 'REMOTE production D1' : 'local only'}; shown once):`);
    console.log(`  Email:     ${email}`);
    console.log(`  Password:  ${password}`);
    console.log(`  Tenant:    ${slug} (${publish ? 'published' : 'draft'})`);
    console.log(`  Dashboard: ${remote ? env.ADMIN_ORIGIN : 'http://localhost:3001'}`);
  }
} finally {
  await proxy.dispose();
}
