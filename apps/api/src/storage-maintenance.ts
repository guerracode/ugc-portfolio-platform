import type { CmsBindings } from './cms.ts';
const TTL=15*60*1000;
export type Media = {id:string;tenant_id:string;object_key:string;byte_size:number;mime_type:string;purpose:string;upload_state:string;multipart_id:string|null;upload_session_id:string;expires_at:number;lease_until:number;next_part:number;operation_id:string|null};
export async function removeMedia(env:CmsBindings,row:Media):Promise<boolean>{
  try {
  // Caller first claims a durable tombstone. Never release quota before R2.
  if(row.multipart_id){
    try{await env.MEDIA.resumeMultipartUpload(row.object_key,row.multipart_id).abort();}
    catch(error){
      // Abort of a completed/previously aborted upload is not required if no
      // active multipart remains. Unknown infrastructure failures must retry.
      if(!/does not exist|not found|NoSuchUpload|already (?:completed|aborted)/i.test(String(error))) throw error;
    }
  }
  await env.MEDIA.delete(row.object_key);
  const removed=await env.DB.batch([
    env.DB.prepare(`UPDATE portfolio_items SET media_id=NULL WHERE tenant_id=? AND media_id=?
      AND EXISTS(SELECT 1 FROM media WHERE id=? AND upload_state='deleting' AND operation_id=?)`).bind(row.tenant_id,row.id,row.id,row.operation_id),
    env.DB.prepare("DELETE FROM media WHERE id=? AND tenant_id=? AND upload_state='deleting' AND operation_id=?").bind(row.id,row.tenant_id,row.operation_id),
  ]);
  return !!removed[1]?.meta.changes;
  } catch(error) {
    await env.DB.prepare("UPDATE media SET lease_until=0 WHERE id=? AND upload_state='deleting' AND operation_id=?").bind(row.id,row.operation_id).run();
    throw error;
  }
}
export async function claimDeletion(env:CmsBindings,id:string,tenant:string,expiredOnly=false){
  const now=Date.now();
  const op=crypto.randomUUID();
  // Recheck eligibility in the write, not only in the earlier candidate read.
  const eligibility=expiredOnly
    ? "upload_state NOT IN ('ready','legacy') AND lease_until<? AND (expires_at<? OR upload_state IN ('failed','deleting'))"
    : "upload_state!='legacy' AND (upload_state IN ('ready','pending','failed') OR lease_until<?)";
  const values=expiredOnly?[op,now+TTL,id,tenant,now,now]:[op,now+TTL,id,tenant,now];
  const changed=await env.DB.prepare(`UPDATE media SET operation_id=?,lease_until=?,upload_state='deleting',status='archived' WHERE id=? AND tenant_id=? AND ${eligibility}`).bind(...values).run();
  if(!changed.meta.changes) return null;
  return env.DB.prepare('SELECT * FROM media WHERE id=? AND tenant_id=?').bind(id,tenant).first<Media>();
}
export async function cleanupExpired(env:CmsBindings,tenant?:string){
  const now=Date.now();
  const candidates=await env.DB.prepare(`SELECT id,tenant_id FROM media WHERE ${tenant?'tenant_id=? AND ':''}upload_state NOT IN ('ready','legacy')
    AND lease_until<? AND (expires_at<? OR upload_state IN ('failed','deleting')) ORDER BY expires_at,id LIMIT 50`).bind(...(tenant?[tenant,now,now]:[now,now])).all<{id:string;tenant_id:string}>();
  let removed=0,failed=0;
  for(const item of candidates.results){
    try{const row=await claimDeletion(env,item.id,item.tenant_id,true);if(row&&await removeMedia(env,row))removed++;}
    catch{failed++;}
  }
  return {removed,failed};
}
