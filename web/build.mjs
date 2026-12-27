// The small app icons ship alongside the SVG. Render the social card offline.
import {deflateSync} from 'node:zlib';
const crc32=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0};
const chunk=(name,data)=>{const kind=Buffer.from(name),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([kind,data])));return Buffer.concat([len,kind,data,crc])};
// Original branded social preview, rendered with no network or build dependencies.
function socialPreview(){
 const w=1200,h=630,header=Buffer.alloc(13);header.writeUInt32BE(w,0);header.writeUInt32BE(h,4);header[8]=8;header[9]=2;
 const pixels=Buffer.alloc(h*(w*3+1)),clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t)));
 const distance=(x,y,a,b,c,d)=>{const dx=c-a,dy=d-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy));return Math.hypot(x-a-t*dx,y-b-t*dy)};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const glow=Math.exp(-((x-820)**2/270000+(y-100)**2/160000)),r=Math.hypot(x-600,y-315),u=(x-600)/1.7+96,v=(y-315)/1.7+96;
  let rgb=mix([5,18,48],[41,90,164],glow);
  for(const ring of [199,245,292])rgb=mix(rgb,[135,224,255],clamp(1.5-Math.abs(r-ring))*.22);
  const tile=Math.hypot(Math.max(Math.abs(x-600)-119,0),Math.max(Math.abs(y-315)-119,0));
  if(tile<40)rgb=mix([75,190,255],[16,56,159],clamp((y-148+x*.31-120)/314));
  if(tile>=39&&tile<41)rgb=mix(rgb,[238,244,255],.55);
  const mark=Math.min(distance(u,v,47,141,47,54),distance(u,v,47,54,145,141),distance(u,v,145,141,145,80));
  rgb=mix(rgb,mix([249,255,255],[190,222,255],(v-70)/80),clamp((12.4-mark)*1.7));
  const check=Math.min(distance(u,v,123,45,135,57),distance(u,v,135,57,158,33));
  rgb=mix(rgb,[116,255,218],clamp((6.8-check)*1.7));
  const p=y*(w*3+1)+1+x*3;pixels.set(rgb,p);
 }
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const source=dirname(fileURLToPath(import.meta.url)),out=resolve(process.argv[2]||'web-dist');
const names=['coast.css','coast.mjs','reminders.mjs','week.mjs','review.mjs','Manrope_400Regular.woff','Manrope_700Bold.woff','Manrope-OFL.txt','NainomSerif-Bold.woff','Playfair-OFL.txt','objects.webp','bay-dawn.webp','bay-day.webp','bay-night.webp','icon-192.png','icon-512.png','index.html','app.html','recover.html','entry.js','landing.js','landing.css','landing-atelier.css','cinema.css','cinema.js','cinema-type.css','cinema-world.css','cinema-app.css','styles.css','glass.css','atelier.css','release.css','feedback.mjs','motion.mjs','app.js','engine.mjs','backup.mjs','vault.mjs','ascension-data.mjs','ascension.mjs','ascension.css','designcore.css','calendar.mjs','DMSans_400Regular.woff','DMSans_700Bold.woff','Fraunces_400Regular_Italic.woff','DM-Sans-OFL.txt','Fraunces-OFL.txt','lake.webp','cloud.mjs','online.mjs','guide.mjs','medicine-intelligence.mjs','icon.svg','manifest.webmanifest','sw.js'];
const assets=await Promise.all(names.map(async name=>[name,await readFile(resolve(source,name))]));
assets.push(['preview.png',socialPreview()]);
const hash=createHash('sha256');
for(const [name,bytes] of assets)hash.update(name).update('\0').update(bytes).update('\0');
const release=hash.digest('hex').slice(0,24);
await mkdir(out,{recursive:true});
for(const [name,bytes] of assets){const body=['sw.js','app.html'].includes(name)?bytes.toString('utf8').replace('__NAINOM_RELEASE__',release):bytes;await writeFile(resolve(out,name),body)}
await writeFile(resolve(out,'_headers'),'/sw.js\n  Cache-Control: no-cache, must-revalidate\n/recover\n  Cache-Control: no-store\n/recover.html\n  Cache-Control: no-store\n/app.html\n  Cache-Control: no-cache, must-revalidate\n/app\n  Cache-Control: no-cache, must-revalidate\n/index.html\n  Cache-Control: no-cache, must-revalidate\n/\n  Cache-Control: no-cache, must-revalidate\n');
console.log('Nainom release '+release+' → '+out);
