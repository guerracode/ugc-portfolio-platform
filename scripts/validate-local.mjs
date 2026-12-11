// Terminal-only validation. No browser, Cloudflare account or remote resources.
// Node 24 supports importing this project's erasable TypeScript contract.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { publicPortfolioSchema } from '../packages/shared/src/index.ts';

const api = 'http://localhost:8787';
const landing = 'http://localhost:3000';
const report = { checks: [], seo: {}, javascript: [] };
async function check(path, status, error, options = {}) {
  const response = await fetch(api + path, options);
  assert.equal(response.status, status, path);
  const body = await response.json();
  if (error) assert.deepEqual(body, { error });
  report.checks.push({ method: options.method ?? 'GET', path, status });
  return { response, body };
}
const health = await check('/health', 200);
assert.deepEqual(health.body, { status: 'ok' });
const path = '/api/public/portfolios/caro-demo';
const { response, body } = await check(path, 200, null, { headers: { Origin: landing } });
publicPortfolioSchema.parse(body);
assert.equal(body.slug, 'caro-demo');
assert.equal(body.displayName, 'Creadora Demo');
assert.ok(body.items.some(item => item.slug === 'rutina-demo'));
assert.equal(response.headers.get('access-control-allow-origin'), landing);
assert.equal(response.headers.get('access-control-allow-credentials'), null);
assert.equal(response.headers.get('cache-control'), 'no-store');
const override = await check(path + '?tenant_id=other', 200);
assert.deepEqual(override.body, body);
for (const slug of ['UPPERCASE', '-invalid', 'x'.repeat(81), "x' OR 1=1--"]) {
  await check('/api/public/portfolios/' + encodeURIComponent(slug), 400, 'Invalid slug');
}
await check('/api/public/portfolios/nonexistent-validation-demo', 404, 'Portfolio not found');
await check(path, 404, 'Not found', { method: 'POST' });
const denied = await check(path, 200, null, { headers: { Origin: 'https://untrusted.example.invalid' } });
assert.equal(denied.response.headers.get('access-control-allow-origin'), null);
const preflight = await fetch(api + path, { method: 'OPTIONS', headers: {
  Origin: landing, 'Access-Control-Request-Method': 'GET',
} });
assert.equal(preflight.status, 204);
assert.equal(preflight.headers.get('access-control-allow-origin'), landing);
assert.equal(preflight.headers.get('access-control-allow-methods'), 'GET,HEAD,OPTIONS');
report.checks.push({ method: 'OPTIONS', path, status: preflight.status });

const page = await fetch(landing);
assert.equal(page.status, 200);
assert.match(page.headers.get('content-type'), /text\/html/);
const html = await page.text();
assert.match(html, /<!DOCTYPE html>/i);
assert.match(html, /<html[^>]+lang="es"/);
assert.match(html, /<head>[\s\S]*<\/head>/);
assert.match(html, /<body[\s\S]*<\/body>/);
const exported = await readFile(new URL('../apps/portfolio-caro/out/index.html', import.meta.url), 'utf8');
assert.equal(html, exported, 'HTTP must serve the current static build');
const scripts = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]))];
assert.ok(scripts.length > 0);
let clientOutput = html;
for (const src of scripts) {
  const asset = await fetch(new URL(src, landing));
  assert.equal(asset.status, 200, src);
  assert.match(asset.headers.get('content-type'), /javascript/);
  const content = await asset.text();
  assert.ok(content.length > 0);
  clientOutput += content;
  report.javascript.push({ src, status: asset.status, bytes: Buffer.byteLength(content) });
}
assert.ok(clientOutput.includes(api), 'Client bundle must target the local API');
for (const marker of ['object_key', 'internal_notes', 'auth_subject', 'REPLACE_WITH_REAL_D1_ID',
  'SECRET_PUBLIC_R2_KEY', 'CLOUDFLARE_API_TOKEN', 'R2_SECRET_ACCESS_KEY']) {
  assert.ok(!JSON.stringify(body).includes(marker), 'Public response contains ' + marker);
  assert.ok(!clientOutput.includes(marker), 'Client output contains ' + marker);
}
const tags = [...html.matchAll(/<(?:meta|link)\b[^>]*>/g)].map(m => m[0]);
report.seo = {
  title: html.match(/<title>(.*?)<\/title>/)?.[1] ?? null,
  description: tags.find(t => /name="description"/.test(t)) ?? null,
  canonical: tags.find(t => /rel="canonical"/.test(t)) ?? null,
  openGraph: tags.filter(t => /property="og:/.test(t)),
  robots: tags.find(t => /name="robots"/.test(t)) ?? null,
  initialLoadingState: html.includes('Cargando historias'),
  projectsInInitialHtml: html.includes('Una rutina con personalidad'),
  visualHydration: 'PENDING: no browser used',
};
console.log(JSON.stringify(report, null, 2));
