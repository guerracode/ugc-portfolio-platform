import { readFile } from 'node:fs/promises';
import { URL as NodeURL } from 'node:url';
import { randomBytes,createHash } from 'node:crypto';
import { Miniflare } from 'miniflare';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import app, { type Bindings } from '../src/index';
import { createAuth } from '../src/auth';
import { PART_BYTES } from '../src/cms';
import { cleanupExpired,claimDeletion } from '../src/storage-maintenance';
import { runMaintenance,ORPHAN_GRACE_MS } from '../src/maintenance';

let mf:Miniflare,env:Bindings,db:D1Database,bucket:R2Bucket;
const cookies:Record<string,string>={};
const origin='http://localhost:3001',base='http://localhost:8787';
const png=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64'));
const input={filename:'photo.png',mime:'image/png',size:png.length,alt:'Fictional image',purpose:'asset'};
async function request(path:string,body?:object|Uint8Array,role='owner',bindings=env){
  return app.request(base+'/api/private/cms'+path,{method:body?'POST':'GET',headers:{Origin:origin,Cookie:cookies[role]!,...(body?{'Content-Type':body instanceof Uint8Array?'application/octet-stream':'application/json'}:{})},...(body?{body:body instanceof Uint8Array?new Blob([body as Uint8Array<ArrayBuffer>]):JSON.stringify(body)}:{})},bindings);
}
async function reserve(body:object=input){const response=await request('/uploads',body);expect(response.status).toBe(201);return (await response.json() as {id:string}).id;}
async function upload(){const id=await reserve();expect((await request(`/uploads/${id}/parts/1`,png)).status).toBe(200);expect((await request(`/uploads/${id}/complete`,{})).status).toBe(200);return id;}
const project=(mediaId:string|null=null)=>({slug:'a-project',title:'Fictional project',description:'A draft',status:'draft',sortOrder:0,categoryId:null,mediaId,thumbnailId:null});
async function sql(source:string){const clean=source.replace(/--[^\n]*/g,''),triggers=[...clean.matchAll(/CREATE TRIGGER[\s\S]*?\nEND;/g)].map(m=>m[0]);for(const s of [...clean.replace(/CREATE TRIGGER[\s\S]*?\nEND;/g,'').split(';').filter(s=>s.trim()),...triggers])await db.prepare(s).run();}
function proxy<T extends object>(target:T,overrides:Partial<T>):T{return new Proxy(target,{get(t,key){if(key in overrides)return Reflect.get(overrides,key);const v=Reflect.get(t,key);return typeof v==='function'?v.bind(t):v;}});}
beforeAll(async()=>{
  mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-07-01',d1Databases:['DB'],r2Buckets:['MEDIA']});
  db=await mf.getD1Database('DB') as unknown as D1Database;bucket=await mf.getR2Bucket('MEDIA') as unknown as R2Bucket;
  env={DB:db,MEDIA:bucket,PUBLIC_ORIGINS:'http://localhost:3000',AUTH_ENV:'local',AUTH_BASE_URL:base,ADMIN_ORIGIN:origin,AUTH_SECRET:randomBytes(48).toString('hex')};
  for(const file of ['0001_initial.sql','0002_auth.sql','0003_cms.sql','0004_maintenance.sql','0005_site_config.sql','0006_item_metrics.sql','0007_contact_messages.sql','0008_contact_source.sql','0009_contact_phone.sql'])await sql(await readFile(new NodeURL(`../../../packages/database/migrations/${file}`,import.meta.url),'utf8'));
  for(const role of ['owner','editor','viewer','other']){
    const auth=createAuth(env),password=randomBytes(24).toString('hex'),email=`cms-${role}@example.invalid`;
    const identity=await auth.api.signUpEmail({body:{email,name:role,password}});
    await db.prepare('INSERT INTO users(id,auth_subject,email) VALUES(?,?,?)').bind(role,identity.user.id,email).run();
    await db.prepare('INSERT INTO auth_identity_links(auth_user_id,user_id) VALUES(?,?)').bind(identity.user.id,role).run();
    const session=await auth.api.signInEmail({body:{email,password},asResponse:true});
    cookies[role]=session.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
    if(role==='owner'||role==='other')await db.prepare("INSERT INTO tenants(id,slug,display_name,status) VALUES(?,?,?,'published')").bind(role,`cms-${role}`,role).run();
    await db.prepare('INSERT INTO tenant_members(tenant_id,user_id,role) VALUES(?,?,?)').bind(role==='other'?'other':'owner',role,role==='other'?'owner':role).run();
    expect((await app.request(base+'/api/private/select-tenant',{method:'POST',headers:{Origin:origin,Cookie:cookies[role]!,'Content-Type':'application/json'},body:JSON.stringify({slug:role==='other'?'cms-other':'cms-owner'})},env)).status).toBe(200);
  }
},60000);
beforeEach(async()=>{
  const objects=await bucket.list();if(objects.objects.length)await bucket.delete(objects.objects.map(o=>o.key));
  const multipart=await db.prepare('SELECT object_key,multipart_id FROM media WHERE multipart_id IS NOT NULL').all<{object_key:string;multipart_id:string}>();
  for(const row of multipart.results){try{await bucket.resumeMultipartUpload(row.object_key,row.multipart_id).abort();}catch{}}
  await db.batch([db.prepare('DELETE FROM portfolio_items'),db.prepare('DELETE FROM media'),db.prepare('DELETE FROM categories'),db.prepare('UPDATE tenants SET storage_limit_bytes=8000000000'),db.prepare('DELETE FROM r2_orphan_candidates'),db.prepare('DELETE FROM maintenance_leases'),db.prepare('DELETE FROM maintenance_state')]);
});
afterAll(async()=>{await mf?.dispose();});

