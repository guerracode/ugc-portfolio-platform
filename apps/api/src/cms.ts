import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { fileTypeFromBuffer } from 'file-type';
import { z } from 'zod';
import { projectInputSchema, categoryInputSchema, uploadInputSchema, siteConfigSchema, collectSiteConfigMediaIds, contactMessageStatusSchema, slugSchema } from '@ugc/shared';
import type { AuthBindings } from './auth';

export type Principal = { userId:string; authId:string; sessionId:string; email:string; name:string };
export type CmsBindings = AuthBindings & { MEDIA:R2Bucket; MAX_VIDEO_BYTES?:string; MAX_IMAGE_BYTES?:string };
type Tenant = { id:string; role:'owner'|'editor'|'viewer' };
type CmsEnv = { Bindings:CmsBindings; Variables:{principal:Principal;tenant:Tenant} };
export const PART_BYTES = 8 * 1024 * 1024;
const TTL = 15 * 60 * 1000;
import { cleanupExpired,claimDeletion,removeMedia,type Media } from './storage-maintenance';
export { cleanupExpired,claimDeletion,removeMedia } from './storage-maintenance';
const cms = new Hono<CmsEnv>();
cms.use('*', async(c,next)=>{
  const p=c.get('principal');
  const member=await c.env.DB.prepare(`SELECT m.tenant_id AS id,m.role FROM admin_tenant_selection s
    JOIN tenant_members m ON m.tenant_id=s.tenant_id AND m.user_id=s.user_id
    WHERE s.session_id=? AND s.user_id=?`).bind(p.sessionId,p.userId).first<Tenant>();
  if(!member) return c.json({error:'Select an authorized tenant'},403);
  if(c.req.method!=='GET' && c.req.method!=='HEAD' && !['owner','editor'].includes(member.role)) return c.json({error:'Read only role'},403);
  c.set('tenant',member); await next();
});
cms.onError((error,c)=>{
  if(error instanceof HTTPException && error.status===413) return c.json({error:'Request too large'},413);
  const message=String(error.cause ?? error);
  if(message.includes('storage_quota_exceeded')) return c.json({error:'Storage quota exceeded'},409);
  if(/UNIQUE constraint|FOREIGN KEY constraint/.test(message)) return c.json({error:'Conflicting or referenced record'},409);
  return c.json({error:'Operation failed; retry or run cleanup'},500);
});

