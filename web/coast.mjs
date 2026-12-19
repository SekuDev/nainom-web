// UI only. Mutations still pass through the same vault-aware save path in app.js.
import {dayKey,shift,dayNumber,schedule,logKey} from './engine.mjs';
import {dayWindow,supplyDates,countedSupply,coastAt} from './week.mjs';
import {inRange,firstDay,lastDay} from './calendar.mjs';
import {animateSafe} from './motion.mjs';

const $=selector=>document.querySelector(selector);
const all=selector=>Array.from(document.querySelectorAll(selector));
function el(tag,cls,text) {
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text!==undefined)node.textContent=text;
  return node;
}
function action(label,fn,cls='') {
  const b=el('button',cls,label);b.type='button';
  b.addEventListener('click',fn);return b;
}
const fmt=(day,options={month:'short',day:'numeric'})=>new Date(day+'T12:00:00').toLocaleDateString(undefined,options);
const qty=(count,item)=>count+' '+item+(count===1?'':'s');
const period=(from,to)=>fmt(from,{month:'short',day:'numeric',...(from.slice(0,4)!==to.slice(0,4)?{year:'numeric'}:{})})+' – '+fmt(to,{month:'short',day:'numeric',year:'numeric'});
const svgName={
  lens:'camera',planner:'calendar',health:'heart',family:'people',security:'shield',library:'books',
  ascHealth:'heart',ascFamily:'people',ascPlanner:'calendar',ascLibrary:'books',ascHelp:'kap',ascPrintReport:'print'
};
function stamp(node,which) {
  if (!node||!which||node.dataset.stamp===which)return;
  node.dataset.stamp=which;
  node.replaceChildren(el('i','sculpt '+which));
  node.setAttribute('aria-hidden','true');
}
export function journalWeek(state,end,visit,clock) {
  const days=dayWindow(state,shift(end,-6)),total=days.reduce((n,d)=>n+d.total,0);
  const taken=days.reduce((n,d)=>n+d.taken,0),notes=days.reduce((n,d)=>n+d.notes,0);
  $('#rangeTitle').textContent=end===dayKey()?'Last 7 days':'Earlier week';
  $('#rangeDates').textContent=period(days[0].day,end);
  $('#journalCount').textContent=notes||taken?qty(notes,'note')+' · '+qty(taken,'dose record'):'No notes or doses recorded';
  $('.journal-week').dataset.empty=String(!total);
  $('#weekRatio').textContent=total?taken+'/'+total:'';
  $('#weekSummary').textContent=total?taken+' of '+total+' scheduled doses marked taken. A blank record does not prove a missed dose.':'No doses scheduled. Select a date to open its schedule.';
  $('#weekOlder').disabled=dayNumber(end)-dayNumber(firstDay)<13;
  $('#weekCurrent').disabled=$('#weekNewer').disabled=end>=dayKey();
  $('#weekOlder').closest('.week-shift').classList.toggle('at-latest',end>=dayKey());
  $('#weekBars').replaceChildren(...days.map(d=>{
    const col=action('',()=>visit(d.day),'week-col');
    col.dataset.weekDate=d.day;
    const desc=d.day+', '+d.taken+' of '+d.total+' marked taken, '+qty(d.notes,'note');
    col.setAttribute('aria-label',desc+'. View schedule');
    if(d.day===dayKey())col.setAttribute('aria-current','date');
    col.title=desc+(d.first?', first time '+clock(d.first):'');
    const track=el('div','week-track'),fill=el('div','week-fill');
    fill.style.height=(d.total?100*d.taken/d.total:0)+'%';
    track.append(fill);track.setAttribute('aria-hidden','true');
    const top=el('small','week-total',d.total?d.taken+'/'+d.total:'');
    col.append(top,track,el('small','week-day',fmt(d.day,{weekday:'short'})),el('b','week-number',Number(d.day.slice(-2))));
    if(d.notes)col.classList.add('has-note');
    return col;
  }));
}

