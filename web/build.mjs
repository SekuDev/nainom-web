import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const source=dirname(fileURLToPath(import.meta.url)),out=resolve(process.argv[2]||'web-dist');
const names=['index.html','styles.css','app.js','engine.mjs','cloud.mjs','icon.svg','manifest.webmanifest','sw.js'];
const assets=await Promise.all(names.map(async name=>[name,await readFile(resolve(source,name))]));
const hash=createHash('sha256');
for(const [name,bytes] of assets)hash.update(name).update('\0').update(bytes).update('\0');
const release=hash.digest('hex').slice(0,24);
await mkdir(out,{recursive:true});
for(const [name,bytes] of assets){const body=name==='sw.js'?bytes.toString('utf8').replace('__NAINOM_RELEASE__',release):bytes;await writeFile(resolve(out,name),body)}
await writeFile(resolve(out,'_headers'),'/sw.js\n  Cache-Control: no-cache, must-revalidate\n/index.html\n  Cache-Control: no-cache, must-revalidate\n/\n  Cache-Control: no-cache, must-revalidate\n');
console.log('Nainom release '+release+' → '+out);
