import {dayKey,shift,scheduled,logKey,doseTimes,validStock,scheduleEnded} from './engine.mjs';
import {inRange} from './calendar.mjs';

export function reviewWeek(state,end){
 const days=Array.from({length:7},(_,i)=>shift(end,i-6)).filter(inRange)
  .map(day=>({day,entries:[],logged:0,flagged:0}));
 for(const m of state.meds){
  const times=doseTimes(m), flags=new Map(m.checks?.map(c=>[c.day+'|'+c.time,c]));
  for(const d of days){
   if(!scheduled(m,d.day))continue;
   times.forEach((time,i)=>{
    const id=i?m.id+'@'+time:m.id, log=state.logs[logKey(d.day,id)], flag=flags.get(d.day+'|'+time);
    const status=log?'Logged':flag?'Unsure':'Unlogged';
    d.entries.push({id,name:m.name,dose:m.dose,time,log,flag,status});
    if(log)d.logged++;else if(flag)d.flagged++;
   });
  }
 }
 for(const d of days)d.entries.sort((a,b)=>a.time.localeCompare(b.time)||a.name.localeCompare(b.name));
 return days;
}

// A what-if inventory calculation. Count all remaining scheduled slots, including
// unresolved ones, without inferring intake or changing records.
export function supplyPlan(state,start,span){
 if(!inRange(start)||![7,14,30].includes(span))return [];
 const days=Array.from({length:span},(_,i)=>shift(start,i)).filter(inRange);
 const previous=new Map(state.meds.map(m=>[m.id,m]));
 const rows=[];
 for(const m of state.meds){
  if(scheduleEnded(m,start))continue;
  // A recorded schedule edit moves the count to the new version.
  if(!m.stock&&m.end&&state.meds.some(n=>n.previousId===m.id))continue;
  const stock=validStock(m.stock)?m.stock:null, per=stock?(stock.perDose??1):null;
  const row={m,stock,per,slots:0,flags:0,units:null,shortfall:0,firstGap:'',lowOn:'',byDay:[]};
  let version=m;
  const chain=[],seen=new Set();
  while(version&&!seen.has(version.id)){
   seen.add(version.id);chain.push(version);
   version=previous.get(version.previousId);
  }
  for(const day of days){
   const current=chain.find(v=>scheduled(v,day));
   if(!current)continue;
   let count=0;
   doseTimes(current).forEach((time,i)=>{
    if(state.logs[logKey(day,i?current.id+'@'+time:current.id)])return;
    if(current.checks?.some(c=>c.day===day&&c.time===time))row.flags++;
    count++;
   });
   if(!count)continue;
   row.slots+=count;
   row.byDay.push({day,count});
   if(!per)continue;
   row.units=row.slots*per;
   row.shortfall=Math.max(0,row.units-stock.remaining);
   if(!row.lowOn&&stock.remaining-row.units<=stock.threshold)row.lowOn=day;
   if(!row.firstGap&&row.shortfall)row.firstGap=day;
  }
  if(per&&!row.slots)row.units=0;
  rows.push(row);
 }
 return rows.sort((a,b)=>(a.firstGap||'z').localeCompare(b.firstGap||'z')||a.m.name.localeCompare(b.m.name));
}

