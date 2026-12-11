import { cleanupExpired } from './storage-maintenance.ts';
import type { CmsBindings } from './cms.ts';

export const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;
const managedKey = /^originals\/[a-f0-9-]{36}\/[a-f0-9-]{36}$/;
// Privileged server/CLI function. No HTTP route exposes bucket enumeration.
export async function runMaintenance(env:CmsBindings, options:{apply?:boolean;deleteOrphans?:boolean;now?:number}={}) {
  const now=options.now??Date.now(),owner=crypto.randomUUID();
  const report={busy:false,expiredRemoved:0,failed:0,scanned:0,orphanCandidates:0,orphansDeleted:0};
  if(options.apply){
    const acquired=await env.DB.prepare(`INSERT INTO maintenance_leases(name,owner,expires_at) VALUES('media',?,?)
      ON CONFLICT(name) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at WHERE maintenance_leases.expires_at<?`).bind(owner,now+300000,now).run();
    if(!acquired.meta.changes)return {...report,busy:true};
  }
  try {
    if(options.apply){const cleaned=await cleanupExpired(env);report.expiredRemoved=cleaned.removed;report.failed=cleaned.failed;}
    const cursor=await env.DB.prepare("SELECT value FROM maintenance_state WHERE name='r2_cursor'").first<{value:string}>();
    const page=await env.MEDIA.list({prefix:'originals/',limit:100,...(cursor?.value?{cursor:cursor.value}:{})});
    for(const object of page.objects){
      report.scanned++;
      if(!managedKey.test(object.key)||now-object.uploaded.getTime()<ORPHAN_GRACE_MS)continue;
      const registered=await env.DB.prepare('SELECT id FROM media WHERE object_key=?').bind(object.key).first();
      if(registered){if(options.apply)await env.DB.prepare('DELETE FROM r2_orphan_candidates WHERE object_key=?').bind(object.key).run();continue;}
      report.orphanCandidates++;
      if(!options.apply)continue;
      const previous=await env.DB.prepare('SELECT etag,observed_at FROM r2_orphan_candidates WHERE object_key=?').bind(object.key).first<{etag:string;observed_at:number}>();
      if(!previous||previous.etag!==object.etag){
        await env.DB.prepare('INSERT INTO r2_orphan_candidates(object_key,etag,observed_at) VALUES(?,?,?) ON CONFLICT(object_key) DO UPDATE SET etag=excluded.etag,observed_at=excluded.observed_at').bind(object.key,object.etag,now).run();continue;
      }
      if(!options.deleteOrphans||now-previous.observed_at<ORPHAN_GRACE_MS)continue;
      // App invariant: keys are immutable and registered in D1 before any R2
      // write. Recheck after observation; never remove registered library files.
      const head=await env.MEDIA.head(object.key);
      if(!head||head.etag!==previous.etag)continue;
      if(await env.DB.prepare('SELECT id FROM media WHERE object_key=?').bind(object.key).first())continue;
      await env.MEDIA.delete(object.key);
      await env.DB.prepare('DELETE FROM r2_orphan_candidates WHERE object_key=?').bind(object.key).run();
      report.orphansDeleted++;
    }
    if(options.apply){
      // Recover bookkeeping if R2 deletion succeeded but the following D1 write
      // was lost. This removes metadata only, never another R2 object.
      const stale=await env.DB.prepare('SELECT object_key FROM r2_orphan_candidates ORDER BY observed_at LIMIT 100').all<{object_key:string}>();
      for(const item of stale.results)if(!await env.MEDIA.head(item.object_key))await env.DB.prepare('DELETE FROM r2_orphan_candidates WHERE object_key=?').bind(item.object_key).run();
      await env.DB.prepare("INSERT INTO maintenance_state(name,value) VALUES('r2_cursor',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value").bind(page.truncated?page.cursor:'').run();
    }
    return report;
  } finally {
    if(options.apply)await env.DB.prepare("DELETE FROM maintenance_leases WHERE name='media' AND owner=?").bind(owner).run();
  }
}
