import { spawnSync } from 'node:child_process';
import { mkdir,copyFile,open,stat,writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const ffmpeg=process.env.FFMPEG_PATH??resolve('.wrangler/qa-tools/package/ffmpeg.exe');
const directory=resolve('.wrangler/qa-media');await mkdir(directory,{recursive:true});
function run(args){const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8',timeout:120000,windowsHide:true});if(result.error||result.status!==0)throw new Error(result.error?.message??result.stderr);}
run(['-f','lavfi','-i','testsrc=size=320x180:rate=24','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','2','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',resolve(directory,'synthetic-h264.mp4')]);
for(const ext of ['jpg','png','webp'])run(['-f','lavfi','-i','color=c=purple:s=320x180','-frames:v','1',resolve(directory,`synthetic.${ext}`)]);
const large=resolve(directory,'near-100mb-h264.mp4');await copyFile(resolve(directory,'synthetic-h264.mp4'),large);
const target=99500000,padding=target-(await stat(large)).size;
if(padding<8)throw new Error('Invalid padding');
const header=Buffer.alloc(8);header.writeUInt32BE(padding);header.write('free',4,'ascii');
const file=await open(large,'a');try{await file.write(header);const zeros=Buffer.alloc(1024*1024);let left=padding-8;while(left){const count=Math.min(left,zeros.length);await file.write(zeros.subarray(0,count));left-=count;}}finally{await file.close();}
const manifest=[];
for(const name of ['synthetic-h264.mp4','near-100mb-h264.mp4','synthetic.jpg','synthetic.png','synthetic.webp']){
  const path=resolve(directory,name);run(['-i',path,'-f','null','-']);
  const hash=createHash('sha256');for await(const chunk of createReadStream(path))hash.update(chunk);
  manifest.push({name,bytes:(await stat(path)).size,sha256:hash.digest('hex'),cliDecoded:true});
}
await writeFile(resolve(directory,'manifest.json'),JSON.stringify(manifest,null,2));console.log(JSON.stringify(manifest,null,2));
