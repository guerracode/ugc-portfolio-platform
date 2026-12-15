import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { contactSubmissionSchema, slugSchema } from '@ugc/shared';
import type { CmsBindings } from './cms';

type ContactBindings = CmsBindings & { PUBLIC_ORIGINS: string };

const contactApp = new Hono<{ Bindings: ContactBindings }>();

const CHALLENGE_TTL_MS = 15 * 60 * 1000;
const MIN_HUMAN_MS = 2500;
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_REQUESTS = 3;
const TENANT_WINDOW_MS = 60 * 60 * 1000;
const TENANT_MAX_REQUESTS = 20;

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  return toHex(await crypto.subtle.digest('SHA-256', bytes));
}

async function signPayload(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return toHex(sig);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function checkRateLimit(
  db: D1Database,
  key: string,
  windowMs: number,
  maxCount: number,
  now: number
): Promise<boolean> {
  const row = await db
    .prepare('SELECT window_start AS windowStart, count FROM contact_rate_limits WHERE key = ?')
    .bind(key)
    .first<{ windowStart: number; count: number }>();

  if (!row || now - row.windowStart > windowMs) {
    await db
      .prepare(
        'INSERT INTO contact_rate_limits(key, window_start, count) VALUES(?, ?, 1) ON CONFLICT(key) DO UPDATE SET window_start=excluded.window_start, count=1'
      )
      .bind(key, now)
      .run();
    return true;
  }

  if (row.count >= maxCount) return false;

  await db
    .prepare('UPDATE contact_rate_limits SET count = count + 1 WHERE key = ?')
    .bind(key)
    .run();
  return true;
}

contactApp.use('*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  const allowed = (c.env.PUBLIC_ORIGINS ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  return cors({
    origin: (origin) => (allowed.includes(origin) ? origin : undefined),
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    allowHeaders: ['Content-Type'],
    credentials: false,
  })(c, next);
});

contactApp.use('*', bodyLimit({ maxSize: 8192 }));

contactApp.get('/challenge', async (c) => {
  const secret = c.env.AUTH_SECRET || 'local-contact-fallback-secret';
  const rand = new Uint8Array(2);
  crypto.getRandomValues(rand);
  const a = (rand[0]! % 8) + 2; // 2..9
  const b = (rand[1]! % 8) + 1; // 1..8
  const answer = String(a + b);
  const issuedAt = Date.now();
  const nonce = crypto.randomUUID().slice(0, 12);
  const payload = `${answer}.${issuedAt}.${nonce}`;
  const sig = await signPayload(secret, payload);
  const token = `${issuedAt}.${nonce}.${sig}`;
  return c.json({
    question: `¿Cuánto es ${a} + ${b}?`,
    token,
    issuedAt,
  });
});

contactApp.post('/:slug', async (c) => {
  const allowed = (c.env.PUBLIC_ORIGINS ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  const origin = c.req.header('origin');
  if (origin && !allowed.includes(origin)) {
    return c.json({ error: 'Origen no autorizado' }, 403);
  }
  if (c.req.header('content-type')?.split(';')[0] !== 'application/json') {
    return c.json({ error: 'Formato inválido' }, 415);
  }

  const slugParsed = slugSchema.safeParse(c.req.param('slug'));
  if (!slugParsed.success) return c.json({ error: 'Portafolio inválido' }, 400);

  const parsed = contactSubmissionSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Revisa los campos del formulario (nombre, correo y mensaje).' }, 400);
  }

  const data = parsed.data;
  const now = Date.now();

  // 1. Honeypot trap: bots that fill hidden "website" field get silent fake success.
  if (data.website.trim().length > 0) {
    return c.json({ ok: true }, 200);
  }

  // 2. Minimum human interaction time check.
  const elapsed = now - data.startedAt;
  if (elapsed < MIN_HUMAN_MS || elapsed > 2 * 60 * 60 * 1000) {
    return c.json({ error: 'Espera unos segundos antes de enviar el formulario.' }, 400);
  }

  // 3. Verify HMAC-signed human verification challenge.
  const parts = data.challengeToken.split('.');
  if (parts.length !== 3) {
    return c.json({ error: 'Verificación inválida. Actualiza el reto e inténtalo de nuevo.' }, 400);
  }
  const [issuedRaw, nonce, providedSig] = parts as [string, string, string];
  const issuedAt = Number(issuedRaw);
  if (!Number.isSafeInteger(issuedAt) || now - issuedAt > CHALLENGE_TTL_MS || now < issuedAt - 5000) {
    return c.json({ error: 'La verificación expiró. Inténtalo de nuevo.' }, 400);
  }
  const secret = c.env.AUTH_SECRET || 'local-contact-fallback-secret';
  const expectedSig = await signPayload(secret, `${data.challengeAnswer}.${issuedRaw}.${nonce}`);
  if (!timingSafeEqual(providedSig, expectedSig)) {
    return c.json({ error: 'La respuesta de verificación no es correcta.' }, 400);
  }

  // 4. Reject obvious link-spam messages.
  const linkMatches = data.message.match(/https?:\/\/|www\./gi);
  if (linkMatches && linkMatches.length > 3) {
    return c.json({ error: 'El mensaje contiene demasiados enlaces.' }, 400);
  }

  // 5. Resolve published tenant.
  const tenant = await c.env.DB.prepare(
    "SELECT id FROM tenants WHERE slug = ? AND status = 'published'"
  )
    .bind(slugParsed.data)
    .first<{ id: string }>();
  if (!tenant) {
    return c.json({ error: 'Portafolio no disponible.' }, 404);
  }

  // 6. Rate limiting (hashed IP + per-tenant hourly cap).
  const rawIp =
    c.req.header('cf-connecting-ip') ??
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
    'local';
  const ipHash = await sha256Hex(`${secret}:ip:${rawIp}`);
  const ipOk = await checkRateLimit(
    c.env.DB,
    `ip:${ipHash}`,
    IP_WINDOW_MS,
    IP_MAX_REQUESTS,
    now
  );
  if (!ipOk) {
    return c.json(
      { error: 'Has enviado varios mensajes recientemente. Intenta de nuevo en unos minutos.' },
      429
    );
  }

  const tenantOk = await checkRateLimit(
    c.env.DB,
    `tenant:${tenant.id}`,
    TENANT_WINDOW_MS,
    TENANT_MAX_REQUESTS,
    now
  );
  if (!tenantOk) {
    return c.json(
      { error: 'El buzón alcanzó el límite temporal. Intenta más tarde o escribe por correo directo.' },
      429
    );
  }

  // Save verified lead to tenant's private inbox.
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO contact_messages(id, tenant_id, name, email, brand, service, budget, message, source, status)
     VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, 'unread')`
  )
    .bind(
      id,
      tenant.id,
      data.name,
      data.email,
      data.brand,
      data.service,
      data.budget,
      data.message,
      data.source
    )
    .run();

  return c.json({ ok: true, id }, 201);
});

export default contactApp;
