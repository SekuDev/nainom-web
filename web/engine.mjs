export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dayNumber=s=>{if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith('0000-'))return NaN;const n=Date.parse(s+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n/86400000:NaN};
export const shift=(s,n)=>{const day=dayNumber(s)+n;if(!Number.isFinite(day)||!Number.isInteger(day))return '';const d=new Date(day*86400000);if(!Number.isFinite(d.getTime())||d.getUTCFullYear()<1||d.getUTCFullYear()>9999)return '';return d.toISOString().slice(0,10)};
export const logKey=(day,id)=>day+'|'+id;
export const scheduled=(m,day)=>{const delta=dayNumber(day)-dayNumber(m.start);return Number.isFinite(delta)&&delta>=0&&(!m.end||day<m.end)&&(!m.until||day<=m.until)&&(m.once===true?delta===0:Array.isArray(m.weekdays)?m.weekdays.includes(new Date(day+'T00:00:00Z').getUTCDay()):Number.isInteger(m.interval)&&m.interval>=1&&delta%m.interval===0)};
export const doseTimes=m=>[m.time,...(m.extraTimes||[])];
export const schedule=(meds,day)=>meds.filter(m=>scheduled(m,day)).flatMap(m=>doseTimes(m).map((time,i)=>({...m,time,id:i===0?m.id:m.id+'@'+time}))).sort((a,b)=>a.time.localeCompare(b.time));
export const hasScheduleRecords=(logs,id)=>Object.values(logs).some(l=>l?.id===id||typeof l?.id==='string'&&l.id.startsWith(id+'@'));
export function validate(m){return !!m&&typeof m.name==='string'&&m.name.trim().length>0&&m.name.length<=80&&typeof m.dose==='string'&&m.dose.trim().length>0&&m.dose.length<=80&&/^([01]\d|2[0-3]):[0-5]\d$/.test(m.time)&&Number.isFinite(dayNumber(m.start))&&Number.isInteger(m.interval)&&m.interval>=1&&m.interval<=90&&(m.once===undefined||typeof m.once==='boolean')&&(m.weekdays==null||Array.isArray(m.weekdays)&&m.weekdays.length>0&&m.weekdays.length<=7&&new Set(m.weekdays).size===m.weekdays.length&&m.weekdays.every(x=>Number.isInteger(x)&&x>=0&&x<=6))&&!(m.once&&m.weekdays!=null)&&(m.until==null||m.until===''||Number.isFinite(dayNumber(m.until))&&m.until>=m.start)&&(m.extraTimes==null||Array.isArray(m.extraTimes)&&m.extraTimes.length<=5&&m.extraTimes.every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t))&&new Set(doseTimes(m)).size===doseTimes(m).length)}
export function progressForSlots(slots,logs,day){let taken=0;for(const m of slots)if(logs[logKey(day,m.id)])taken++;return {total:slots.length,taken,pending:slots.length-taken,percent:slots.length?Math.round(taken/slots.length*100):null}}
export function progress(meds,logs,day){return progressForSlots(schedule(meds,day),logs,day)}
export function recordedDays(logs){const days=new Set();for(const key of Object.keys(logs)){const i=key.indexOf('|');if(i===10)days.add(key.slice(0,i))}return days}

export function validStock(s){return !!s&&(s.perDose===undefined||Number.isInteger(s.perDose)&&s.perDose>=0&&s.perDose<=100000)&&(s.countId===undefined||typeof s.countId==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(s.countId))&&[s.remaining,s.threshold].every(n=>Number.isInteger(n)&&n>=0&&n<=100000)&&['refill','expiry'].every(k=>s[k]==null||s[k]===''||typeof s[k]==='string'&&Number.isFinite(dayNumber(s[k])))}
// Follow schedule edits only within this medicine's chain. Stock moves to the new version.
export function trackedStock(meds,slotId){
 let med=meds.find(m=>m.id===slotId.split('@')[0]);
 const visited=new Set();
 while(med&&!visited.has(med.id)){
  if(validStock(med.stock))return med.stock;
  visited.add(med.id);
  med=meds.find(m=>m.previousId===med.id);
 }
 return null;
}

// Keep the exact change with its dose. A new physical count supersedes prior adjustments.
export function doseStockDelta(stock,log,undo,today){
 if(!validStock(stock)||!log||!Number.isFinite(dayNumber(log.day))||
    !Number.isFinite(dayNumber(today))||log.day>today)return null;
 if(undo){
  if(!log.stockCountId||log.stockCountId!==stock.countId||!Number.isInteger(log.stockUsed)||
     log.stockUsed<=0||log.stockUsed>100000-stock.remaining)return null;
  return log.stockUsed;
 }
 if(log.stockCountId||stock.perDose===0)return null;
 return -Math.min(stock.remaining,stock.perDose??1);
}
export function adjustDoseStock(stock,log,undo,today,newId){
 const delta=doseStockDelta(stock,log,undo,today);
 if(delta===null)return null;
 if(undo){
  // Consume this adjustment only once, even if a stale callback runs again.
  delete log.stockUsed;
  delete log.stockCountId;
 }else{
  stock.countId??=newId();
  log.stockCountId=stock.countId;
  log.stockUsed=Math.abs(delta);
 }
 stock.remaining+=delta;
 return stock.remaining;
}

export function stockLevel(s){return !validStock(s)?'unknown':s.remaining===0?'empty':s.remaining<=s.threshold?'low':'ok'}
export function weeklyRecords(meds,logs,end){return Array.from({length:7},(_,i)=>{const day=shift(end,i-6);return {day,...progress(meds,logs,day)}})}

export function repeatLabel(m){return m.once?'One time':Array.isArray(m.weekdays)?[...m.weekdays].sort((a,b)=>a-b).map(d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]).join(', '):m.interval===1?'Daily':'Every '+m.interval+' days'}
export function upcomingDates(m,from,limit=3){if(!validate(m)||!Number.isFinite(dayNumber(from)))return [];const dates=[];const first=m.start>from?m.start:from;for(let i=0;i<Math.min(1080,Math.max(98,90*Math.min(12,Math.max(1,limit))))&&dates.length<limit;i++){const d=shift(first,i);if(!d)break;if(scheduled(m,d))dates.push(d)}return dates}
export function stockDates(s,today){if(!validStock(s)||!Number.isFinite(dayNumber(today)))return [];const result=[];if(s.refill){const n=dayNumber(s.refill)-dayNumber(today);result.push({kind:'refill',date:s.refill,status:n<0?'past':n===0?'today':n<=7?'soon':'planned'})}if(s.expiry){const n=dayNumber(s.expiry)-dayNumber(today);result.push({kind:'expiry',date:s.expiry,status:n<0?'past':n===0?'today':n<=30?'soon':'planned'})}return result}

export function rollDate(selected,previousToday,currentToday){return selected===previousToday?currentToday:selected}

export function scheduleEnded(m,day){return !!(m.end&&m.end<=day||m.until&&m.until<day||m.once&&m.start<day)}
export function supplyOverview(meds,today){return meds.filter(m=>!scheduleEnded(m,today)).flatMap(m=>stockDates(m.stock,today).filter(d=>d.status!=='planned').map(d=>({...d,name:m.name,id:m.id}))).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,8)}
