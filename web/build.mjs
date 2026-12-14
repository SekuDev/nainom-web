// Generate the branded raster icons without a paid service or build dependency.
import {deflateSync} from 'node:zlib';
const crc32=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0};
const chunk=(name,data)=>{const kind=Buffer.from(name),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([kind,data])));return Buffer.concat([len,kind,data,crc])};
function png(size){const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;const pixels=Buffer.alloc(size*(size*3+1));const distance=(x,y,a,b,c,d)=>{const dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a-t*dx,y-b-t*dy)};for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=(x+.5)*192/size,v=(y+.5)*192/size;let rgb=[229,234,255];if(Math.abs(Math.hypot(u-96,v-96)-65)<1.2)rgb=[184,195,255];if(Math.min(distance(u,v,62,125,62,67),distance(u,v,62,67,130,125),distance(u,v,130,125,130,67))<8.5)rgb=[84+Math.round((130-u)*.55),88+Math.round((130-u)*.5),207+Math.round((130-u)*.35)];if(Math.hypot(u-138,v-48)<12)rgb=[139,223,195];const p=y*(size*3+1)+1+x*3;pixels.set(rgb,p)}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))])}
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const source=dirname(fileURLToPath(import.meta.url)),out=resolve(process.argv[2]||'web-dist');
const names=['index.html','app.html','recover.html','entry.js','landing.js','landing.css','landing-atelier.css','cinema.css','cinema.js','cinema-type.css','cinema-world.css','cinema-app.css','styles.css','glass.css','atelier.css','release.css','feedback.mjs','motion.mjs','app.js','engine.mjs','backup.mjs','vault.mjs','ascension-data.mjs','ascension.mjs','ascension.css','cloud.mjs','online.mjs','guide.mjs','medicine-intelligence.mjs','icon.svg','manifest.webmanifest','sw.js'];
const assets=await Promise.all(names.map(async name=>[name,await readFile(resolve(source,name))]));
assets.push(['icon-192.png',png(192)],['icon-512.png',png(512)]);
const hash=createHash('sha256');
for(const [name,bytes] of assets)hash.update(name).update('\0').update(bytes).update('\0');
const release=hash.digest('hex').slice(0,24);
await mkdir(out,{recursive:true});
for(const [name,bytes] of assets){const body=['sw.js','app.html'].includes(name)?bytes.toString('utf8').replace('__NAINOM_RELEASE__',release):bytes;await writeFile(resolve(out,name),body)}
await writeFile(resolve(out,'_headers'),'/sw.js\n  Cache-Control: no-cache, must-revalidate\n/recover\n  Cache-Control: no-store\n/recover.html\n  Cache-Control: no-store\n/app.html\n  Cache-Control: no-cache, must-revalidate\n/app\n  Cache-Control: no-cache, must-revalidate\n/index.html\n  Cache-Control: no-cache, must-revalidate\n/\n  Cache-Control: no-cache, must-revalidate\n');
console.log('Nainom release '+release+' → '+out);
