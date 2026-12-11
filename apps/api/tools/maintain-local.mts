import { readFile } from 'node:fs/promises';
import { getPlatformProxy } from 'wrangler';
import { runMaintenance } from '../src/maintenance.ts';
import type { CmsBindings } from '../src/cms.ts';
// Fail before proxy creation if bindings could reach a remote account.
const config=JSON.parse(await readFile('wrangler.jsonc','utf8'));
if(config.vars?.AUTH_ENV!=='local'||!config.d1_databases?.every((b:{remote?:boolean})=>b.remote===false)||!config.r2_buckets?.every((b:{remote?:boolean})=>b.remote===false))throw new Error('Explicitly local bindings required');
const proxy=await getPlatformProxy<CmsBindings>({configPath:'wrangler.jsonc'});
try {console.log(JSON.stringify(await runMaintenance(proxy.env,{apply:process.argv.includes('--apply'),deleteOrphans:process.argv.includes('--delete-orphans')}),null,2));}
finally {await proxy.dispose();}
