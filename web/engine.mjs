export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dayNumber=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n/86400000:NaN};
export const shift=(s,n)=>new Date((dayNumber(s)+n)*86400000).toISOString().slice(0,10);
export const logKey=(day,id)=>day+'|'+id;
export const scheduled=(m,day)=>{const delta=dayNumber(day)-dayNumber(m.start);return Number.isInteger(m.interval)&&m.interval>=1&&delta>=0&&delta%m.interval===0&&(!m.end||day<m.end)};
export const schedule=(meds,day)=>meds.filter(m=>scheduled(m,day)).sort((a,b)=>a.time.localeCompare(b.time));
export function validate(m){return typeof m.name==='string'&&m.name.trim().length>0&&m.name.length<=80&&typeof m.dose==='string'&&m.dose.trim().length>0&&m.dose.length<=80&&/^([01]\d|2[0-3]):[0-5]\d$/.test(m.time)&&Number.isFinite(dayNumber(m.start))&&[1,2,3,7].includes(m.interval)}
export function progress(meds,logs,day){const total=schedule(meds,day);const taken=total.filter(m=>!!logs[logKey(day,m.id)]).length;return {total:total.length,taken,pending:total.length-taken,percent:total.length?Math.round(taken/total.length*100):null}}

export function validStock(s){return !!s&&[s.remaining,s.threshold].every(n=>Number.isInteger(n)&&n>=0&&n<=100000)}
export function stockLevel(s){return !validStock(s)?'unknown':s.remaining===0?'empty':s.remaining<=s.threshold?'low':'ok'}
export function weeklyRecords(meds,logs,end){return Array.from({length:7},(_,i)=>{const day=shift(end,i-6);return {day,...progress(meds,logs,day)}})}
