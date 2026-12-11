// Local bundling only: never invokes deployment or Cloudflare APIs.
import { createRequire } from 'node:module';
import { mkdir, writeFile,realpath } from 'node:fs/promises';
const require = createRequire(await realpath(new URL('../apps/api/node_modules/wrangler/package.json',import.meta.url)));
const { build } = require('esbuild');
const result = await build({entryPoints:['apps/api/src/index.ts'],bundle:true,write:false,metafile:true,
  platform:'neutral',mainFields:['browser','module','main'],format:'esm',conditions:['workerd','worker','browser'],external:['node:*','cloudflare:*'],logLevel:'silent'});
const inputs=Object.keys(result.metafile.inputs);
const unexpected=inputs.filter(p=>/(?:^|\/)(?:picomatch|vitest|@vitest)(?:\/|@)/.test(p.replaceAll('\\','/')));
await mkdir('apps/api/.wrangler/cms-audit',{recursive:true});
await writeFile('apps/api/.wrangler/cms-audit/worker.js',result.outputFiles[0].contents);
await writeFile('apps/api/.wrangler/cms-audit/metafile.json',JSON.stringify(result.metafile,null,2));
console.log(JSON.stringify({modules:inputs.length,toolingInRuntime:unexpected,artifact:'apps/api/.wrangler/cms-audit/worker.js'},null,2));
if(unexpected.length)process.exitCode=1;
