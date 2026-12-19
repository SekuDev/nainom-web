// Read-only projections of the existing local calendar. No adherence scores,
// dose suggestions, stock estimates, or inferred dates.
import {dayNumber,shift,scheduled,doseTimes,logKey,scheduleEnded,stockLevel} from './engine.mjs';
import {inRange,lastDay} from './calendar.mjs';

export const scenes = Object.freeze(['lake','sunrise','lagoon','sunset','moon','dots','glass','water','plain','pearl','flora','aurora']);
export function coastAt(hour) {
  if (hour >= 5 && hour < 10) return 'sunrise';
  if (hour >= 10 && hour < 16) return 'lagoon';
  if (hour >= 16 && hour < 18) return 'sunset';
  return 'moon';
}

export function supplyDates(meds, from, span = 30) {
  if (!inRange(from) || ![7,30,90].includes(span)) return [];
  const items = [], last = shift(from, span-1);
  for (const m of meds) {
    if (scheduleEnded(m,from)) continue;
    const add = (day,kind,label='') => {
      if (!Number.isFinite(dayNumber(day)) || day>last) return;
      items.push({id:m.id, name:m.name, kind, day, label, offset:dayNumber(day)-dayNumber(from)});
    };
    add(m.stock?.refill,'Refill');
    add(m.stock?.expiry,'Expiry');
    for (const pkg of m.packageEntries||[]) add(pkg.expiry,'Package expiry',pkg.label);
  }
  return items.sort((a,b)=>a.day.localeCompare(b.day)||a.name.localeCompare(b.name));
}

export function countedSupply(meds,now) {
  const counts={active:0,tracked:0,low:0};
  for(const m of meds){
    if(scheduleEnded(m,now))continue;
    counts.active++;
    const level=stockLevel(m.stock);
    if (level!=='unknown')counts.tracked++;
    if(level==='low'||level==='empty')counts.low++;
  }
  return counts;
}

// Seven bounded summaries even with thousands of records. The detail view
// only builds the expanded day's list and never writes a record.
export function dayWindow(state,start) {
  if (!inRange(start)) return [];
  const days = new Map();
  for(let i=0;i<7;i++) {
    const day=shift(start,i);
    if (day>lastDay) break;
    days.set(day,{day,total:0,taken:0,notes:0,first:'',events:[]});
  }
  for(const m of state.meds) {
    const times=doseTimes(m);
    for(const d of days.values()) {
      if(!scheduled(m,d.day))continue;
      times.forEach((time,i)=>{
        d.total++;
        if(!d.first||time<d.first)d.first=time;
        if (state.logs[logKey(d.day,i?m.id+'@'+time:m.id)])d.taken++;
      });
    }
  }
  for (const n of state.notes) {
    const d=days.get(n.day);
    if (d)d.notes++;
  }
  const add=(day,meta)=>days.get(day)?.events.push(meta);
  for(const a of state.ascension.appointments)if (!a.done)add(a.day,{kind:'Appointment',name:a.title,time:a.time});
  for(const p of state.ascension.profiles)for(const task of p.tasks)if(!task.done)add(task.day,{kind:'Task',name:task.title,label:p.name});
  for(const item of supplyDates(state.meds,start,7))add(item.day,item);
  return [...days.values()];
}
export function validPins(names){
  return names===undefined || (Array.isArray(names)&&names.length<=100&&
    new Set(names).size===names.length&&names.every(n=>typeof n==='string'&&/^[A-Za-z][A-Za-z -]{0,79}$/.test(n)));
}