export function setupCoast({getState,getDate,visit,canUse,timeText,openSupplyEditor,openPackages}) {
  let weekStart,stockPeriod,stockLimit,activeDay;
  const week=$('#weekSheet'),stock=$('#stockSheet'),how=$('#howSheet');
  const inspect=day=>{
    if(!canUse())return;
    const state=getState(),list=el('div','day-inspection');
    const slots=schedule(state.meds,day.day);
    const rows=slots.map(slot=>({label:slot.name,kind:state.logs[logKey(day.day,slot.id)]?'Marked taken':'Scheduled',time:slot.time}));
    for(const e of day.events)rows.push({label:[e.name,e.label].filter(Boolean).join(' · '),kind:e.kind,time:e.time||''});
    rows.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
    if(!rows.length)list.append(el('p','scope-line','No schedules or plans for this date.'));
    for(const r of rows.slice(0,12)){
      const item=el('div','plan-entry');
      item.append(el('small','',r.time?timeText(r.time):r.kind),el('span','',r.label+(r.time?' · '+r.kind:'')));list.append(item);
    }
    if(rows.length>12)list.append(el('p','scope-line','First 12 of '+rows.length+' entries shown. See the full schedule and care planner for details.'));
    list.append(action('Open '+fmt(day.day),()=>{week.close();visit(day.day)},'primary'));
    return list;
  };
  function paintWeek(){
    const days=dayWindow(getState(),weekStart);
    const count=days.reduce((n,d)=>n+d.total,0),events=days.reduce((n,d)=>n+d.events.length,0);
    $('#weekWindow').textContent=period(weekStart,days.at(-1).day);
    $('#weekWindowCount').textContent=qty(count,'scheduled dose')+' · '+qty(events,'care date');
    $('#planPrev').disabled=weekStart<=firstDay;
    $('#planNext').disabled=days.at(-1).day>=lastDay;
    $('#planNow').disabled=weekStart===dayKey();
    $('#weekRows').replaceChildren(...days.map(d=>{
      const item=el('details','plan-day'),head=el('summary');
      const title=el('span','plan-date');
      title.append(el('small','',fmt(d.day,{weekday:'short'})),el('b','',Number(d.day.slice(-2))));
      const info=el('span','plan-copy'),meta=[d.first?'From '+timeText(d.first):'',d.events.length?qty(d.events.length,'care date'):'',d.notes?qty(d.notes,'note'):''].filter(Boolean);
      info.append(el('strong','',d.total?qty(d.total,'scheduled dose'):'No scheduled doses'));
      if(meta.length)info.append(el('small','',meta.join(' · ')));
      head.append(title,info);item.append(head);
      if(d.day===dayKey())item.classList.add('is-today');
      item.addEventListener('toggle',()=>{
        item.querySelector('.day-inspection')?.remove();
        if(!item.open||!week.open||!canUse())return;
        if(activeDay&&activeDay!==item)activeDay.open=false;
        activeDay=item;
        const body=inspect(d);if(body)item.append(body);
      });
      return item;
    }));
  }
  $('#openWeek').addEventListener('click',()=>{
    if(!canUse())return;
    weekStart=getDate();paintWeek();week.showModal();week.scrollTop=0;
  });
  for(const [id,n] of [['planPrev',-7],['planNext',7],['planNow',0]])$('#'+id).addEventListener('click',()=>{
    const next=n?shift(weekStart,n):dayKey();
    weekStart=inRange(next)?next:n<0?firstDay:lastDay;paintWeek();
  });
  $('#planDetails').addEventListener('click',()=>{week.close();$('#ascBrief').click()});
  week.addEventListener('close',()=>{if(!week.open){activeDay=null;$('#weekRows').replaceChildren()}});
  function showStock(){
    const today=dayKey(),meds=getState().meds;
    const items=supplyDates(meds,today,stockPeriod),stats=countedSupply(meds,today);
    $('#trackedCount').textContent=stats.tracked+' of '+stats.active+' schedules track stock';
    $('#stockShort').textContent=stats.low+' low or empty · '+qty(items.length,'supply date');
    $('#lowView').disabled=!stats.low;
    for(const b of all('[data-span]'))b.setAttribute('aria-pressed',String(Number(b.dataset.span)===stockPeriod));
    $('#stockRows').replaceChildren(...items.slice(0,stockLimit).map(item=>{
      const b=action('',()=>{
        if(!canUse())return;
        stock.close();
        if(item.kind==='Package expiry')openPackages(item.id);else openSupplyEditor(item.id);
      },'stock-date-action');
      const text=el('span');
      text.append(el('strong','',item.name),el('small','',[item.kind,item.label].filter(Boolean).join(' · ')));
      const when=el('span','stock-when');
      when.append(el('strong','',fmt(item.day,{day:'numeric',month:'short',year:'numeric'})),el('small','',item.offset<0?'Date passed':!item.offset?'Today':'In '+qty(item.offset,'day')));
      if(item.offset<=0)b.classList.add('past');
      b.append(text,when);return b;
    }));
    if(!items.length)$('#stockRows').append(el('p','scope-line','No dates in this view. Add dates under Track stock or Packages in My medicines.'));
    $('#stockMore').hidden=items.length<=stockLimit;
  }
  $('#openSupply').addEventListener('click',()=>{
    if(!canUse())return;
    stockPeriod=30;stockLimit=24;showStock();stock.showModal();stock.scrollTop=0;
  });
  for(const b of all('[data-span]'))b.addEventListener('click',()=>{stockPeriod=Number(b.dataset.span);stockLimit=24;showStock()});
  $('#stockMore').addEventListener('click',()=>{stockLimit+=24;showStock()});
  $('#lowView').addEventListener('click',()=>{
    stock.close();$('#elyClearCabinet').click();$('[data-cabinet-filter=low]').click();
    $('[data-cabinet-filter=low]').focus();
  });
  stock.addEventListener('close',()=>{if(!stock.open)$('#stockRows').replaceChildren()});

  const guides={
    today:[['calendar','See seven days','Expand a day for times, plans and supply dates. Opening a date leaves records unchanged.','#openWeek'],['case','Try a schedule','Enter a sample name, time and repeat pattern. Review the dates before saving.','#today [data-do=add]'],['shield','Check a combination','Only some ingredients are covered. No alert does not mean safe.','#today [data-smart-combo]']],
    cabinet:[['case','Add a medicine','Use fictional details. A saved schedule can have several times.','#cabinet [data-do=add]'],['calendar','Review supply dates','Choose a date to update that stock or package. Counts are entered by hand.','#openSupply'],['shield','Check a combination','Read the limits of the check and any warnings.','#smartSafetyReview>button']],
    records:[['journal','Write a note','Pick a date, write a sample note and save. You can edit it again under Notes.','#records [data-do=note]'],['heart','Open health journal','Review measurements by unit and keep separate care notes.','[data-asc-open=ascHealth]'],['print','Preview a summary','Choose a period and sections before printing.','#ascPrintReport']],
    explore:[['books','Saved guides','Use the bookmark next to a name to keep it here for offline reading.','#pinnedGuide'],['camera','Open Medicine Lens','Inspect a package and confirm the printed name before searching.','#openLens'],['kap','Prepare questions','Choose questions to take to a pharmacist or clinician.','#openQuestions']],
    settings:[['gear','Personalize Today','Preview scenes, select shortcuts and apply your choices.','#settings [data-asc-open=ascCustomize]'],['shield','Back up records','Create an encrypted copy and keep the passphrase somewhere safe.','#openBackup'],['calendar','Find app updates','Look for the Updates row and choose Check.','[data-apex-settings="5"]']]
  };
  $('#pageHelp').addEventListener('click',()=>{
    const route=document.body.dataset.route;
    $('#howTitle').textContent=$('#title').textContent+' guide';
    $('#howContent').replaceChildren(...guides[route].map(([art,title,body,target])=>{
      const btn=action('',()=>{
        how.close();
        if(route==='settings'&&$('#findSettings').value){$('#findSettings').value='';$('#findSettings').dispatchEvent(new Event('input'))}
        const control=$(target);if(control){control.click();if(target==='#pinnedGuide'){control.focus();control.scrollIntoView({block:'center'})}}
      },'help-path');
      const copy=el('span');
      copy.append(el('strong','',title),el('small','',body));
      const picture=el('i','sculpt '+art);picture.setAttribute('aria-hidden','true');btn.append(picture,copy);return btn;
    }));
    how.showModal();
  });
  for(const id of ['stylePreview','sceneButton'])$('#'+id).addEventListener('click',()=>$('#settings [data-asc-open=ascCustomize]').click());
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.repeat||e.altKey||e.shiftKey||!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='k'||!canUse()||document.querySelector('dialog[open]')||!$('#appIntro').hidden)return;
    e.preventDefault();$('#apexGlobalSearch').click();
  });

  function daylight(){
    const now=new Date(),hour=now.getHours(),coast=coastAt(hour);
    if(document.body.dataset.sun!==coast)document.body.dataset.sun=coast;
    const greeting=hour<12?'Good morning.':hour<18?'Good afternoon.':'Good evening.';
    if($('#ascGreeting').textContent!==greeting)$('#ascGreeting').textContent=greeting;
  }
  daylight();
  setInterval(()=>{if(!document.hidden)daylight()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)daylight()});
  for(const b of all('.asc-care-hub button'))stamp(b.querySelector('.hub-icon'),svgName[b.dataset.ascOpen||b.id]);
  for(const b of all('[data-apex-settings]'))b.addEventListener('click',()=>{
    const section=all('#settings .setting-group')[Number(b.dataset.apexSettings)];
    section.tabIndex=-1;section.focus({preventScroll:true});
    section.scrollIntoView({block:'start',behavior:'instant'});
    animateSafe(section.querySelector('h2'),[{translate:'0 4px'},{translate:'0 0'}],{duration:260,easing:'ease-out'});
  });
  function refresh(){
    const route=document.body.dataset.route;
    $('#pageHelp').setAttribute('aria-label','How to use '+$('#title').textContent);
    if(route==='today'){
      for(const b of all('#ascQuick [data-tool]'))stamp(b.querySelector('.asc-tool-icon'),svgName[b.dataset.tool]);
      $('.asc-toolhead').hidden=$('#ascQuick').hidden;
    }
    if(route==='settings'){
      const label=all('#sceneChoices input').find(input=>input.value===document.body.dataset.scene)?.closest('label').textContent;
      $('#styleName').textContent=document.body.dataset.scene==='lake'?'Day to night':label?.trim()||'Personalize';
    }
    if(route==='cabinet'){
      const meds=getState().meds;
      const count=supplyDates(meds,dayKey(),30).length;
      $('#supplyShort').textContent=count?qty(count,'date')+' to review':'Review stock and package dates';
    }
  }
  refresh();return refresh;
}
