import {validateBackup} from './backup.mjs';
import {readAscension} from './ascension-data.mjs';
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
export const VAULT_FORMAT='nainom-carevault-v1';
const rounds=600000,max=3*1024*1024;
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const to64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
function from64(s,limit){if(typeof s!=='string'||s.length>Math.ceil(limit/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Invalid vault encoding');const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0));if(b.length>limit)throw Error('Vault too large');return b}
export function isVault(x){return plain(x)&&x.format===VAULT_FORMAT}
export function validateWorkspace(x){return plain(x)&&validateBackup({meds:x.meds,logs:x.logs,notes:x.notes})&&!!readAscension(x.ascension)}
async function derive(pass,salt,crypto){if(typeof pass!=='string'||pass.length<12||pass.length>128||!crypto?.subtle)throw Error('Encryption unavailable or invalid passphrase');const material=await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:rounds,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function parts(blob){if(!isVault(blob)||blob.iterations!==rounds)throw Error('Unsupported vault');const salt=from64(blob.salt,16),iv=from64(blob.iv,12),data=from64(blob.data,max+16);if(salt.length!==16||iv.length!==12||data.length<16)throw Error('Invalid vault');return {salt,iv,data}}
const aad=salt=>encoder.encode(VAULT_FORMAT+':'+to64(salt));
async function unseal(blob,key,crypto){const {salt,iv,data}=parts(blob);const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(salt)},key,data);const state=JSON.parse(decoder.decode(bytes));if(!validateWorkspace(state))throw Error('Invalid workspace');return state}
export async function sealVault(state,session,crypto=globalThis.crypto){if(!validateWorkspace(state)||!session?.key||typeof session.salt!=='string')throw Error('Invalid workspace');const salt=from64(session.salt,16);if(salt.length!==16)throw Error('Invalid salt');const payload=encoder.encode(JSON.stringify(state));if(payload.length>max)throw Error('Workspace exceeds vault size');const iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(salt)},session.key,payload);return {format:VAULT_FORMAT,iterations:rounds,salt:session.salt,iv:to64(iv),data:to64(new Uint8Array(data))}}
export async function createVault(state,pass,crypto=globalThis.crypto){const salt=crypto.getRandomValues(new Uint8Array(16)),key=await derive(pass,salt,crypto),session={key,salt:to64(salt)};const envelope=await sealVault(state,session,crypto);const verified=await unseal(envelope,key,crypto);if(JSON.stringify(verified)!==JSON.stringify(state))throw Error('Verification failed');return {envelope,session}}
export async function unlockVault(envelope,pass,crypto=globalThis.crypto){const {salt}=parts(envelope),key=await derive(pass,salt,crypto),state=await unseal(envelope,key,crypto);return {state,session:{key,salt:to64(salt)}}}
