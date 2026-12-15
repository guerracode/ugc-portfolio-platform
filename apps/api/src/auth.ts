import { betterAuth } from 'better-auth';

export type AuthBindings = {
  DB: D1Database;
  AUTH_SECRET?: string;
  AUTH_BASE_URL?: string;
  ADMIN_ORIGIN?: string;
  AUTH_ENV?: string;
};

export function authSettings(env: AuthBindings) {
  if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32 || !env.AUTH_BASE_URL || !env.ADMIN_ORIGIN) {
    throw new Error('Authentication is not configured');
  }
  const base = new URL(env.AUTH_BASE_URL);
  const admin = new URL(env.ADMIN_ORIGIN);
  const local = env.AUTH_ENV === 'local';
  if (local) {
    if (![base, admin].every(u => u.protocol === 'http:' && u.hostname === 'localhost')) throw new Error('Local authentication requires localhost');
  } else if (env.AUTH_ENV !== 'production' || ![base, admin].every(u => u.protocol === 'https:')) {
    throw new Error('Production authentication requires HTTPS');
  }
  if (base.origin !== env.AUTH_BASE_URL || admin.origin !== env.ADMIN_ORIGIN) throw new Error('Exact origins required');
  return { local, base: base.origin, admin: admin.origin };
}

function buildAuth(env: AuthBindings) {
  const config = authSettings(env);
  return betterAuth({
    appName: 'BaseLink Studio',
    database: env.DB,
    secret: env.AUTH_SECRET!,
    baseURL: config.base,
    trustedOrigins: [config.admin],
    emailAndPassword: { enabled: true, minPasswordLength: 12, maxPasswordLength: 128 },
    user: { modelName: 'auth_user' },
    account: { modelName: 'auth_account', accountLinking: { enabled: false } },
    verification: { modelName: 'auth_verification' },
    session: {
      modelName: 'auth_session', expiresIn: 60 * 60 * 8, updateAge: 60 * 60,
      cookieCache: { enabled: false },
    },
    rateLimit: {
      enabled: true, storage: 'database', modelName: 'auth_rate_limit', window: 60, max: 60,
      customRules: { '/sign-in/email': { window: 60, max: 5 } },
    },
    advanced: {
      useSecureCookies: !config.local,
      cookiePrefix: 'ugc-admin',
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
      ipAddress: { ipAddressHeaders: config.local ? [] : ['cf-connecting-ip'] },
    },
    telemetry: { enabled: false },
    logger: { disabled: true },
  });
}

// Cache library initialization, not sessions: every request still reads D1.
const instances = new WeakMap<D1Database, { key: string; auth: ReturnType<typeof buildAuth> }>();
export function createAuth(env: AuthBindings) {
  authSettings(env);
  const key = [env.AUTH_ENV, env.AUTH_BASE_URL, env.ADMIN_ORIGIN, env.AUTH_SECRET].join('|');
  const existing = instances.get(env.DB);
  if (existing?.key === key) return existing.auth;
  const auth = buildAuth(env);
  instances.set(env.DB, { key, auth });
  return auth;
}
