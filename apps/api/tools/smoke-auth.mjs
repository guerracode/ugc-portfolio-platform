import assert from 'node:assert/strict';
let input = '';
for await (const chunk of process.stdin) input += chunk;
const line = input.split(/\r?\n/).find(l => l.startsWith('LOCAL_ACCOUNT_JSON='));
assert.ok(line, 'Pipe local account provisioning --json output through stdin');
const accounts = JSON.parse(line.slice('LOCAL_ACCOUNT_JSON='.length));
const base = 'http://localhost:8787';
const origin = 'http://localhost:3001';
async function request(path, cookie, body, expected) {
  const response = await fetch(base + path, { signal:AbortSignal.timeout(30000), method: body ? 'POST' : 'GET', headers: {
    Origin: origin, ...(cookie ? { Cookie: cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}),
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
  assert.equal(response.status, expected, path + ': ' + await response.clone().text());
  return response;
}
await request('/health',null,null,200);
await request('/api/public/portfolios/caro-demo',null,null,200);
await request('/api/private/me',null,null,401);
for (const account of accounts) {
  const login = await request('/api/auth/sign-in/email',null,{email:account.email,password:account.password},200);
  const cookies = login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
  assert.match(login.headers.get('set-cookie'), /HttpOnly/i);
  assert.deepEqual(await login.json(),{ok:true});
  const profile = await (await request('/api/private/me',cookies,null,200)).json();
  assert.deepEqual(profile.tenants.map(t=>t.slug),[account.tenant]);
  await request('/api/private/select-tenant',cookies,{slug:account.tenant},200);
  const dashboard = await (await request('/api/private/dashboard',cookies,null,200)).json();
  assert.equal(dashboard.tenant.slug,account.tenant);
  assert.equal(dashboard.items.length,1);
  if(process.argv.includes('--cms') && account===accounts[0]){
    const prefix='/api/private/cms',slug='smoke-'+Date.now();
    const png=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64'));
    const category=await (await request(prefix+'/categories',cookies,{slug,name:'Prueba ficticia',status:'draft',sortOrder:0},201)).json();
    const upload=await (await request(prefix+'/uploads',cookies,{filename:'smoke.png',mime:'image/png',size:png.length,alt:'Prueba local',purpose:'thumbnail'},201)).json();
    const part=await fetch(base+`${prefix}/uploads/${upload.id}/parts/1`,{method:'POST',headers:{Origin:origin,Cookie:cookies,'Content-Type':'application/octet-stream'},body:png});
    assert.equal(part.status,200);
    await request(`${prefix}/uploads/${upload.id}/complete`,cookies,{},200);
    const project=await (await request(prefix+'/projects',cookies,{slug,title:'Prueba CMS',description:'Ficticio',status:'draft',sortOrder:0,categoryId:category.id,mediaId:upload.id,thumbnailId:upload.id},201)).json();
    const preview=await request(`${prefix}/media/${upload.id}/content`,cookies,null,200);assert.equal((await preview.arrayBuffer()).byteLength,png.length);
    assert.equal((await fetch(base+`/api/public/media/${upload.id}`)).status,404);
    await request(`${prefix}/projects/${project.id}/delete`,cookies,{},200);
    await request(`${prefix}/media/${upload.id}/delete`,cookies,{},200);
    await request(`${prefix}/categories/${category.id}/delete`,cookies,{},200);
    console.log('PASS: CMS CRUD, R2 binary upload/complete, private preview and deletion in actual local Worker.');
  }
  await request('/api/private/select-tenant',cookies,{slug:'caro-demo'},403);
  const csrf = await fetch(base+'/api/auth/sign-out',{method:'POST',headers:{Origin:'https://evil.example.invalid',Cookie:cookies,'Content-Type':'application/json'},body:'{}'});
  assert.equal(csrf.status,403);
  await request('/api/auth/sign-out',cookies,{},200);
  await request('/api/private/me',cookies,null,401);
}
const html = await fetch(origin);
assert.equal(html.status,200);
const loginHtml = await html.text();
assert.match(loginHtml,/name="email"/);
assert.match(loginHtml,/name="password"/);
assert.match(loginHtml,/type="password"/);
console.log('PASS: real local Worker login, profile, tenant selection, draft read, cross-tenant denial, CSRF, logout and session revocation for all four fictional accounts; admin HTML 200. No credentials printed.');
