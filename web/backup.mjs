import {validate,validStock,dayNumber,doseTimes,scheduled} from './engine.mjs';
import {validateAscension,validPackageEntries} from './ascension-data.mjs';
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),rounds=600000,format='nainom-encrypted-v1',max=5*1024*1024;
const bytesTo64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
const from64=(s,limit)=>{if(typeof s!=='string'||s.length>Math.ceil(limit/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Invalid encoding');const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(b.length>limit)throw Error('Too large');return b};
export const RECORD_LIMITS=Object.freeze({meds:1000,logs:30000,notes:5000});
export function canAppendRecord(records,kind){if(!Object.hasOwn(RECORD_LIMITS,kind))return false;const collection=records?.[kind];const count=kind==='logs'?(collection&&typeof collection==='object'&&!Array.isArray(collection)?Object.keys(collection).length:Infinity):(Array.isArray(collection)?collection.length:Infinity);return count<RECORD_LIMITS[kind]}
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
const bounded=(s,n)=>typeof s==='string'&&s.length<=n;
const idOk=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(s);
const dayOk=s=>typeof s==='string'&&Number.isFinite(dayNumber(s));
export function validateBackup(d){if(!plain(d)||!['logs,meds,notes','ascension,logs,meds,notes'].includes(Object.keys(d).sort().join(','))||d.ascension!==undefined&&!validateAscension(d.ascension)||!Array.isArray(d.meds)||d.meds.length>RECORD_LIMITS.meds||!plain(d.logs)||Object.keys(d.logs).length>RECORD_LIMITS.logs||!Array.isArray(d.notes)||d.notes.length>RECORD_LIMITS.notes)return false;
 const ids=new Map();for(const m of d.meds){if(!plain(m)||!idOk(m.id)||ids.has(m.id)||!validate(m)||!bounded(m.notes??'',5000)||m.stock!=null&&!validStock(m.stock)||m.end!=null&&!dayOk(m.end)||m.group!=null&&!bounded(m.group,40)||m.lot!=null&&!bounded(m.lot,60)||m.packages!=null&&(!Number.isInteger(m.packages)||m.packages<0||m.packages>10000)||!validPackageEntries(m.packageEntries))return false;if(m.checks!==undefined){
  if(!Array.isArray(m.checks)||m.checks.length>1000)return false;
  const seen=new Set();
  for(const c of m.checks){
   if(!plain(c)||!dayOk(c.day)||!scheduled(m,c.day)||!doseTimes(m).includes(c.time)||!Number.isSafeInteger(c.at)||c.at<0)return false;
   const key=c.day+'|'+m.id+(c.time===m.time?'':'@'+c.time);
   if(seen.has(key)||d.logs[key])return false;
   seen.add(key);
  }
 }ids.set(m.id,m)}
 for(const [k,l] of Object.entries(d.logs)){if(!plain(l)||((l.stockUsed!==undefined||l.stockCountId!==undefined)&&(!idOk(l.stockCountId)||!Number.isInteger(l.stockUsed)||l.stockUsed<0||l.stockUsed>100000))||!dayOk(l.day)||!bounded(l.id,110)||k!==l.day+'|'+l.id||!ids.has(l.id.split('@')[0])||!bounded(l.name,80)||!bounded(l.dose,80)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(l.time)||!bounded(l.recorded,40)||!Number.isFinite(Date.parse(l.recorded))||l.takenAt!==undefined&&(typeof l.takenAt!=='string'||l.takenAt.length!==24||!Number.isFinite(Date.parse(l.takenAt))||new Date(l.takenAt).toISOString()!==l.takenAt))return false;const m=ids.get(l.id.split('@')[0]);const slots=doseTimes(m);const i=l.id===m.id?0:slots.findIndex((t,i)=>i>0&&l.id===m.id+'@'+t);if(i<0||slots[i]!==l.time||!scheduled(m,l.day))return false}
 const notes=new Set();for(const n of d.notes){if(!plain(n)||!idOk(n.id)||notes.has(n.id)||!dayOk(n.day)||!bounded(n.text,5000))return false;notes.add(n.id)}return true}
async function key(pass,salt,crypto){if(typeof pass!=='string'||pass.length<12||pass.length>128||!crypto?.subtle)throw Error('Passphrase or encryption unavailable');const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:rounds,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export async function encryptBackup(data,pass,crypto=globalThis.crypto){if(!validateBackup(data))throw Error('Invalid records');const payload=enc.encode(JSON.stringify(data));if(payload.length>max)throw Error('Too large');const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),secret=await key(pass,salt,crypto);const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(format)},secret,payload);return {format,iterations:rounds,salt:bytesTo64(salt),iv:bytesTo64(iv),data:bytesTo64(new Uint8Array(ct))}}
export async function decryptBackup(blob,pass,crypto=globalThis.crypto){if(!plain(blob)||blob.format!==format||blob.iterations!==rounds)throw Error('Unsupported backup');const salt=from64(blob.salt,16),iv=from64(blob.iv,12),data=from64(blob.data,max+16);if(salt.length!==16||iv.length!==12||data.length<16)throw Error('Invalid backup');const secret=await key(pass,salt,crypto);const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:enc.encode(format)},secret,data);const records=JSON.parse(dec.decode(raw));if(!validateBackup(records))throw Error('Invalid records');return records}
