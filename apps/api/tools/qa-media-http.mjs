import assert from 'node:assert/strict';
import { randomBytes,randomUUID,createHash } from 'node:crypto';
import { readFile,open,stat,writeFile } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { resolve } from 'node:path';
import { Readable,Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { spawnSync } from 'node:child_process';
import { request as httpRequest } from 'node:http';
import { getPlatformProxy } from 'wrangler';
import { createAuth } from '../src/auth.ts';

const config=JSON.parse(await readFile('wrangler.jsonc','utf8'));
assert.equal(config.vars.AUTH_ENV,'local');assert.ok(config.d1_databases.every(b=>b.remote===false));assert.ok(config.r2_buckets.every(b=>b.remote===false));
const base='http://localhost:8787',origin='http://localhost:3001',prefix='/api/private/cms';
const proxy=await getPlatformProxy({configPath:'wrangler.jsonc'}),env=proxy.env,db=env.DB,bucket=env.MEDIA;
const identities=[],report=[];
async function call(path,body,cookie,expected=200,extra={}){
  const response=await fetch(base+path,{signal:AbortSignal.timeout(120000),method:body?'POST':'GET',headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':body instanceof Uint8Array?'application/octet-stream':'application/json'}:{}),...extra},...(body?{body:body instanceof Uint8Array?body:JSON.stringify(body)}:{})});
  assert.equal(response.status,expected,path);return response;
}
async function account(){
  const id=randomUUID(),email=`qa-${id}@example.invalid`,password=randomBytes(24).toString('hex');
  const identity=await createAuth(env).api.signUpEmail({body:{email,password,name:'QA synthetic'}});
  identities.push({id,authId:identity.user.id});
  await db.batch([
    db.prepare('INSERT INTO users(id,auth_subject,email) VALUES(?,?,?)').bind(id,identity.user.id,email),
    db.prepare('INSERT INTO auth_identity_links(auth_user_id,user_id) VALUES(?,?)').bind(identity.user.id,id),
    db.prepare("INSERT INTO tenants(id,slug,display_name,status) VALUES(?,?,?,'draft')").bind(id,`qa-${id}`,'QA synthetic'),
    db.prepare("INSERT INTO tenant_members(tenant_id,user_id,role) VALUES(?,?,'owner')").bind(id,id),
  ]);
  const response=await call('/api/auth/sign-in/email',{email,password});
  const cookie=response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
  await call('/api/private/select-tenant',{slug:`qa-${id}`},cookie);return {id,cookie};
}
try{
  await call('/health');await call('/api/private/cms/overview',undefined,undefined,401);
  const primary=await account(),other=await account(),cookie=primary.cookie;
  const manifest=JSON.parse(await readFile('.wrangler/qa-media/manifest.json','utf8'));
  const mimes={mp4:'video/mp4',jpg:'image/jpeg',png:'image/png',webp:'image/webp'};
  for(const fixture of manifest){
    const path=resolve('.wrangler/qa-media',fixture.name),size=(await stat(path)).size,mime=mimes[fixture.name.split('.').pop()];
    const permit=await (await call(prefix+'/uploads',{filename:fixture.name,mime,size,alt:'Synthetic QA fixture',purpose:'asset'},cookie,201)).json();
    await call(`${prefix}/uploads/${permit.id}`,undefined,other.cookie,404);
    const handle=await open(path,'r');
    try{
      for(let offset=0,part=1;offset<size;offset+=permit.partBytes,part++){
        const bytes=new Uint8Array(Math.min(permit.partBytes,size-offset));let filled=0;
        while(filled<bytes.length){const result=await handle.read(bytes,filled,bytes.length-filled,offset+filled);assert.ok(result.bytesRead);filled+=result.bytesRead;}
        const response=await call(`${prefix}/uploads/${permit.id}/parts/${part}`,bytes,cookie);
        // Intentionally discard one acknowledgement, then recover from D1.
        await response.body.cancel();
        const state=await (await call(`${prefix}/uploads/${permit.id}`,undefined,cookie)).json();assert.equal(state.nextPart,part+1);
      }
    }finally{await handle.close();}
    await call(`${prefix}/uploads/${permit.id}/complete`,{},cookie);
    await call(`${prefix}/media/${permit.id}/content`,undefined,undefined,401);
    await call(`${prefix}/media/${permit.id}/content`,undefined,other.cookie,404);
    await call(`${prefix}/media/${permit.id}/delete`,{},other.cookie,409);
    await call(`/api/public/media/${permit.id}`,undefined,undefined,404);
    const response=await call(`${prefix}/media/${permit.id}/content`,undefined,cookie);
    assert.equal(response.headers.get('content-type'),mime);assert.equal(Number(response.headers.get('content-length')),size);assert.equal(response.headers.get('cache-control'),'no-store');
    const received=resolve('.wrangler/qa-media','received-'+fixture.name),hash=createHash('sha256');
    await pipeline(Readable.fromWeb(response.body),new Transform({transform(chunk,_encoding,done){hash.update(chunk);done(null,chunk);}}),createWriteStream(received));
    assert.equal(hash.digest('hex'),fixture.sha256);
    const ffmpeg=process.env.FFMPEG_PATH??resolve('.wrangler/qa-tools/package/ffmpeg.exe');
    const decoded=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-i',received,'-f','null','-'],{encoding:'utf8',timeout:120000,windowsHide:true});assert.equal(decoded.status,0,decoded.stderr);
    const head=await fetch(base+`${prefix}/media/${permit.id}/content`,{method:'HEAD',headers:{Origin:origin,Cookie:cookie}});assert.equal(head.status,200);assert.equal(await head.text(),'');
    for(const range of ['bytes=0-15','bytes=-16','bytes=16-']){
      const part=await call(`${prefix}/media/${permit.id}/content`,undefined,cookie,206,{Range:range});assert.equal(part.headers.get('accept-ranges'),'bytes');assert.ok(part.headers.get('content-range'));await part.body.cancel();
    }
    await call(`${prefix}/media/${permit.id}/content`,undefined,cookie,416,{Range:'bytes=999999999-'});
    const body={slug:'qa-'+randomUUID().slice(0,8),title:'Synthetic QA',description:'No real creator data',status:'draft',sortOrder:0,categoryId:null,mediaId:permit.id,thumbnailId:null};
    const project=await (await call(prefix+'/projects',body,cookie,201)).json();
    await call(`/api/public/media/${permit.id}`,undefined,undefined,404);
    await call(`${prefix}/projects/${project.id}`,{...body,status:'published'},cookie);
    await call(prefix+'/profile',{displayName:'QA synthetic',headline:'QA fixture',bio:'Synthetic',status:'published'},cookie);
    const published=await call(`/api/public/media/${permit.id}`,undefined,undefined,206,{Range:'bytes=0-15'});assert.equal(published.headers.get('content-type'),mime);await published.body.cancel();
    await call(`${prefix}/projects/${project.id}`,body,cookie);await call(`/api/public/media/${permit.id}`,undefined,undefined,404);
    await call(`${prefix}/projects/${project.id}/delete`,{},cookie);await call(`${prefix}/media/${permit.id}/delete`,{},cookie);
    report.push({name:fixture.name,bytes:size,mime,checksum:true,cliDecodedAfterHttp:true,range206:true,privateAndPublicationChecks:true});
    console.log('PASS '+fixture.name+' '+size+' bytes');
  }
  // A real socket disconnect while the Worker is reading the first part.
  const seed=new Uint8Array(await readFile('.wrangler/qa-media/synthetic-h264.mp4'));
  const permit=await (await call(prefix+'/uploads',{filename:'interrupted.mp4',mime:'video/mp4',size:seed.length,alt:'QA interruption',purpose:'asset'},cookie,201)).json();
  const connection=httpRequest(base+`${prefix}/uploads/${permit.id}/parts/1`,{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/octet-stream','Content-Length':seed.length}});
  connection.on('error',()=>{});connection.write(seed.slice(0,128));
  let observed;
  try{
    for(let attempt=0;attempt<20;attempt++){observed=await (await call(`${prefix}/uploads/${permit.id}`,undefined,cookie)).json();if(observed.state==='writing')break;await new Promise(r=>setTimeout(r,100));}
  }finally{connection.destroy();}
  for(let attempt=0;attempt<20;attempt++){observed=await (await call(`${prefix}/uploads/${permit.id}`,undefined,cookie)).json();if(observed.state==='failed')break;await new Promise(r=>setTimeout(r,100));}
  assert.notEqual(observed.state,'ready');await call(`/api/public/media/${permit.id}`,undefined,undefined,404);
  const usage=await (await call(prefix+'/overview',undefined,cookie)).json();assert.ok(usage.storage.used>=seed.length);
  if(observed.state==='failed'||observed.state==='pending')await call(`${prefix}/media/${permit.id}/delete`,{},cookie);
  report.push({socketDisconnect:true,finalState:observed.state,notPublic:true,reservationRetained:true});
  await call('/api/auth/sign-out',{},cookie);await call(prefix+'/overview',undefined,cookie,401);
  console.log(JSON.stringify({report,visualPlayback:'NOT TESTED; CLI decode only'},null,2));
}finally{
  // Cleanup only identities and keys created by this invocation, never the four
  // creator accounts or pre-existing library content.
  for(const identity of identities){
    const rows=await db.prepare('SELECT object_key,multipart_id FROM media WHERE tenant_id=?').bind(identity.id).all();
    for(const row of rows.results){if(row.multipart_id){try{await bucket.resumeMultipartUpload(row.object_key,row.multipart_id).abort();}catch(error){if(!/does not exist|not found|NoSuchUpload|already (?:completed|aborted)/i.test(String(error)))throw error;}}await bucket.delete(row.object_key);}
    await db.batch([db.prepare('DELETE FROM portfolio_items WHERE tenant_id=?').bind(identity.id),db.prepare('DELETE FROM media WHERE tenant_id=?').bind(identity.id),db.prepare('DELETE FROM tenants WHERE id=?').bind(identity.id),db.prepare('DELETE FROM users WHERE id=?').bind(identity.id),db.prepare('DELETE FROM auth_user WHERE id=?').bind(identity.authId)]);
  }
  await proxy.dispose();
}
await writeFile('.wrangler/qa-media/http-report.json',JSON.stringify({generatedAt:new Date().toISOString(),report,qaIdentityCleanup:true,visualPlayback:'NOT TESTED; CLI decode only'},null,2));
