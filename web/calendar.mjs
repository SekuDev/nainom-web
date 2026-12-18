// Dates are local calendar keys. UTC is only used for arithmetic, never to
// convert a user's midnight or a recorded time between time zones.
import {dayKey, dayNumber, shift, scheduled, doseTimes, logKey} from './engine.mjs';

export const firstDay = '1900-01-01', lastDay = '2199-12-31';
export function inRange(key) {
  return Number.isFinite(dayNumber(key)) && key >= firstDay && key <= lastDay;
}
export function monthStep(key, step) {
  if (!inRange(key) || !Number.isInteger(step)) return null;
  const d = new Date(key + 'T00:00:00Z');
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth()+step+1, 0));
  if (!Number.isFinite(last.getTime())) return null;
  last.setUTCDate(Math.min(last.getUTCDate(), d.getUTCDate()));
  const result = last.toISOString().slice(0,10);
  return inRange(result) ? result : null;
}

// Keep just two numbers per day. No sorting or copies of the medicine objects.
export function monthDays(key, meds, logs) {
  if (!inRange(key)) return [];
  const month = key.slice(0,7), days = [];
  for (let date=month+'-01'; date.startsWith(month); date=shift(date,1)) {
    let total=0, taken=0;
    for (const m of meds) {
      if (!scheduled(m,date)) continue;
      const times=doseTimes(m);
      total+=times.length;
      times.forEach((time,i)=>{
        if (logs[logKey(date,i ? m.id+'@'+time : m.id)]) taken++;
      });
    }
    days.push({date,total,taken});
  }
  return days;
}

const formatted=(date,opts)=>new Date(date+'T12:00:00').toLocaleDateString(undefined,opts);
export function setupCalendar({getDate,getState,visit}) {
  const $=id=>document.getElementById(id);
  const sheet=$('monthSheet'), days=$('monthDays'), title=$('monthHeading');
  const back=$('monthBack'), next=$('monthNext'), view=$('monthView');
  let selected, data=[];
  function select(key,focus=false) {
    if (!inRange(key)) return;
    const newMonth=!data.length || selected.slice(0,7)!==key.slice(0,7);
    selected=key;
    if (newMonth) {
      const {meds,logs}=getState();
      data=monthDays(key,meds,logs);
      title.textContent=formatted(key,{year:'numeric',month:'long'});
      const fragment=document.createDocumentFragment();
      const now=dayKey();
      for (const {date,total,taken} of data) {
        const day=document.createElement('button');
        day.type='button';
        day.dataset.key=date;
        day.className='month-date';
        day.dataset.mark=taken?'record':total?'plan':'empty';
        day.textContent=Number(date.slice(-2));
        day.setAttribute('aria-label',formatted(date,{dateStyle:'full'})+
          (total?', '+total+' scheduled, '+taken+' marked taken':', no doses scheduled'));
        if (date===now) day.setAttribute('aria-current','date');
        if (date===data[0].date) day.style.gridColumnStart=1+new Date(date+'T00:00:00Z').getUTCDay();
        fragment.append(day);
      }
      days.replaceChildren(fragment);
    }
    back.disabled=!monthStep(key,-1);
    next.disabled=!monthStep(key,1);
    for (const day of days.children) {
      const chosen=day.dataset.key===key;
      day.tabIndex=chosen?0:-1;
      day.setAttribute('aria-pressed',String(chosen));
      if (chosen && focus) day.focus({preventScroll:true});
    }
    const {total,taken}=data[Number(key.slice(-2))-1];
    $('monthDate').textContent=formatted(key,{weekday:'long',month:'short',day:'numeric'});
    $('monthCount').textContent=total?total+' scheduled · '+taken+' marked taken':'No doses scheduled';
    view.textContent='View '+formatted(key,{month:'short',day:'numeric'});
  }
  for (const button of document.querySelectorAll('[data-month-open]')) {
    button.addEventListener('click',()=>{
      if (sheet.open || document.body.dataset.vaultLocked==='true') return;
      const key=button.closest('#records')?dayKey():getDate();
      select(inRange(key)?key:dayKey());
      sheet.showModal();
      days.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    });
  }
  days.addEventListener('click',e=>{
    const day=e.target.closest('.month-date');
    if (day) select(day.dataset.key);
  });
  days.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
    let target=delta?shift(selected,delta):null;
    if (e.key==='PageUp' || e.key==='PageDown') target=monthStep(selected,e.key==='PageUp'?-1:1);
    if (e.key==='Home') target=data[0].date;
    if (e.key==='End') target=data.at(-1).date;
    if (target) {e.preventDefault();select(target,true)}
  });
  back.addEventListener('click',()=>select(monthStep(selected,-1)));
  next.addEventListener('click',()=>select(monthStep(selected,1)));
  $('monthToday').addEventListener('click',()=>select(dayKey(),true));
  view.addEventListener('click',()=>{const key=selected;sheet.close();visit(key)});
  sheet.addEventListener('close',()=>{
    data=[];days.replaceChildren();$('monthCount').textContent='';
  });
}