cms.get('/overview',async c=>{
  const tenant=c.get('tenant');
  const result=await c.env.DB.batch([
    c.env.DB.prepare('SELECT id,slug,title,description,published_date AS publishedDate,metrics_label AS metricsLabel,status,sort_order AS sortOrder,category_id AS categoryId,media_id AS mediaId,(SELECT media_id FROM project_thumbnails WHERE project_id=portfolio_items.id AND tenant_id=portfolio_items.tenant_id) AS thumbnailId FROM portfolio_items WHERE tenant_id=? ORDER BY sort_order,id').bind(tenant.id),
    c.env.DB.prepare('SELECT id,slug,name,status,sort_order AS sortOrder FROM categories WHERE tenant_id=? ORDER BY sort_order,id').bind(tenant.id),
    c.env.DB.prepare('SELECT id,kind,alt,byte_size AS size,mime_type AS mime,file_name AS filename,purpose,upload_state AS state,created_at AS createdAt FROM media WHERE tenant_id=? ORDER BY created_at DESC,id').bind(tenant.id),
    c.env.DB.prepare('SELECT slug, storage_limit_bytes AS quota,display_name AS displayName,headline,bio,status,(SELECT COALESCE(SUM(byte_size),0) FROM media WHERE tenant_id=tenants.id) AS used FROM tenants WHERE id=?').bind(tenant.id),
    c.env.DB.prepare("SELECT COUNT(*) AS unread FROM contact_messages WHERE tenant_id=? AND status='unread'").bind(tenant.id),
    c.env.DB.prepare('SELECT hostname, verified_at AS verifiedAt FROM domains WHERE tenant_id=? ORDER BY created_at ASC LIMIT 1').bind(tenant.id),
  ]);
  return c.json({
    role:tenant.role,
    projects:result[0]?.results,
    categories:result[1]?.results,
    media:result[2]?.results,
    storage:result[3]?.results[0],
    unreadMessages:Number((result[4]?.results[0] as {unread?:number}|undefined)?.unread ?? 0),
    customDomain:(result[5]?.results[0] as {hostname:string;verifiedAt:string|null}|undefined) ?? null,
    partBytes:PART_BYTES,
  });
});
const RESERVED_SLUGS = new Set(['admin','api','auth','login','logout','dashboard','tarifario','health','static','assets','_next','public','private','media','contact']);
const hostnameRegex = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
cms.post('/profile',async c=>{
  if(c.get('tenant').role!=='owner') return c.json({error:'Owner required'},403);
  const data=z.object({
    displayName:z.string().trim().min(1).max(120),
    headline:z.string().max(300),
    bio:z.string().max(5000),
    status:z.enum(['draft','published','archived']),
    slug:slugSchema.optional(),
    customDomain:z.string().trim().max(253).optional(),
  }).strict().safeParse(await c.req.json().catch(()=>null));
  if(!data.success) return c.json({error:'Invalid profile'},400);
  const d=data.data,t=c.get('tenant').id;
  if(d.slug && RESERVED_SLUGS.has(d.slug)) return c.json({error:'Reserved URL slug'},400);
  const cleanDomain=d.customDomain!==undefined?d.customDomain.toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'').trim():undefined;
  if(cleanDomain && !hostnameRegex.test(cleanDomain)) return c.json({error:'Invalid custom domain'},400);
  const statements:D1PreparedStatement[]=[
    d.slug
      ? c.env.DB.prepare('UPDATE tenants SET slug=?,display_name=?,headline=?,bio=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(d.slug,d.displayName,d.headline,d.bio,d.status,t)
      : c.env.DB.prepare('UPDATE tenants SET display_name=?,headline=?,bio=?,status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(d.displayName,d.headline,d.bio,d.status,t),
  ];
  if(cleanDomain!==undefined){
    statements.push(c.env.DB.prepare('DELETE FROM domains WHERE tenant_id=?').bind(t));
    if(cleanDomain){
      statements.push(c.env.DB.prepare('INSERT INTO domains(id,tenant_id,hostname) VALUES(?,?,?)').bind(crypto.randomUUID(),t,cleanDomain));
    }
  }
  await c.env.DB.batch(statements);
  return c.json({ok:true});
});
cms.get('/site-config',async c=>{
  const row=await c.env.DB.prepare('SELECT config_json AS configJson, updated_at AS updatedAt FROM tenant_site_config WHERE tenant_id=?').bind(c.get('tenant').id).first<{configJson:string;updatedAt:string}>();
  if(!row) return c.json({config:null,updatedAt:null});
  try{
    const parsed=siteConfigSchema.safeParse(JSON.parse(row.configJson));
    return c.json({config:parsed.success?parsed.data:null,updatedAt:row.updatedAt});
  }catch{
    return c.json({config:null,updatedAt:null});
  }
});
cms.post('/site-config',async c=>{
  const parsed=siteConfigSchema.safeParse(await c.req.json().catch(()=>null));
  if(!parsed.success) return c.json({error:'Invalid site configuration'},400);
  const t=c.get('tenant').id,cfg=parsed.data,mediaIds=collectSiteConfigMediaIds(cfg);
  for(const mid of mediaIds){
    const valid=await c.env.DB.prepare("SELECT id FROM media WHERE id=? AND tenant_id=? AND upload_state='ready'").bind(mid,t).first();
    if(!valid) return c.json({error:'Invalid media reference'},400);
  }
  const statements:D1PreparedStatement[]=[
    c.env.DB.prepare(`INSERT INTO tenant_site_config(tenant_id,config_json,updated_at) VALUES(?,?,CURRENT_TIMESTAMP)
      ON CONFLICT(tenant_id) DO UPDATE SET config_json=excluded.config_json,updated_at=CURRENT_TIMESTAMP`).bind(t,JSON.stringify(cfg)),
    c.env.DB.prepare('DELETE FROM tenant_config_media WHERE tenant_id=?').bind(t),
  ];
  for(const mid of mediaIds){
    statements.push(c.env.DB.prepare('INSERT INTO tenant_config_media(tenant_id,media_id) VALUES(?,?)').bind(t,mid));
    statements.push(c.env.DB.prepare("UPDATE media SET status='published' WHERE tenant_id=? AND id=? AND upload_state='ready'").bind(t,mid));
  }
  await c.env.DB.batch(statements);
  return c.json({ok:true});
});
for(const mode of ['create','update'] as const){
  cms.post(mode==='create'?'/projects':'/projects/:id',async c=>{
    const data=projectInputSchema.safeParse(await c.req.json().catch(()=>null));
    if(!data.success) return c.json({error:'Invalid project'},400);
    const d=data.data,t=c.get('tenant').id,id=mode==='create'?crypto.randomUUID():c.req.param('id')!;
    if(mode==='update' && !await c.env.DB.prepare('SELECT id FROM portfolio_items WHERE id=? AND tenant_id=?').bind(id,t).first()) return c.json({error:'Not found'},404);
    if(d.categoryId && !await c.env.DB.prepare('SELECT id FROM categories WHERE id=? AND tenant_id=?').bind(d.categoryId,t).first()) return c.json({error:'Invalid category'},400);
    for(const [mediaId,thumbnail] of [[d.mediaId,false],[d.thumbnailId,true]] as const){
      if(mediaId && !await c.env.DB.prepare(`SELECT id FROM media WHERE id=? AND tenant_id=? AND upload_state='ready' ${thumbnail?"AND kind='image'":''}`).bind(mediaId,t).first()) return c.json({error:'Invalid media'},400);
    }
    const statements=mode==='create'?
      [c.env.DB.prepare('INSERT INTO portfolio_items(id,tenant_id,slug,title,description,published_date,metrics_label,status,sort_order,category_id,media_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(id,t,d.slug,d.title,d.description,d.publishedDate??'',d.metricsLabel??'',d.status,d.sortOrder,d.categoryId,d.mediaId)]:
      [c.env.DB.prepare('UPDATE portfolio_items SET slug=?,title=?,description=?,published_date=?,metrics_label=?,status=?,sort_order=?,category_id=?,media_id=? WHERE id=? AND tenant_id=?').bind(d.slug,d.title,d.description,d.publishedDate??'',d.metricsLabel??'',d.status,d.sortOrder,d.categoryId,d.mediaId,id,t)];
    statements.push(c.env.DB.prepare('DELETE FROM project_thumbnails WHERE tenant_id=? AND project_id=?').bind(t,id));
    if(d.thumbnailId) statements.push(c.env.DB.prepare('INSERT INTO project_thumbnails(tenant_id,project_id,media_id) VALUES(?,?,?)').bind(t,id,d.thumbnailId));
    if(d.status==='published') statements.push(c.env.DB.prepare("UPDATE media SET status='published' WHERE tenant_id=? AND id IN (?,?) AND upload_state='ready'").bind(t,d.mediaId,d.thumbnailId));
    await c.env.DB.batch(statements);
    return c.json({id},mode==='create'?201:200);
  });
  cms.post(mode==='create'?'/categories':'/categories/:id',async c=>{
    const parsed=categoryInputSchema.safeParse(await c.req.json().catch(()=>null));
    if(!parsed.success) return c.json({error:'Invalid category'},400);
    const d=parsed.data,t=c.get('tenant').id,id=mode==='create'?crypto.randomUUID():c.req.param('id')!;
    const result=mode==='create'?
      await c.env.DB.prepare('INSERT INTO categories(id,tenant_id,slug,name,status,sort_order) VALUES(?,?,?,?,?,?)').bind(id,t,d.slug,d.name,d.status,d.sortOrder).run():
      await c.env.DB.prepare('UPDATE categories SET slug=?,name=?,status=?,sort_order=? WHERE id=? AND tenant_id=?').bind(d.slug,d.name,d.status,d.sortOrder,id,t).run();
    if(!result.meta.changes) return c.json({error:'Not found'},404);
    return c.json({id},mode==='create'?201:200);
  });
}
cms.post('/projects/:id/delete',async c=>{
  const result=await c.env.DB.prepare('DELETE FROM portfolio_items WHERE id=? AND tenant_id=?').bind(c.req.param('id'),c.get('tenant').id).run();
  return c.json({ok:!!result.meta.changes},result.meta.changes?200:404);
});
cms.post('/categories/:id/delete',async c=>{
  const t=c.get('tenant').id,id=c.req.param('id');
  const results=await c.env.DB.batch([
    c.env.DB.prepare('UPDATE portfolio_items SET category_id=NULL WHERE tenant_id=? AND category_id=?').bind(t,id),
    c.env.DB.prepare('DELETE FROM categories WHERE tenant_id=? AND id=?').bind(t,id),
  ]);
  return c.json({ok:!!results[1]?.meta.changes},results[1]?.meta.changes?200:404);
});
cms.post('/media/:id',async c=>{
  const parsed=z.object({filename:z.string().trim().min(1).max(180).regex(/^[^/\\\x00-\x1f]+$/),alt:z.string().max(500)}).strict().safeParse(await c.req.json().catch(()=>null));
  if(!parsed.success) return c.json({error:'Invalid media metadata'},400);
  const res=await c.env.DB.prepare("UPDATE media SET file_name=?, alt=? WHERE id=? AND tenant_id=? AND upload_state IN ('ready','legacy')").bind(parsed.data.filename,parsed.data.alt,c.req.param('id'),c.get('tenant').id).run();
  return c.json({ok:!!res.meta.changes},res.meta.changes?200:404);
});
cms.get('/messages',async c=>{
  const rows=await c.env.DB.prepare('SELECT id,name,email,phone,brand,service,budget,message,source,status,created_at AS createdAt FROM contact_messages WHERE tenant_id=? ORDER BY created_at DESC, id DESC LIMIT 200').bind(c.get('tenant').id).all();
  return c.json({messages:rows.results});
});
cms.post('/messages/:id/status',async c=>{
  const parsed=z.object({status:contactMessageStatusSchema}).strict().safeParse(await c.req.json().catch(()=>null));
  if(!parsed.success) return c.json({error:'Invalid status'},400);
  const res=await c.env.DB.prepare('UPDATE contact_messages SET status=? WHERE id=? AND tenant_id=?').bind(parsed.data.status,c.req.param('id'),c.get('tenant').id).run();
  return c.json({ok:!!res.meta.changes},res.meta.changes?200:404);
});
cms.post('/messages/:id/delete',async c=>{
  const res=await c.env.DB.prepare('DELETE FROM contact_messages WHERE id=? AND tenant_id=?').bind(c.req.param('id'),c.get('tenant').id).run();
  return c.json({ok:!!res.meta.changes},res.meta.changes?200:404);
});

const extensions:Record<string,string[]>={'image/jpeg':['jpg','jpeg'],'image/png':['png'],'image/webp':['webp'],'video/mp4':['mp4'],'video/webm':['webm']};
function plausibleSignature(bytes:Uint8Array,mime:string){
  const starts=(values:number[])=>values.every((v,i)=>bytes[i]===v);
  const text=(start:number,end:number)=>new TextDecoder().decode(bytes.subarray(start,end));
  return mime==='image/png'?starts([137,80,78,71,13,10,26,10]):
    mime==='image/jpeg'?starts([255,216,255]):
    mime==='image/webp'?text(0,4)==='RIFF'&&text(8,12)==='WEBP':
    mime==='video/mp4'?text(4,8)==='ftyp':mime==='video/webm'&&starts([26,69,223,163]);
}
cms.post('/uploads',async c=>{
  const input=uploadInputSchema.safeParse(await c.req.json().catch(()=>null));
  if(!input.success) return c.json({error:'Invalid file metadata'},400);
  const d=input.data,video=d.mime.startsWith('video/');
  const limit=Number(video?(c.env.MAX_VIDEO_BYTES??300000000):(c.env.MAX_IMAGE_BYTES??15000000));
  if(!Number.isSafeInteger(limit)||limit<1||limit>300000000) return c.json({error:'Invalid server limits'},503);
  if(d.size>limit || (d.purpose==='thumbnail'&&video)||!extensions[d.mime]?.includes(d.filename.split('.').pop()!.toLowerCase())) return c.json({error:'Unsupported file or size'},400);
  const id=crypto.randomUUID(),t=c.get('tenant').id,key=`originals/${crypto.randomUUID()}/${crypto.randomUUID()}`,now=Date.now();
  await c.env.DB.prepare(`INSERT INTO media(id,tenant_id,object_key,alt,kind,byte_size,mime_type,file_name,purpose,upload_state,upload_session_id,expires_at,lease_until)
    VALUES(?,?,?,?,?,?,?,?,?,'initializing',?,?,?)`).bind(id,t,key,d.alt,video?'video':'image',d.size,d.mime,d.filename,d.purpose,c.get('principal').sessionId,now+TTL,now+TTL).run();
  let multipart:R2MultipartUpload|undefined;
  try{
    multipart=await c.env.MEDIA.createMultipartUpload(key,{httpMetadata:{contentType:d.mime}});
    const initialized=await c.env.DB.prepare("UPDATE media SET multipart_id=?,upload_state='pending',lease_until=0 WHERE id=? AND upload_state='initializing'").bind(multipart.uploadId,id).run();
    if(!initialized.meta.changes) throw new Error('Initialization no longer authorized');
  }catch{
    if(multipart) { try { await multipart.abort(); } catch { /* retained reservation; lifecycle is fallback for crash gaps */ } }
    // Preserve reservation/tombstone: cleanup can reconcile even if R2 creation
    // succeeded but D1 failed. No partially written media becomes public.
    await c.env.DB.prepare("UPDATE media SET upload_state='failed' WHERE id=? AND upload_state IN ('initializing','pending')").bind(id).run();
    return c.json({error:'Upload initialization failed'},503);
  }
  return c.json({id,partBytes:PART_BYTES,expiresAt:now+TTL},201);
});
cms.get('/uploads/:id',async c=>{
  const row=await c.env.DB.prepare(`SELECT upload_state AS state,next_part AS nextPart,expires_at AS expiresAt,byte_size AS size
    FROM media WHERE id=? AND tenant_id=? AND upload_session_id=? AND upload_state!='legacy'`)
    .bind(c.req.param('id'),c.get('tenant').id,c.get('principal').sessionId).first();
  if(!row) return c.json({error:'Not found'},404);
  return c.json(row);
});
cms.post('/uploads/:id/parts/:part',async c=>{
  const id=c.req.param('id'),t=c.get('tenant').id,part=Number(c.req.param('part')),op=crypto.randomUUID(),now=Date.now();
  if(!Number.isInteger(part)||part<1||part>12) return c.json({error:'Invalid part'},400);
  const claimed=await c.env.DB.prepare(`UPDATE media SET upload_state='writing',operation_id=?,lease_until=?
    WHERE id=? AND tenant_id=? AND upload_session_id=? AND upload_state='pending' AND expires_at>? AND next_part=? AND byte_size>?`).bind(op,now+TTL,id,t,c.get('principal').sessionId,now,part,(part-1)*PART_BYTES).run();
  if(!claimed.meta.changes) return c.json({error:'Expired, unauthorized or busy upload'},409);
  const row=(await c.env.DB.prepare('SELECT * FROM media WHERE id=? AND tenant_id=?').bind(id,t).first<Media>())!;
  try{
    const bytes=new Uint8Array(await c.req.arrayBuffer());
    const expected=Math.min(PART_BYTES,row.byte_size-(part-1)*PART_BYTES);
    if(bytes.length!==expected) throw new Error('Invalid size');
    if(part===1){
      // Reject archives and unrelated formats before a general-purpose detector
      // can inspect them (e.g. ZIP inflation). Never decode user media here.
      if(!plausibleSignature(bytes,row.mime_type)) throw new Error('Unsupported signature');
      const detected=await fileTypeFromBuffer(bytes);
      if(detected?.mime!==row.mime_type) throw new Error('Invalid file signature');
    }
    const result=await c.env.MEDIA.resumeMultipartUpload(row.object_key,row.multipart_id!).uploadPart(part,bytes);
    const saved=await c.env.DB.batch([
      c.env.DB.prepare('INSERT INTO media_parts(media_id,part_number,etag) VALUES(?,?,?)').bind(id,part,result.etag),
      c.env.DB.prepare("UPDATE media SET upload_state='pending',next_part=next_part+1,lease_until=0 WHERE id=? AND operation_id=? AND upload_state='writing'").bind(id,op),
    ]);
    if(!saved[1]?.meta.changes) throw new Error('Part no longer authorized');
    return c.json({ok:true});
  }catch{
    await c.env.DB.prepare("UPDATE media SET upload_state='failed',lease_until=0 WHERE id=? AND operation_id=? AND upload_state='writing'").bind(id,op).run();
    return c.json({error:'File content or upload invalid; delete or clean up'},422);
  }
});
cms.post('/uploads/:id/complete',async c=>{
  const id=c.req.param('id'),t=c.get('tenant').id,op=crypto.randomUUID(),now=Date.now();
  const result=await c.env.DB.prepare(`UPDATE media SET upload_state='completing',operation_id=?,lease_until=? WHERE id=? AND tenant_id=?
    AND upload_session_id=? AND upload_state='pending' AND expires_at>? AND next_part=CAST((byte_size+?-1)/? AS INTEGER)+1`).bind(op,now+TTL,id,t,c.get('principal').sessionId,now,PART_BYTES,PART_BYTES).run();
  if(!result.meta.changes) return c.json({error:'Expired, incomplete or busy upload'},409);
  const row=(await c.env.DB.prepare('SELECT * FROM media WHERE id=?').bind(id).first<Media>())!;
  try{
    const parts=await c.env.DB.prepare('SELECT part_number AS partNumber,etag FROM media_parts WHERE media_id=? ORDER BY part_number').bind(id).all<R2UploadedPart>();
    const object=await c.env.MEDIA.resumeMultipartUpload(row.object_key,row.multipart_id!).complete(parts.results);
    if(object.size!==row.byte_size) throw new Error('Size mismatch');
    const ready=await c.env.DB.prepare("UPDATE media SET upload_state='ready',lease_until=0 WHERE id=? AND operation_id=? AND upload_state='completing'").bind(id,op).run();
    if(!ready.meta.changes) throw new Error('Upload no longer active');
    return c.json({ok:true});
  }catch{ return c.json({error:'Completion failed; reservation retained for cleanup'},503); }
});

cms.post('/media/:id/delete',async c=>{
  const row=await claimDeletion(c.env,c.req.param('id'),c.get('tenant').id);
  if(!row) return c.json({error:'Not found or upload busy'},409);
  const removed=await removeMedia(c.env,row);
  return c.json({ok:removed},removed?200:409);
});
cms.post('/cleanup',async c=>{
  return c.json(await cleanupExpired(c.env,c.get('tenant').id));
});
cms.get('/media/:id/content',async c=>{
  const row=await c.env.DB.prepare("SELECT * FROM media WHERE id=? AND tenant_id=? AND upload_state='ready'").bind(c.req.param('id'),c.get('tenant').id).first<Media>();
  if(!row) return c.json({error:'Not found'},404);
  return serveMedia(c.env.MEDIA,row,c.req.header('range'));
});
export async function serveMedia(bucket:R2Bucket,row:Pick<Media,'object_key'|'mime_type'>,range?:string){
  const head=await bucket.head(row.object_key);
  if(!head) return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
  let offset=0,length=head.size,status=200;
  if(range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(!m || (!m[1]&&!m[2]) || [m[1],m[2]].some(v=>v&&!Number.isSafeInteger(Number(v))) ||
      (m[1]&&(Number(m[1])>=head.size || (m[2]&&Number(m[2])<Number(m[1])))) || (!m[1]&&Number(m[2])===0)) {
      return new Response(null,{status:416,headers:{'Content-Range':`bytes */${head.size}`,'Cache-Control':'no-store'}});
    }
    if(m[1]){offset=Number(m[1]);length=Math.min(m[2]?Number(m[2])+1:head.size,head.size)-offset;}
    else {length=Math.min(Number(m[2]),head.size);offset=head.size-length;}
    status=206;
  }
  const object=await bucket.get(row.object_key,{range:{offset,length}});
  if(!object) return new Response('Not found',{status:404});
  const headers=new Headers({'Content-Type':row.mime_type,'Content-Length':String(length),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Content-Disposition':'inline','Cross-Origin-Resource-Policy':'cross-origin'});
  if(status===206) headers.set('Content-Range',`bytes ${offset}-${offset+length-1}/${head.size}`);
  return new Response(object.body,{status,headers});
}
export default cms;