const qty=(n,unit,plural=unit+'s')=>n+' '+(n===1?unit:plural);
const stamp=value=>new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const label=day=>new Date(day+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
const el=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e};
const action=(title,fn,cls='')=>{const b=el('button',cls,title);b.type='button';b.onclick=fn;return b};
export function setupReview({getState,canUse,visitSlot,openStock,timeText,change}){
 const $=s=>document.querySelector(s), sheet=$('#reviewSheet'), list=$('#reviewList'), intro=$('#reviewIntro');
 const query=$('#reviewQuery'), options=$('#reviewOptions'), more=$('#reviewMore'), confirm=$('#reviewConfirm');
 let mode,days,index,span,filter,rows,limit,now;
 function start(tab){
  if(!canUse())return;
  now=dayKey();mode=tab;span=7;filter='All';query.value='';limit=16;
  days=reviewWeek(getState(),now);index=days.length-1;
  confirm.checked=getState().confirmDoses===true;
  render();
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
 }
 confirm.onchange=()=>{
  if(!canUse()){confirm.checked=getState().confirmDoses===true;return}
  getState().confirmDoses=confirm.checked;change(confirm.checked?'Confirmation on':'Confirmation off');
 };
 document.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>start(b.dataset.review));
 sheet.onclose=()=>{if(sheet.open)return;list.replaceChildren();intro.replaceChildren();query.value='';days=rows=null};
 $('#reviewAlerts').onclick=()=>{sheet.close()};
 function render(){
  const supply=mode==='supply';
  for(const b of sheet.querySelectorAll('[data-review]'))b.setAttribute('aria-pressed',String(b.dataset.review===mode));
  intro.replaceChildren();options.replaceChildren();
  if(supply){
   rows=supplyPlan(getState(),now,span);
   const excluded=rows.filter(r=>!r.per).length;
   intro.append(el('strong','','Projected shortfalls · '+rows.filter(r=>r.shortfall).length),
    el('p','',label(now)+' – '+label(shift(now,span-1))+' · Counts all unlogged slots, including unsure entries. Excludes refills and expiry. Verify on hand.'+(excluded?' No estimate for '+qty(excluded,'schedule')+'.':'')));
  }else{
   const d=days[index];
   intro.append(el('strong','',label(d.day)+' · '+d.logged+' of '+d.entries.length+' logged'),
    el('p','',d.flagged+' unsure · '+(d.entries.length-d.logged-d.flagged)+' unlogged. A blank entry does not confirm a missed dose.'));
   const graph=el('div','review-days');
   days.forEach((item,i)=>{
    const b=action('',()=>{index=i;limit=16;render();intro.querySelector('[aria-pressed=true]').focus({preventScroll:true})});
    b.setAttribute('aria-label',item.day+', '+item.logged+' logged of '+item.entries.length+', '+item.flagged+' unsure');
    b.setAttribute('aria-pressed',String(i===index));
    const bar=el('span','review-bar');
    for(const [kind,n] of [['logged',item.logged],['unsure',item.flagged]]){
     const mark=el('i',kind);mark.style.height=100*n/(item.entries.length||1)+'%';bar.append(mark);
    }
    b.append(el('small','',new Date(item.day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})),bar,el('b','',String(+item.day.slice(-2))));
    graph.append(b);
   });
   intro.append(graph,el('small','','Mint · logged     Amber · unsure'));
  }
  for(const value of supply?[7,14,30]:['All','Unsure','Unlogged','Logged']){
   const b=action(supply?value+' days':value,()=>{
    if(supply)span=value;else filter=value;
    limit=16;render();options.querySelector('[aria-pressed=true]').focus({preventScroll:true});
   });
   b.setAttribute('aria-pressed',String(value===(supply?span:filter)));options.append(b);
  }
  results();
 }
 function results(){
  const q=query.value.toLowerCase().trim(),supply=mode==='supply';
  const selected=supply?rows.filter(r=>r.m.name.toLowerCase().includes(q)):
   days[index].entries.filter(e=>(filter==='All'||filter===e.status)&&e.name.toLowerCase().includes(q));
  list.replaceChildren();
  $('#reviewCount').textContent=selected.length?(supply?qty(selected.length,'schedule'):qty(selected.length,'entry','entries')):'Nothing matches this view.';
  for(const r of selected.slice(0,limit)){
   const card=el('article','review-item');
   if(supply){
    const {m,stock,per,units,slots,firstGap,lowOn}=r;
    card.append(el('strong','',m.name),el('small','',m.dose+' · '+qty(slots,'unlogged slot')+(r.flags?' · '+r.flags+' unsure':'')));
    card.append(el('p','',!stock?'Stock not tracked':!per?stock.remaining+' left · Manual tracking':
     stock.remaining+' on hand · '+qty(units,'unit')+' planned at '+per+' per slot'));
    if(per){
     const meter=el('div','review-meter'),fill=el('i');fill.style.width=(units?Math.min(100,100*stock.remaining/units):100)+'%';meter.append(fill);card.append(meter);
     if(firstGap)card.append(el('b','review-warn',qty(r.shortfall,'unit')+' short over this period · First gap '+label(firstGap)));
     else if(stock.remaining<=stock.threshold||lowOn)card.append(el('b','review-warn',stock.remaining<=stock.threshold?'Already at or below stock alert':'Stock alert projected '+label(lowOn)));
     else card.append(el('small','',qty(stock.remaining-units,'unit')+' projected left'));
    }
    if(stock?.expiry)card.append(el('small','','Expiry · '+stock.expiry));
    if(stock?.refill)card.append(el('small','','Refill · '+stock.refill));
    if(r.byDay.length){
     const detail=el('details');detail.append(el('summary','','Daily breakdown'));
     for(const {day,count} of r.byDay)detail.append(el('small','',label(day)+' · '+qty(count,'slot')+(per?' · '+qty(count*per,'unit'):'')));
     card.append(detail);
    }
    card.append(action(stock?'Update stock':'Track stock',()=>{if(canUse()){sheet.close();openStock(m.id)}}));
   }else{
    const day=days[index].day;
    card.append(el('b',r.flag?'review-warn':'',timeText(r.time)+' · '+r.status),el('strong','',r.name),el('small','',r.dose));
    if(r.flag)card.append(el('small','','Flagged '+stamp(r.flag.at)));
    if(r.log){
     card.append(el('small','','Logged '+stamp(r.log.recorded)),el('small','',r.log.takenAt?'Reported intake '+stamp(r.log.takenAt):'Actual intake time unknown'),
      el('small','',r.log.stockUsed===undefined?'No stock deduction recorded':'Stock deducted · '+qty(r.log.stockUsed,'unit')));
    }
    card.append(action('View in schedule',()=>{if(canUse()){sheet.close();visitSlot(day,r.id)}}));
   }
   list.append(card);
  }
  more.hidden=selected.length<=limit;
 }
 query.oninput=()=>{limit=16;results()};
 more.onclick=()=>{const old=limit;limit+=16;results();list.children[old]?.querySelector('button').focus()};
}