describe('CMS with real D1 and R2', {timeout:20000},()=>{
  it.each([['synthetic-h264.mp4','video/mp4'],['synthetic.jpg','image/jpeg'],['synthetic.png','image/png'],['synthetic.webp','image/webp']])('delivers valid %s bytes and HTTP range semantics',async(name,mime)=>{
    const bytes=new Uint8Array(await readFile(new NodeURL(`./fixtures/${name}`,import.meta.url)));
    const id=await reserve({...input,filename:name,mime,size:bytes.length});await request(`/uploads/${id}/parts/1`,bytes);expect((await request(`/uploads/${id}/complete`,{})).status).toBe(200);
    const response=await request(`/media/${id}/content`);expect(response.status).toBe(200);expect(response.headers.get('content-type')).toBe(mime);expect(Number(response.headers.get('content-length'))).toBe(bytes.length);expect(response.headers.get('accept-ranges')).toBe('bytes');
    expect(createHash('sha256').update(new Uint8Array(await response.arrayBuffer())).digest('hex')).toBe(createHash('sha256').update(bytes).digest('hex'));
    for(const range of ['bytes=0-0','bytes=16-','bytes=-8','bytes=0-999999']){
      const r=await app.request(base+`/api/private/cms/media/${id}/content`,{headers:{Origin:origin,Cookie:cookies.owner!,Range:range}},env);
      expect(r.status).toBe(206);expect(r.headers.get('content-range')).toMatch(/^bytes \d+-\d+\/\d+$/);expect(r.headers.get('cache-control')).toBe('no-store');
    }
    const head=await app.request(base+`/api/private/cms/media/${id}/content`,{method:'HEAD',headers:{Origin:origin,Cookie:cookies.owner!}},env);expect(head.status).toBe(200);expect(await head.text()).toBe('');
    expect((await app.request(base+`/api/public/media/${id}`,{},env)).status).toBe(404);
    const created=await request('/projects',{...project(id),status:'published'});expect(created.status).toBe(201);
    expect((await app.request(base+`/api/public/media/${id}`,{},env)).headers.get('content-type')).toBe(mime);
  });
  it('uploads and streams a valid 99.5 MB MP4 at the configured boundary without buffering it as one request',async()=>{
    const seed=new Uint8Array(await readFile(new NodeURL('./fixtures/synthetic-h264.mp4',import.meta.url))),size=99500000;
    const id=await reserve({...input,filename:'near-limit.mp4',mime:'video/mp4',size});
    const expected=createHash('sha256');
    for(let offset=0,part=1;offset<size;offset+=PART_BYTES,part++){
      const bytes=new Uint8Array(Math.min(PART_BYTES,size-offset));
      if(part===1){bytes.set(seed);const free=Buffer.alloc(8);free.writeUInt32BE(size-seed.length);free.write('free',4);bytes.set(free,seed.length);}
      expected.update(bytes);expect((await request(`/uploads/${id}/parts/${part}`,bytes)).status).toBe(200);
    }
    expect((await request(`/uploads/${id}/complete`,{})).status).toBe(200);
    const response=await request(`/media/${id}/content`);expect(response.status).toBe(200);expect(Number(response.headers.get('content-length'))).toBe(size);
    const actual=createHash('sha256'),reader=response.body!.getReader();let received=0;
    while(true){const chunk=await reader.read();if(chunk.done)break;actual.update(chunk.value);received+=chunk.value.byteLength;}
    expect(received).toBe(size);expect(actual.digest('hex')).toBe(expected.digest('hex'));
    expect((await request('/uploads',{...input,filename:'too-large.mp4',mime:'video/mp4',size:300000001})).status).toBe(400);
  },120000);
  it('keeps shared media public until the last published reference is removed',async()=>{
    const id=await upload();const first=await request('/projects',{...project(id),slug:'first',status:'published'}),second=await request('/projects',{...project(id),slug:'second',status:'published'});
    const a=await first.json() as {id:string},b=await second.json() as {id:string};await request(`/projects/${a.id}/delete`,{});
    expect((await app.request(base+`/api/public/media/${id}`,{},env)).status).toBe(200);
    await request(`/projects/${b.id}`,{...project(id),slug:'second',status:'draft'});expect((await app.request(base+`/api/public/media/${id}`,{},env)).status).toBe(404);expect((await request(`/media/${id}/content`)).status).toBe(200);
  });
  it('never claims a now-ready file from a stale cleanup candidate',async()=>{
    const id=await reserve();await db.prepare('UPDATE media SET expires_at=0 WHERE id=?').bind(id).run();
    const candidates=await db.prepare("SELECT id FROM media WHERE upload_state='pending' AND expires_at=0").all();expect(candidates.results).toHaveLength(1);
    await db.prepare("UPDATE media SET upload_state='ready' WHERE id=?").bind(id).run();
    expect(await claimDeletion(env,id,'owner',true)).toBeNull();
    expect((await db.prepare('SELECT upload_state FROM media WHERE id=?').bind(id).first<{upload_state:string}>())?.upload_state).toBe('ready');
  });
  it('does not revive a deletion tombstone after late multipart initialization',async()=>{
    let id='';
    const delayed=proxy(bucket,{createMultipartUpload:async(key:string,options?:R2MultipartOptions)=>{
      const handle=await bucket.createMultipartUpload(key,options);
      const row=(await db.prepare('SELECT id FROM media WHERE object_key=?').bind(key).first<{id:string}>())!;id=row.id;
      await db.prepare('UPDATE media SET expires_at=0,lease_until=0 WHERE id=?').bind(id).run();
      expect(await claimDeletion(env,id,'owner',true)).toBeTruthy();return handle;
    }});
    expect((await request('/uploads',input,'owner',{...env,MEDIA:delayed})).status).toBe(503);
    expect((await db.prepare('SELECT upload_state FROM media WHERE id=?').bind(id).first<{upload_state:string}>())?.upload_state).toBe('deleting');
  });
  it('serializes concurrent cleanup workers and preserves active uploads',async()=>{
    const id=await reserve();await db.prepare('UPDATE media SET expires_at=0 WHERE id=?').bind(id).run();
    const active=await reserve();await db.prepare("UPDATE media SET upload_state='writing',expires_at=0,lease_until=? WHERE id=?").bind(Date.now()+60000,active).run();
    const results=await Promise.all([cleanupExpired(env,'owner'),cleanupExpired(env,'owner')]);
    expect(results.reduce((sum,r)=>sum+r.removed,0)).toBe(1);
    expect(await db.prepare('SELECT id FROM media WHERE id=?').bind(active).first()).toBeTruthy();
  });
  it('reports upload acknowledgement without exposing keys or allowing another session',async()=>{
    const id=await reserve();expect((await request(`/uploads/${id}`,undefined,'editor')).status).toBe(404);
    await request(`/uploads/${id}/parts/1`,png);
    const state=await (await request(`/uploads/${id}`)).json();expect(state).toMatchObject({state:'pending',nextPart:2,size:png.length});
    expect(JSON.stringify(state)).not.toContain('object_key');expect(JSON.stringify(state)).not.toContain('multipart_id');
    await request(`/uploads/${id}/complete`,{});expect(await (await request(`/uploads/${id}`)).json()).toMatchObject({state:'ready'});
  });
  it('cannot exceed the actual 8 GB boundary with two simultaneous 100 MB reservations',async()=>{
    const statements=[];for(let i=0;i<79;i++)statements.push(db.prepare("INSERT INTO media(id,tenant_id,object_key,kind,byte_size,upload_state) VALUES(?,'owner',?,'video',100000000,'ready')").bind('quota-'+i,'quota-key-'+i));await db.batch(statements);
    const responses=await Promise.all([request('/uploads',{...input,size:100000000,mime:'video/mp4',filename:'a.mp4'}),request('/uploads',{...input,size:100000000,mime:'video/mp4',filename:'b.mp4'})]);
    expect(responses.map(r=>r.status).sort()).toEqual([201,409]);
    expect((await db.prepare("SELECT SUM(byte_size) AS bytes FROM media WHERE tenant_id='owner'").first<{bytes:number}>())?.bytes).toBe(8000000000);
  });
  it('quarantines aged orphan objects twice and never removes registered library files',async()=>{
    const valid=await upload();const registered=(await db.prepare('SELECT object_key FROM media WHERE id=?').bind(valid).first<{object_key:string}>())!;
    const orphan=`originals/${crypto.randomUUID()}/${crypto.randomUUID()}`;await bucket.put(orphan,png);await bucket.put('outside-managed-prefix',png);
    const now=Date.now()+ORPHAN_GRACE_MS+1000;
    const first=await runMaintenance(env,{apply:true,deleteOrphans:true,now});expect(first.orphanCandidates).toBe(1);expect(first.orphansDeleted).toBe(0);
    const next=await runMaintenance(env,{apply:true,deleteOrphans:true,now:now+ORPHAN_GRACE_MS+1});expect(next.orphansDeleted).toBe(1);
    expect(await bucket.head(orphan)).toBeNull();expect(await bucket.head(registered.object_key)).toBeTruthy();expect(await bucket.head('outside-managed-prefix')).toBeTruthy();
  });
  it('maintenance dry-run leaves objects and bookkeeping unchanged',async()=>{
    const key=`originals/${crypto.randomUUID()}/${crypto.randomUUID()}`;await bucket.put(key,png);
    const report=await runMaintenance(env,{now:Date.now()+ORPHAN_GRACE_MS+1000});expect(report.orphanCandidates).toBe(1);expect(report.orphansDeleted).toBe(0);
    expect((await db.prepare('SELECT * FROM r2_orphan_candidates').all()).results).toEqual([]);expect(await bucket.head(key)).toBeTruthy();
  });
  it('does not run a second maintenance pass while a lease is active',async()=>{
    await db.prepare("INSERT INTO maintenance_leases(name,owner,expires_at) VALUES('media','another-worker',?)").bind(Date.now()+60000).run();
    expect((await runMaintenance(env,{apply:true})).busy).toBe(true);
    expect((await db.prepare("SELECT owner FROM maintenance_leases WHERE name='media'").first<{owner:string}>())?.owner).toBe('another-worker');
  });
  it('recovers orphan bookkeeping after the R2 object has already disappeared',async()=>{
    const key=`originals/${crypto.randomUUID()}/${crypto.randomUUID()}`;
    await db.prepare('INSERT INTO r2_orphan_candidates(object_key,etag,observed_at) VALUES(?,?,0)').bind(key,'old-etag').run();
    await runMaintenance(env,{apply:true});expect((await db.prepare('SELECT * FROM r2_orphan_candidates').all()).results).toEqual([]);
  });
  it('runs future scheduled maintenance through waitUntil without a configured cron',async()=>{
    const ready=await upload(),expired=await reserve();await db.prepare('UPDATE media SET expires_at=0 WHERE id=?').bind(expired).run();
    const pending:Promise<unknown>[]=[];
    app.scheduled({scheduledTime:Date.now(),cron:'qa-local',noRetry(){}},env,{waitUntil(promise:Promise<unknown>){pending.push(promise);}} as ExecutionContext);
    expect(pending).toHaveLength(1);await Promise.all(pending);
    expect(await db.prepare('SELECT id FROM media WHERE id=?').bind(expired).first()).toBeNull();expect(await db.prepare('SELECT id FROM media WHERE id=?').bind(ready).first()).toBeTruthy();
  });
  it('rechecks D1 registration immediately before deleting an orphan candidate',async()=>{
    const key=`originals/${crypto.randomUUID()}/${crypto.randomUUID()}`;await bucket.put(key,png);
    const now=Date.now()+ORPHAN_GRACE_MS+1000;await runMaintenance(env,{apply:true,deleteOrphans:true,now});
    let registered=false;
    const protectedBucket=proxy(bucket,{head:async(k:string)=>{
      if(k===key&&!registered){registered=true;await db.prepare("INSERT INTO media(id,tenant_id,object_key,kind,byte_size,upload_state) VALUES('late-registration','owner',?,'image',?,'ready')").bind(key,png.length).run();}
      return bucket.head(k);
    }});
    const result=await runMaintenance({...env,MEDIA:protectedBucket},{apply:true,deleteOrphans:true,now:now+ORPHAN_GRACE_MS+1});
    expect(result.orphansDeleted).toBe(0);expect(await bucket.head(key)).toBeTruthy();
  });
  it('requires a session, membership and writer role; viewer can only read',async()=>{
    expect((await app.request(base+'/api/private/cms/overview',{},env)).status).toBe(401);
    expect((await request('/overview',undefined,'viewer')).status).toBe(200);
    for(const path of ['/projects','/categories','/uploads','/cleanup','/profile'])expect((await request(path,{},'viewer')).status).toBe(403);
    expect((await request('/projects',project(), 'editor')).status).toBe(201);
    expect((await request('/profile',{displayName:'x',headline:'',bio:'',status:'published'},'editor')).status).toBe(403);
  });
  it('supports category/project create, read, update, order, hide, delete and unlinks category',async()=>{
    const categoryResponse=await request('/categories',{slug:'beauty',name:'Beauty',status:'published',sortOrder:2});expect(categoryResponse.status).toBe(201);
    const category=(await categoryResponse.json() as {id:string}).id;
    const created=await request('/projects',{...project(),categoryId:category});expect(created.status).toBe(201);const id=(await created.json() as {id:string}).id;
    expect((await request(`/projects/${id}`,{...project(),categoryId:category,title:'Edited',sortOrder:4,status:'published'})).status).toBe(200);
    const publicData=await (await app.request(base+'/api/public/portfolios/cms-owner',{},env)).json() as {items:{title:string}[]};expect(publicData.items[0]?.title).toBe('Edited');
    expect((await request(`/projects/${id}`,{...project(),status:'draft'})).status).toBe(200);
    const hidden=await (await app.request(base+'/api/public/portfolios/cms-owner',{},env)).json() as {items:unknown[]};expect(hidden.items).toEqual([]);
    expect((await request(`/categories/${category}`,{slug:'care',name:'Care',status:'draft',sortOrder:0})).status).toBe(200);
    expect((await request(`/categories/${category}/delete`,{})).status).toBe(200);
    expect((await request(`/projects/${id}/delete`,{})).status).toBe(200);
    expect((await request(`/projects/${id}/delete`,{})).status).toBe(404);
  });
  it('denies cross-tenant project/category/media IDs and arbitrary R2 keys',async()=>{
    const id=(await (await request('/projects',project())).json() as {id:string}).id;
    expect((await request(`/projects/${id}`,project(),'other')).status).toBe(404);
    expect((await request(`/projects/${id}/delete`,{},'other')).status).toBe(404);
    const category=(await (await request('/categories',{slug:'cat',name:'Cat',status:'draft',sortOrder:0})).json() as {id:string}).id;
    expect((await request('/projects',{...project(),categoryId:category},'other')).status).toBe(400);
    expect((await request(`/categories/${category}/delete`,{},'other')).status).toBe(404);
    const media=await upload();
    expect((await request(`/media/${media}/content`,undefined,'other')).status).toBe(404);
    expect((await request(`/media/${media}/delete`,{},'other')).status).toBe(409);
    expect((await request('/projects',{...project(),mediaId:media},'other')).status).toBe(400);
    expect((await request('/uploads',{...input,object_key:'another-tenant/file'})).status).toBe(400);
  });
  it('atomically reserves quota under simultaneous uploads',async()=>{
    await db.prepare('UPDATE tenants SET storage_limit_bytes=? WHERE id=?').bind(png.length+1,'owner').run();
    const responses=await Promise.all([request('/uploads',input),request('/uploads',input)]);
    expect(responses.map(r=>r.status).sort()).toEqual([201,409]);
    const bytes=await db.prepare("SELECT SUM(byte_size) AS bytes FROM media WHERE tenant_id='owner'").first<{bytes:number}>();expect(bytes?.bytes).toBe(png.length);
  });
  it.each([
    {...input,filename:'x.svg',mime:'image/svg+xml'}, {...input,filename:'x.exe'}, {...input,size:0}, {...input,size:300000001},
    {...input,filename:'../image.png'}, {...input,mime:'video/mp4',filename:'x.mp4',purpose:'thumbnail'},
  ])('rejects invalid file metadata %#',async metadata=>{expect((await request('/uploads',metadata)).status).toBe(400);});
  it('checks magic bytes, actual size, maximum chunk size and configured limits',async()=>{
    const id=await reserve();expect((await request(`/uploads/${id}/parts/1`,new Uint8Array(png.length).fill(65))).status).toBe(422);
    const short=await reserve();expect((await request(`/uploads/${short}/parts/1`,png.slice(0,10))).status).toBe(422);
    const huge=await request(`/uploads/${id}/parts/1`,new Uint8Array(PART_BYTES+1));expect(huge.status).toBe(413);
    expect((await request('/uploads',input,'owner',{...env,MAX_IMAGE_BYTES:'1'})).status).toBe(400);
    expect((await request('/uploads',{...input,filename:'x.mp4',mime:'video/mp4',size:200},'owner',{...env,MAX_VIDEO_BYTES:'100'})).status).toBe(400);
  });
  it('prevents premature completion, replay, overwrite and session sharing of upload permits',async()=>{
    const id=await reserve();
    expect((await request(`/uploads/${id}/complete`,{})).status).toBe(409);
    expect((await request(`/uploads/${id}/parts/1`,png,'editor')).status).toBe(409);
    expect((await request(`/uploads/${id}/parts/1`,png)).status).toBe(200);
    expect((await request(`/uploads/${id}/parts/1`,png)).status).toBe(409);
    expect((await request(`/uploads/${id}/complete`,{})).status).toBe(200);
    expect((await request(`/uploads/${id}/complete`,{})).status).toBe(409);
    expect((await request(`/uploads/${id}/parts/1`,png)).status).toBe(409);
  });
  it('completes a multi-part binary upload with a full 8 MiB part and a smaller final part',async()=>{
    const first=new Uint8Array(PART_BYTES);first.set(png);
    const id=await reserve({...input,size:PART_BYTES+png.length});
    expect((await request(`/uploads/${id}/parts/2`,png)).status).toBe(409);
    expect((await request(`/uploads/${id}/parts/1`,first)).status).toBe(200);
    expect((await request(`/uploads/${id}/complete`,{})).status).toBe(409);
    expect((await request(`/uploads/${id}/parts/2`,png)).status).toBe(200);
    expect((await request(`/uploads/${id}/complete`,{})).status).toBe(200);
    const response=await request(`/media/${id}/content`);expect(response.status).toBe(200);expect((await response.arrayBuffer()).byteLength).toBe(PART_BYTES+png.length);
  });
  it('expires upload authorizations and cleans the reservation',async()=>{
    const id=await reserve();await db.prepare('UPDATE media SET expires_at=? WHERE id=?').bind(Date.now()-100,id).run();
    expect((await request(`/uploads/${id}/parts/1`,png)).status).toBe(409);
    const cleaned=await request('/cleanup',{});expect(await cleaned.json()).toEqual({removed:1,failed:0});
    expect(await db.prepare('SELECT id FROM media WHERE id=?').bind(id).first()).toBeNull();
  });
  it('allows only one concurrent writer of a part',async()=>{
    const id=await reserve();
    const responses=await Promise.all([request(`/uploads/${id}/parts/1`,png),request(`/uploads/${id}/parts/1`,png)]);
    expect(responses.map(r=>r.status).sort()).toEqual([200,409]);
    expect((await db.prepare('SELECT * FROM media_parts WHERE media_id=?').bind(id).all()).results).toHaveLength(1);
  });
  it('retains the reservation after R2 part failure and safely aborts on cleanup',async()=>{
    const id=await reserve();
    const broken={...env,MEDIA:proxy(bucket,{resumeMultipartUpload:(key:string,uploadId:string)=>proxy(bucket.resumeMultipartUpload(key,uploadId),{uploadPart:async()=>{throw new Error('Simulated part failure');}})})};
    expect((await request(`/uploads/${id}/parts/1`,png,'owner',broken)).status).toBe(422);
    expect((await db.prepare('SELECT byte_size FROM media WHERE id=?').bind(id).first<{byte_size:number}>())?.byte_size).toBe(png.length);
    expect(await (await request('/cleanup',{})).json()).toEqual({removed:1,failed:0});
  });
  it('only delivers media through a currently published tenant/project; supports byte ranges',async()=>{
    const id=await upload(),created=await request('/projects',{...project(id),thumbnailId:id}),projectId=(await created.json() as {id:string}).id;
    expect((await app.request(base+`/api/public/media/${id}`,{},env)).status).toBe(404);
    expect((await request(`/projects/${projectId}`,{...project(id),thumbnailId:id,status:'published'})).status).toBe(200);
    const pub=await app.request(base+`/api/public/media/${id}`,{headers:{Range:'bytes=0-7'}},env);expect(pub.status).toBe(206);expect((await pub.arrayBuffer()).byteLength).toBe(8);expect(pub.headers.get('cache-control')).toBe('no-store');
    const suffix=await app.request(base+`/api/public/media/${id}`,{headers:{Range:'bytes=-4'}},env);expect(suffix.status).toBe(206);expect((await suffix.arrayBuffer()).byteLength).toBe(4);
    expect((await app.request(base+`/api/public/media/${id}`,{headers:{Range:'bytes=999999-'}},env)).status).toBe(416);
    const portfolio=await (await app.request(base+'/api/public/portfolios/cms-owner',{},env)).json() as {items:{media:{url:string};thumbnail:{url:string}}[]};expect(portfolio.items[0]?.media.url).toBe(base+`/api/public/media/${id}`);expect(portfolio.items[0]?.thumbnail.url).toBe(base+`/api/public/media/${id}`);
    expect((await request('/profile',{displayName:'Owner',headline:'',bio:'',status:'draft'})).status).toBe(200);
    expect((await app.request(base+`/api/public/media/${id}`,{},env)).status).toBe(404);
    await request('/profile',{displayName:'Owner',headline:'',bio:'',status:'published'});
    expect((await request(`/projects/${projectId}`,{...project(id),status:'draft'})).status).toBe(200);
    expect((await app.request(base+`/api/public/media/${id}`,{},env)).status).toBe(404);
    expect((await request(`/media/${id}/content`)).status).toBe(200);
    const overview=JSON.stringify(await (await request('/overview')).json());expect(overview).not.toContain('object_key');expect(overview).not.toContain('multipart_id');
  });
  it('deletes originals, project references and thumbnails before releasing quota',async()=>{
    const id=await upload();await request('/projects',{...project(id),thumbnailId:id,status:'published'});
    const deleted=await request(`/media/${id}/delete`,{});expect(deleted.status).toBe(200);
    expect((await bucket.list()).objects).toHaveLength(0);
    expect(await db.prepare('SELECT id FROM media WHERE id=?').bind(id).first()).toBeNull();
    expect((await db.prepare('SELECT media_id FROM portfolio_items').first<{media_id:null}>())?.media_id).toBeNull();
    expect((await db.prepare('SELECT * FROM project_thumbnails').all()).results).toEqual([]);
  });
  it('retains a deletion tombstone and quota on R2 failure, then retries safely',async()=>{
    const id=await upload();const broken={...env,MEDIA:proxy(bucket,{delete:async()=>{throw new Error('Simulated outage');}})};
    expect((await request(`/media/${id}/delete`,{},'owner',broken)).status).toBe(500);
    const row=await db.prepare('SELECT upload_state,byte_size FROM media WHERE id=?').bind(id).first<{upload_state:string;byte_size:number}>();expect(row).toEqual({upload_state:'deleting',byte_size:png.length});
    expect((await request(`/media/${id}/content`)).status).toBe(404);
    expect(await (await request('/cleanup',{})).json()).toEqual({removed:1,failed:0});
  });
  it('retains a nonpublic reservation after D1 finalization failure and reconciles the R2 object',async()=>{
    const id=await reserve();await request(`/uploads/${id}/parts/1`,png);
    const broken={...env,DB:proxy(db,{prepare:(query:string)=>{if(query.startsWith("UPDATE media SET upload_state='ready'"))throw new Error('Simulated D1 failure');return db.prepare(query);}})};
    expect((await request(`/uploads/${id}/complete`,{},'owner',broken)).status).toBe(503);
    expect((await request(`/media/${id}/content`)).status).toBe(404);
    expect((await bucket.list()).objects).toHaveLength(1);
    await db.prepare('UPDATE media SET lease_until=0,expires_at=0 WHERE id=?').bind(id).run();
    expect(await (await request('/cleanup',{})).json()).toEqual({removed:1,failed:0});expect((await bucket.list()).objects).toHaveLength(0);
  });
  it('handles R2 initialization failure without releasing quota early',async()=>{
    const broken={...env,MEDIA:proxy(bucket,{createMultipartUpload:async()=>{throw new Error('Simulated outage');}})};
    expect((await request('/uploads',input,'owner',broken)).status).toBe(503);
    expect((await db.prepare("SELECT upload_state FROM media").first<{upload_state:string}>())?.upload_state).toBe('failed');
    await db.prepare('UPDATE media SET lease_until=0').run();expect(await (await request('/cleanup',{})).json()).toEqual({removed:1,failed:0});
  });
  it('enforces CSRF for binary upload parts as well as CRUD',async()=>{
    for(const path of ['/projects','/categories','/uploads/a/parts/1','/cleanup'])expect((await app.request(base+'/api/private/cms'+path,{method:'POST',headers:{Cookie:cookies.owner!,Origin:'https://evil.example.invalid','Content-Type':'application/json'},body:'{}'},env)).status).toBe(403);
  });
});
