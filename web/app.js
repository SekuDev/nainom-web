import {setupReview} from './review.mjs';
import {setupAlerts} from './reminders.mjs';
import {setupCoast,journalWeek} from './coast.mjs';
import {setupCalendar,inRange} from './calendar.mjs';
import {alignLens,initLens,createSensory} from './feedback.mjs';
import {motionAllowed,animateSafe,routeMotion,feedbackMotion,initVisualMotion,cancelVisualMotion,FLOW_TIMING} from './motion.mjs';
import {doseStockDelta,trackedStock,adjustDoseStock,dayKey,shift,logKey,schedule,validate,progress,validStock,stockLevel,weeklyRecords,repeatLabel,upcomingDates,stockDates,rollDate,dayNumber,doseTimes,hasScheduleRecords,supplyOverview,scheduleEnded,progressForSlots,recordedDays} from './engine.mjs';
import {encryptBackup,decryptBackup,validateBackup,canAppendRecord} from './backup.mjs';
import {isVault,createVault,unlockVault,sealVault} from './vault.mjs';
import {freshAscension,readAscension,validPackageEntries,cabinetMatches,validateSafetyProfile} from './ascension-data.mjs';
import {initAscension} from './ascension.mjs';
let refreshCoast=null, guideUI=null, journalOffset=0;
let ascensionUI=null,medicineIntelligence=null;const localMetrics={lastRenderMs:null,renderCount:0};
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const STORE='nainom.web.sample.v1',fresh=()=>({meds:[],logs:{},notes:[],theme:'day',motion:'on',glass:'on',sound:'off',haptics:'off',reading:'normal',ascension:freshAscension()});
let observedToday=dayKey(),nextDoseGuardUntil=0;let state=fresh(),date=observedToday,active='today',filter='all',cabinetFilter='active',cabinetLimit=24,toastTimer,installEvent;
let savedSnapshot=null,storageIssue='',vaultEnvelope=null,vaultSession=null,vaultBusy=false,pendingWrites=0,writeQueue=Promise.resolve(),lastActivity=Date.now();
try{savedSnapshot=localStorage.getItem(STORE);if(savedSnapshot!==null){const s=JSON.parse(savedSnapshot);if(isVault(s)){vaultEnvelope=s;document.body.dataset.vaultLocked='true'}else{if(!s||!validateBackup({meds:s.meds,logs:s.logs,notes:s.notes}))throw Error('Stored records could not be read');const extension=readAscension(s.ascension);if(!extension)throw Error('Invalid care workspace');state={...fresh(),...s,ascension:extension}}}}catch{storageIssue='unreadable'}
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
function notify(msg){$('#toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',3500)}
let storageUnsaved=false,storageRetryBusy=false,clearBusy=false;
function paintStorageStatus(){const panel=$('#storageNotice');panel.hidden=!storageIssue&&!storageUnsaved;$('#storageMessage').textContent=storageIssue==='conflict'?'Records changed in another window. Reload to see the saved version. Unsaved changes in this window are not merged.':storageIssue==='unreadable'?'Saved records could not be read. Existing data has not been erased. Do not add or delete records in this window.':'Changes could not be saved. Keep this window open, free some storage and try again.';panel.dataset.issue=storageIssue||'write';$('#storageTitle').textContent=storageIssue==='conflict'?'Records changed in another window':storageIssue==='unreadable'?'Saved records need recovery':'Changes not saved';$('#retryStorage').hidden=storageIssue==='conflict'||storageIssue==='unreadable';$('#retryStorage').disabled=storageRetryBusy}
function commitRaw(raw){if(storageIssue==='unreadable'||storageIssue==='conflict')return false;try{if(localStorage.getItem(STORE)!==savedSnapshot){storageIssue='conflict';return false}localStorage.setItem(STORE,raw);savedSnapshot=raw;storageIssue='';return true}catch{storageIssue='write';return false}}
function writeState(next){if(storageIssue==='unreadable'||storageIssue==='conflict'||vaultBusy||vaultEnvelope&&!vaultSession)return false;if(!vaultEnvelope)return commitRaw(JSON.stringify(next));
 const snapshot=JSON.stringify(next),session=vaultSession;pendingWrites++;paintVaultSave();const task=writeQueue.then(async()=>{if(storageIssue==='conflict'||storageIssue==='unreadable'||!vaultSession||vaultSession!==session)return false;try{const encrypted=await sealVault(JSON.parse(snapshot),session);if(!commitRaw(JSON.stringify(encrypted)))return false;vaultEnvelope=encrypted;return true}catch{storageIssue='write';return false}});writeQueue=task.then(()=>{},()=>{});return task.finally(()=>{pendingWrites--;paintVaultSave()})}
function finishSave(ok){storageUnsaved=!ok;paintStorageStatus();paintVaultSave();if(!ok)notify('Changes not saved. Check the storage notice.');return ok}
function save(){const result=writeState(state);return typeof result==='boolean'?finishSave(result):result.then(finishSave,()=>finishSave(false))}
$('#retryStorage').addEventListener('click',async()=>{if(storageRetryBusy||pendingWrites||vaultBusy||storageIssue==='conflict'||storageIssue==='unreadable')return;storageRetryBusy=true;paintStorageStatus();try{if(await save())notify('Changes saved')}finally{storageRetryBusy=false;paintStorageStatus()}});
$('#reloadStorage').addEventListener('click',()=>{if(pendingWrites||vaultBusy||backupBusy||storageRetryBusy||clearBusy){notify('Finish saving first.');return}if(storageUnsaved&&!confirm('Reload the saved records? Unsaved changes in this window will be lost.'))return;location.reload()});
window.addEventListener('storage',event=>{if((event.key===STORE||event.key===null)&&storageIssue!=='unreadable'){try{if(localStorage.getItem(STORE)!==savedSnapshot){storageIssue='conflict';paintStorageStatus()}}catch{storageIssue='write';paintStorageStatus()}}});
paintStorageStatus();
function change(msg){const saved=save();render();const confirmed=ok=>{if(ok&&msg){notify(msg);document.dispatchEvent(new CustomEvent('nainom:confirm'))}};if(typeof saved==='boolean')confirmed(saved);else saved.then(confirmed)}
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function showCareConfirm({title,subject,body,cancel='Cancel',accept='Confirm',run,stockPreview=''}){const d=$('#careConfirm');if(d.open)return;
 const choice=$('#lateStockChoice'),deduct=$('#lateStockDeduct');
 choice.hidden=!stockPreview;
 deduct.checked=!!stockPreview;
 $('#lateStockPreview').textContent=stockPreview;
 $('#careConfirmTitle').textContent=title;$('#careConfirmSubject').textContent=subject;$('#careConfirmBody').textContent=body;$('#careConfirmCancel').textContent=cancel;$('#careConfirmAccept').textContent=accept;let action=run;const yes=$('#careConfirmAccept');yes.onclick=()=>{const fn=action;action=null;const adjust=!stockPreview||deduct.checked;d.close();if(fn)fn(adjust)};$('#careConfirmCancel').onclick=()=>{action=null;d.close()};d.onclose=()=>{if(!d.open){action=null;yes.onclick=null;choice.hidden=true;$('#lateStockPreview').textContent='';$('#careConfirmSubject').textContent='';$('#careConfirmBody').textContent=''}};d.oncancel=()=>{action=null;yes.onclick=null};d.showModal();$('#careConfirmCancel').focus({preventScroll:true})}
function mayChangeCare(){return !clearBusy&&!vaultBusy&&!backupBusy&&!storageIssue&&!(vaultEnvelope&&!vaultSession)}
function mayDeleteSchedule(m){return !!m&&!m.checks?.length&&!hasScheduleRecords(state.logs,m.id)&&!m.previousId&&!state.meds.some(x=>x.previousId===m.id)}
function button(label,action,id){const b=node('button','',label);b.type='button';b.dataset.do=action;if(id)b.dataset.id=id;return b}
function empty(el,t){el.append(node('div','empty',t))}
const tabs=[['today','Today','Today','M12 3v2 M12 19v2 M3 12h2 M19 12h2 M12 7a5 5 0 1 0 .01 0 M12 9v3l2 2'],['cabinet','Medicines','My medicines','M4.6 11.4 11.4 4.6a5.66 5.66 0 0 1 8 8l-6.8 6.8a5.66 5.66 0 0 1-8-8zM8 8l8 8'],['records','Journal','Journal','M6 3h11a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 19q0-2 2-2h13M8 8h7M8 12h5'],['explore','Explore','Explore','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z'],['settings','Settings','Settings','M4 7h3m4 0h9M4 17h9m4 0h3M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0']];
function icon(path){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);p.setAttribute('d',path);svg.append(p);return svg}
document.querySelectorAll('[data-nainom-picker]').forEach(select=>{try{enhancePicker(select)}catch(err){console.warn('Picker enhancement unavailable',err?.name);select.hidden=false;const ui=select.parentElement.querySelector('.nainom-picker');if(ui)ui.hidden=true}});
for(const id of ['#side','#dock']){for(const [key,label,,path] of tabs){const b=node('button','nav');b.type='button';b.dataset.nav=key;b.append(icon(path),node('span','',label));$(id).append(b)}}
// Route changes are synchronous at commit. Only direct tab intent gets a brief exit.
let routeAnimation=[],routeExit=null,routeTimer=0,pendingRoute=null;
function cancelRouteIntent(){clearTimeout(routeTimer);routeTimer=0;pendingRoute=null;routeExit?.cancel();routeExit=null;document.body.removeAttribute('data-route-pending')}
function go(id,{scroll=true,animate=true}={}){
 cancelRouteIntent();for(const animation of routeAnimation)animation.cancel();routeAnimation=[];
 document.body.classList.remove('launch-arrived');
 if(!tabs.some(t=>t[0]===id))id='today';
 const previousView=active,previousFocus=document.activeElement,focusWasInView=!!previousFocus?.closest('.view');active=id;document.body.dataset.route=id;if(id==='records'&&previousView!==id){resetJournalLimits();journalOffset=0};if(id==='cabinet'&&previousView!==id)cabinetLimit=24;
 const target=document.getElementById(id);
 for(const view of $$('.view'))view.hidden=view!==target;
 for(const b of $$('.nav')){const on=b.dataset.nav===id;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 alignLens($('#dock'));
 const routeTitle=tabs.find(t=>t[0]===id)[2];$('#title').textContent=routeTitle;if(previousView!==id)$('#elyRouteStatus').textContent=routeTitle;
 render();if(scroll){try{window.scrollTo({top:0,left:0,behavior:'instant'})}catch{window.scrollTo(0,0)}}
 if(previousView!==id&&focusWasInView&&!document.querySelector('dialog[open]'))$('#title').focus({preventScroll:true});
 if(previousView!==id&&animate&&motionAllowed())routeAnimation=routeMotion(target,$('#title'));
 document.dispatchEvent(new CustomEvent('nainom:routechange',{detail:{id}}));
}
function navigate(id,{transition=false}={}){
 if(!tabs.some(t=>t[0]===id))id='today';
 if(id===active){cancelRouteIntent();return}
 const commit=()=>{if(location.hash!=='#'+id){try{history.pushState(null,'','#'+id)}catch{location.hash=id}}go(id)};
 if(!transition||!motionAllowed()||document.querySelector('dialog[open]')){commit();return}
 if(pendingRoute===id)return;
 cancelRouteIntent();for(const animation of routeAnimation)animation.cancel();routeAnimation=[];
 pendingRoute=id;document.body.dataset.routePending=id;
 routeExit=animateSafe(document.getElementById(active),[{opacity:1,transform:'translate3d(0,0,0)'},{opacity:1,transform:'translate3d(0,-2px,0)'}],{duration:FLOW_TIMING.exit,easing:'cubic-bezier(.42,0,.75,1)',fill:'forwards'});
 if(!routeExit){commit();return}
 routeTimer=setTimeout(()=>{if(pendingRoute===id)commit()},FLOW_TIMING.exit)
}
window.addEventListener('hashchange',()=>{const id=location.hash.slice(1)||'today';if(id!==active||pendingRoute)go(id)});
window.addEventListener('popstate',()=>{const id=location.hash.slice(1)||'today';if(id!==active||pendingRoute)go(id)});
$('.brand')?.addEventListener('click',e=>{e.preventDefault();navigate('today',{transition:true})});
$('.ely-skip').addEventListener('click',e=>{e.preventDefault();cancelRouteIntent();$('#mainContent').focus({preventScroll:true});$('#mainContent').scrollIntoView({block:'start',behavior:'instant'})});
 // A tap on existing content cancels an uncommitted tab intent, never delaying a record or form.
document.addEventListener('pointerdown',e=>{if(pendingRoute&&!e.target.closest?.('.nav'))cancelRouteIntent()},{capture:true,passive:true});
document.addEventListener('focusin',e=>{if(pendingRoute&&!e.target.closest?.('.nav'))cancelRouteIntent()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){const pending=pendingRoute;if(pending)navigate(pending);for(const animation of routeAnimation)animation.cancel();routeAnimation=[];cancelVisualMotion()}});
window.addEventListener('resize',()=>{for(const animation of routeAnimation)animation.cancel();routeAnimation=[]},{passive:true});

let themeFrame=0;
function appearance(){document.body.dataset.reading=state.reading==='large'?'large':'normal';$$('[data-reading]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.reading===document.body.dataset.reading)));for(const k of ['sound','haptics'])for(const b of $$('button[data-'+k+']'))b.setAttribute('aria-pressed',String(b.dataset[k]===(state[k]==='on'?'on':'off')));const nextTheme=state.theme==='night'?'night':'day';if(document.body.dataset.theme!==nextTheme){document.body.classList.add('theme-changing');document.body.dataset.theme=nextTheme;cancelAnimationFrame(themeFrame);themeFrame=requestAnimationFrame(()=>{themeFrame=requestAnimationFrame(()=>document.body.classList.remove('theme-changing'))})}document.body.dataset.motion=state.motion==='off'?'off':'on';document.body.dataset.glass=state.glass==='off'?'off':'on';document.querySelector('meta[name=theme-color]').content=state.theme==='night'?'#101727':'#f0f2f8';$$('button[data-glass]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.glass===document.body.dataset.glass)));$$('button[data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===state.theme)));$$('button[data-motion]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.motion===state.motion)))}
function render(){const started=performance.now(),now=dayKey();date=rollDate(date,observedToday,now);observedToday=now;appearance();$('#date').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});$('#theme').setAttribute('aria-label',state.theme==='night'?'Switch to light mode':'Switch to dark mode');if(active==='today')today();else if(active==='cabinet')cabinet();else if(active==='records')records();ascensionUI?.render();medicineIntelligence?.refresh();refreshCoast?.();if(active==='explore')guideUI?.refreshPins();localMetrics.lastRenderMs=performance.now()-started;localMetrics.renderCount++}
const timeText=t=>{const[h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM')};
const journalPageSize=40;let journalLimits={logs:journalPageSize,notes:journalPageSize};
const resetJournalLimits=()=>{journalLimits={logs:journalPageSize,notes:journalPageSize}};
function visitDate(key) {
 if(!inRange(key))return;
 date=key;filter='all';
 $('#scheduleTools').hidden=true;
 $('#openScheduleTools').setAttribute('aria-expanded','false');
 if(active!=='today')navigate('today');
 else today();
 $('#title').focus({preventScroll:true});
 window.scrollTo({top:0,behavior:'instant'});
}
setupCalendar({getDate:()=>date,getState:()=>state,visit:visitDate});
const needsCheck=(slot,day)=>slot.checks?.find(c=>c.day===day&&c.time===slot.time);
const matchName=name=>name.trim().toLowerCase().replace(/\s+/g,' ');
const checkAdvice='Check with a pharmacist or prescriber before taking more. If an extra dose is possible, contact a poison center or emergency service now.';
function lastRecords(){
 const records=new Map();
 for(const log of Object.values(state.logs)){
  const key=matchName(log.name),old=records.get(key);
  if(!old||Date.parse(log.recorded)>Date.parse(old.recorded))records.set(key,log);
 }
 return records;
}
function lastText(log){
 if(!log)return 'No matching entry on this device. A missing record cannot confirm a missed dose.';
 const stamp=new Date(log.recorded).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
 return 'Last entry for this name · Scheduled '+log.day+' at '+timeText(log.time)+'. Logged '+stamp+'. '+(log.takenAt?'Reported intake '+new Date(log.takenAt).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})+'.':'Actual intake time unknown.');
}
function visitSlot(day,id){
 visitDate(day);
 const target=$$('#today [data-do="take"]').find(x=>x.dataset.id===id&&!x.disabled);
 if(target){
  target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'instant'});
 }
}
function showChecks(){
 const panel=$('#doseChecks'),items=[];
 for(const m of state.meds)for(const c of m.checks||[])items.push({m,c});
 panel.replaceChildren();panel.hidden=!items.length;
 if(!items.length)return;
 panel.append(node('strong','','Needs review · '+items.length),node('p','',checkAdvice));
 const options=button('Phone reminders');delete options.dataset.do;options.dataset.ascOpen='ascReminder';panel.append(options);
 for(const {m,c} of items.sort((a,b)=>a.c.at-b.c.at)){
  const b=node('button','',m.name+' · '+c.day+' · '+timeText(c.time)+' ›');
  b.type='button';
  b.onclick=()=>{
   visitSlot(c.day,m.time===c.time?m.id:m.id+'@'+c.time);
  };
  panel.append(b);
 }
}
function checkControls(el,slot,records){
 el.querySelector('.dose-check')?.remove();
 const day=date,flag=needsCheck(slot,day),row=node('div','dose-check');
 const last=records.get(matchName(slot.name));
 if(flag||last)row.append(node('small','',flag?'Unsure · Check before taking more.':lastText(last)));
 const b=node('button','',flag?'Clear flag':'I’m not sure');
 b.type='button';b.setAttribute('aria-label',b.textContent+' · '+slot.name+' · '+timeText(slot.time));
 b.onclick=()=>{
  const m=state.meds.find(x=>x.id===slot.id.split('@')[0]);
  if(!m||!mayChangeCare())return;
  showCareConfirm({title:flag?'Clear this alert?':'Unsure about this dose?',
   subject:slot.name+' · '+slot.dose+' · '+day+' · '+timeText(slot.time),
   body:lastText(last)+' '+checkAdvice+(flag?' Clear only after checking. This leaves the dose unlogged.':' This keeps the entry open without changing stock.'),
   accept:flag?'Clear after checking':'Flag for review',run:()=>{
    if(!mayChangeCare()||date!==day||day>dayKey()||!state.meds.includes(m)||state.logs[logKey(day,slot.id)]||needsCheck({...m,time:slot.time},day)!==flag)return;
    if(flag)m.checks=m.checks.filter(c=>c!==flag);
    else{
     if(m.checks?.length>=1000){notify('Review limit reached. This alert was not saved.');return}
     (m.checks??=[]).push({day,time:slot.time,at:Date.now()});
    }
    change(flag?'Flag cleared. Dose still unlogged.':'Flagged for review. Stock unchanged.');
   }});
 };
 row.append(b);el.append(row);
}
function handleDose(button,id){
 const day=date,openedOn=dayKey();
 if(day>openedOn||$('#careConfirm').open)return;
 const slot=schedule(state.meds,day).find(item=>item.id===id);
 if(!slot)return;
 const key=logKey(day,id),previous=state.logs[key];
 const subject=slot.name+' · '+slot.dose+' · '+timeText(slot.time)+' · '+day;
 const flag=needsCheck(slot,day);
 const unresolved=state.meds.find(m=>m.checks?.length&&matchName(m.name)===matchName(slot.name));
 const caution=unresolved?'A dose with this name needs review. '+checkAdvice+' '+lastText(lastRecords().get(matchName(slot.name)))+' ':'';
 const stock=trackedStock(state.meds,id),late=day<openedOn;
 const delta=doseStockDelta(stock,previous||{day},!!previous,openedOn);
 const before=stock?.remaining,countId=stock?.countId;
 function commit(adjust=true){
  const live=trackedStock(state.meds,id);
  if(dayKey()!==openedOn||live!==stock||live?.remaining!==before||live?.countId!==countId||
     doseStockDelta(live,previous||{day},!!previous,openedOn)!==delta){
   render();notify('The date or stock changed. Review the entry again.');return;
  }
  const current=schedule(state.meds,day).find(item=>item.id===id);
  if(!mayChangeCare()||state.logs[key]!==previous||date!==day||
     !current||current.name!==slot.name||current.dose!==slot.dose||current.time!==slot.time){
   notify('Check your schedule and storage before trying again.');return;
  }
  if(previous)delete state.logs[key];
  else{
   if(!canAppendRecord(state,'logs')){notify('Dose record limit reached. This dose was not recorded.');return}
   if(flag){
    const med=state.meds.find(m=>m.id===id.split('@')[0]);
    med.checks=med.checks.filter(c=>c!==flag);
   }
   state.logs[key]={day,id,name:slot.name,dose:slot.dose,time:slot.time,recorded:new Date().toISOString()};
   // The same button can immediately represent a different scheduled dose.
   if(button.id==='nextDoseMark')nextDoseGuardUntil=performance.now()+650;
  }
  const remaining=adjust?adjustDoseStock(stock,previous||state.logs[key],!!previous,openedOn,uid):null;
  change((previous?'Record undone':'Marked taken')+' · '+timeText(slot.time)+(remaining===null?(stock?' · Stock unchanged':''):' · '+remaining+' left'));
  feedbackMotion($('.day-metric'),previous?'undo':'confirm');
 }
 if(previous){
  showCareConfirm({title:'Undo dose record?',subject,body:'Only undo if you have not taken it and recorded it by mistake. If unsure, check with a pharmacist or prescriber before taking more. '+(delta===null?'Stock will not change.':'Stock will increase from '+before+' to '+(before+delta)+'.'),cancel:'Keep record',accept:'Confirm undo',run:commit});
  return;
 }
 const risk=reviewDose(slot.name,slot.dose,doseTimes(slot).length);
 const review=['exceeds','review'].includes(risk.level);
 if(late){
  const preview=delta<0?'Update stock from '+before+' to '+(before+delta):'';
  const stockNote=!stock?'No stock is tracked.':stock.perDose===0?'Manual stock will not change.':
   before<(stock.perDose??1)?'The recorded supply is too low for the full deduction. Check the actual count.':'';
  showCareConfirm({title:'Log a past dose?',subject,stockPreview:preview,
   body:caution+(review?risk.message+' ':'')+'Only log a dose you already took on this date. Do not take another dose based on a missing entry. '+stockNote,
   cancel:'Go back',accept:'Record already taken',run:commit});
  return;
 }
 const rapid=button.id==='nextDoseMark'&&performance.now()<nextDoseGuardUntil;
 if(unresolved||review||rapid||state.confirmDoses===true){
  showCareConfirm({title:unresolved?'Check before logging':review?'Review this dose record':rapid?'Record a different dose?':'Mark this dose taken?',subject,
   stockPreview:state.confirmDoses===true&&delta<0?'Update stock from '+before+' to '+(before+delta):'',
   body:caution+(review?risk.message:unresolved?'':rapid?'The previous tap moved to the next scheduled dose.':lastText(lastRecords().get(matchName(slot.name))))+' Only record a dose if you have already taken it. This record is not permission to take it.',
   cancel:'Go back',accept:'Record already taken',run:commit});
  return;
 }
 commit();
}
function doseStatus(slot,day){
 const taken=!!state.logs[logKey(day,slot.id)];
 return node('span','dose-status'+(taken?' recorded':''),timeText(slot.time)+(taken?' · ✓ Taken':needsCheck(slot,day)?' · Unsure':' · Unmarked'));
}
function today(){
 const current=date===dayKey();
 const heading=new Date(date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
 $('#pageHelp').setAttribute('aria-label','How to use '+(current?'Today':'Schedule'));$('#title').textContent=current?'Today':'Schedule';
 $('#date').textContent=heading;
 $('.home-summary').dataset.current=String(current);
 $('#scheduleHeading').textContent=current?'Schedule':new Date(date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
 $('#returnToday').hidden=date===dayKey();$('#jumpDate').value=date;$$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));const all=schedule(state.meds,date),p=progressForSlots(all,state.logs,date),days=recordedDays(state.logs);$('.home-summary').dataset.progress=p.total===0?'empty':p.pending===0?'complete':'active';$('#total').textContent=p.total;$('#taken').textContent=p.taken;$('#pending').textContent=p.pending;$('#ratio').textContent=p.percent===null?'—':p.percent+'%';$('#arcValue').style.transform='scaleX('+(p.total?p.taken/p.total:0)+')';$('#stageText').textContent=p.total?p.taken+' of '+p.total+' doses marked taken.':'No doses scheduled.';$('#selectedDay').setAttribute('aria-label',date===dayKey()?'Selected date: Today, '+date:'Selected date: '+date);$('#selectedDay').textContent=date===dayKey()?'Today':new Date(date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
$('#apexToday').disabled=date===dayKey();const week=$('#week'),weekFragment=document.createDocumentFragment();for(let i=-3;i<=3;i++){const d=shift(date,i),dt=new Date(d+'T12:00:00'),b=node('button','day'+(d===date?' selected':''));b.dataset.date=d;b.disabled=!inRange(d);b.setAttribute('aria-pressed',String(d===date));b.setAttribute('aria-label',d+(days.has(d)?', recorded activity':''));b.append(node('span','',dt.toLocaleDateString(undefined,{weekday:'short'})),node('b','',dt.getDate()),node('span','record-dot',days.has(d)?'●':''));weekFragment.append(b)}week.replaceChildren(weekFragment);
$('#logCaution').hidden=date>dayKey()||!p.pending||filter==='taken';
showChecks();const records=lastRecords();
 $('#reviewLaunch').hidden=!state.meds.length;
 const latest=Array.from(records.values()).sort((a,b)=>Date.parse(b.recorded)-Date.parse(a.recorded))[0];
 $('#reviewSummary').textContent=latest?'Last logged · '+latest.name+' · '+new Date(latest.recorded).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'7-day history, reminders and stock';
$('#nextDose .dose-check')?.remove();
const tl=$('#timeline'),timelineFragment=document.createDocumentFragment();const next=all.find(m=>!state.logs[logKey(date,m.id)]);const showNext=!!next&&date===dayKey()&&filter==='all';$('#nextDose').hidden=!showNext;$('#nextDoseMark').disabled=!showNext;if(!showNext){
 delete $('#nextDoseMark').dataset.id;
 $('#nextDoseMark').removeAttribute('aria-label');
 for(const field of ['#nextDoseName','#nextDoseTime','#nextDoseRisk'])$(field).textContent='';
}if(showNext){
 const flagged=needsCheck(next,date);
 $('#nextDoseMark').textContent=flagged?'Review':'Mark taken';
 $('#nextDose div small').textContent=flagged?'Needs review':'Not yet logged';
 checkControls($('#nextDose'),next,records);
 $('#nextDoseName').textContent=next.name;$('#nextDoseTime').textContent=timeText(next.time)+' · '+next.dose;$('#nextDoseMark').dataset.id=next.id;$('#nextDoseMark').setAttribute('aria-label',(flagged?'Review ':'Mark taken · ')+next.name+', scheduled for '+timeText(next.time));const warning=$('#nextDoseRisk');const risk=reviewUpcomingDose(next.name,next.dose,doseTimes(next).length,state.logs,state.ascension.safetyProfile);warning.hidden=!['exceeds','review'].includes(risk.level);warning.textContent=warning.hidden?'':risk.title+'. Check before taking.'}const meds=all.filter(m=>filter==='all'||(filter==='taken')===!!state.logs[logKey(date,m.id)]);if(!meds.length){const box=node('div','empty schedule-empty');box.setAttribute('role','group');box.setAttribute('aria-label',all.length?'No matching dose records':'No doses scheduled');const mark=node('span','empty-mark');mark.setAttribute('aria-hidden','true');mark.append(node('i','sculpt '+(all.length?'search':state.meds.length?'calendar':'kap')));const emptyCopy=node('div','dc21-empty-copy');emptyCopy.append(node('strong','',all.length?'No matching doses':state.meds.length?'Nothing scheduled':'Start a sample schedule'),node('p','',all.length?'Choose a different filter.':'An empty list does not mean you should stop or change treatment.'));if(current&&!state.meds.length&&!state.notes.length&&!Object.keys(state.logs).length){
 const sample=node('button','sample-start','Load three examples');
 sample.type='button';
 sample.addEventListener('click',()=>{document.querySelector('[data-do=seed]').click();if(state.meds.length)$('#scheduleHeading').focus({preventScroll:true})});
 emptyCopy.append(sample);
}
box.append(mark,emptyCopy);timelineFragment.append(box)}for(const m of meds){if(showNext&&m.id===next.id)continue;const done=!!state.logs[logKey(date,m.id)],el=node('article','dose'+(done?' done':'')),art=node('div','med-art');art.setAttribute('aria-hidden','true');art.append(medicineSymbol(m.name));const copy=node('div','dose-copy');copy.append(node('h3','',m.name),node('small','',timeText(m.time)+' · '+m.dose));if(done)copy.append(node('span','dose-status recorded','✓ Taken'));const b=button(done?'Undo':needsCheck(m,date)?'Review':'Mark taken','take',m.id);b.disabled=date>dayKey();b.setAttribute('aria-label',(done?'Undo recorded dose of ':'Record dose of ')+m.name+', scheduled for '+timeText(m.time));const risk=reviewDose(m.name,m.dose);if(['exceeds','review'].includes(risk.level))copy.append(node('small','dose-risk-label','Amount needs review'));el.append(art,copy,b);if(!done&&date<=dayKey())checkControls(el,m,records);timelineFragment.append(el)}tl.replaceChildren(timelineFragment);
renderSupply()}
function renderHeat(){const heat=$('#heat'),fragment=document.createDocumentFragment(),days=recordedDays(state.logs),now=dayKey();for(let i=-27;i<=0;i++){const d=shift(now,i),on=days.has(d),cell=node('button',on?'marked':'');cell.type='button';cell.title=d+(on?' · recorded':' · no record');cell.dataset.day=d;cell.setAttribute('aria-label',cell.title+'; view schedule');cell.textContent=String(Number(d.slice(-2)));cell.addEventListener('click',()=>visitDate(d));fragment.append(cell)}heat.replaceChildren(fragment)}
function medicineSymbol(name){const p=identifyMedicine(name),id=p?.id||'unknown';const categories={cetirizine:'allergy',loratadine:'allergy',montelukast:'allergy',amoxicillin:'infection',azithromycin:'infection',cephalexin:'infection',doxycycline:'infection',metronidazole:'infection',fluconazole:'infection',paracetamol:'pain',ibuprofen:'pain',naproxen:'pain',aspirin:'pain',amlodipine:'heart',losartan:'heart',atorvastatin:'heart',simvastatin:'heart',clopidogrel:'heart',warfarin:'heart',furosemide:'heart',spironolactone:'heart',acarbose:'metabolic',metformin:'metabolic',levothyroxine:'metabolic',iron:'supplement',omeprazole:'digestive',loperamide:'digestive'};const key=categories[id]||'general';const art=node('span','medicine-symbol');art.dataset.kind=key;art.setAttribute('aria-hidden','true');const paths={allergy:'M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3z M19 3v4 M17 5h4',infection:'M7 4h10v4H7z M8 8v2l-2 2v8h12v-8l-2-2V8 M9 15h6 M12 12v6',pain:'M6 9l3-3a5 5 0 0 1 7 7l-3 3a5 5 0 0 1-7-7z M8 7l9 9',heart:'M3 11h4l2-5 4 12 3-7h5 M4 19h16',metabolic:'M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12z M9 15h6 M12 12v6',supplement:'M12 3v18 M3 12h18 M6 6l12 12 M18 6L6 18',digestive:'M9 3v6c0 3 2 4 4 2s5-1 5 3c0 4-3 6-7 6H7v-3h4c2 0 3-1 3-2',general:'M8 3h8v4H8z M7 7h10l2 3v10H5V10z M9 14h6 M12 11v6'};art.append(icon(paths[key]));return art}
function cabinet(){
 const el=$('#cabinetList'),q=$('#search').value.trim().toLowerCase(),now=dayKey(),activeMeds=state.meds.filter(m=>!scheduleEnded(m,now));
 el.setAttribute('role','region');el.setAttribute('aria-label',cabinetFilter==='ended'?'Ended medicine schedules':cabinetFilter==='low'?'Low-stock medicine schedules':'Active medicine schedules');if(cabinetFilter==='ended'||cabinetFilter==='low')el.tabIndex=0;else el.removeAttribute('tabindex');
 const low=activeMeds.filter(m=>['low','empty'].includes(stockLevel(m.stock))).length;$('#cabinetSummary').textContent=activeMeds.length+' active schedule'+(activeMeds.length===1?'':'s')+(low?' · '+low+' low stock':'');
 const overview=$('#stockOverview');overview.hidden=low===0;overview.textContent=low?low+' medicine'+(low===1?' has':'s have')+' low or empty stock. Check your counted supply.':'';
 $$('[data-cabinet-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cabinetFilter===cabinetFilter)));
 const group=$('#ascGroupFilter').value;
 const sorted=$('#elyCabinetSort').value!=='original';
 $('#sortCabinet span').textContent=sorted?'Sorted':'Sort';
 $('#sortCabinet').classList.toggle('sorted',sorted);
 $('#quickReset').hidden=!group&&!sorted&&!q&&cabinetFilter==='active';
 const meds=cabinetMatches(state.meds.filter(m=>(!group||m.group===group)&&(cabinetFilter==='ended'?scheduleEnded(m,now):!scheduleEnded(m,now)&&(cabinetFilter!=='low'||['low','empty'].includes(stockLevel(m.stock))))),q,$('#elyCabinetSort').value);
 // The cabinet header already reports the full active count.
 $('.cabinet-result').hidden=$('#quickReset').hidden&&meds.length<=cabinetLimit;
 $('#apexCabinetCount').textContent=meds.length>cabinetLimit?'Showing '+cabinetLimit+' of '+meds.length+' schedules':meds.length+' '+(meds.length===1?'schedule':'schedules')+' in this view';$('#elyMoreCabinet').hidden=meds.length<=cabinetLimit;el.replaceChildren();if(!meds.length&&(state.meds.length||q||group||cabinetFilter!=='active')){const box=node('div','empty cabinet-empty'),art=node('div','cabinet-empty-art');art.replaceChildren(node('i','sculpt '+(q||group?'search':'case')));const title=q||group?'No matching medicines':cabinetFilter==='low'?'No low-stock medicines':cabinetFilter==='ended'?'No ended schedules':'Your cabinet is ready';const sub=q||group?'Try a different name or collection.':cabinetFilter==='low'?'Counted supply will appear here.':cabinetFilter==='ended'?'Ended schedules remain available here.':'Select Add to create a sample schedule.';box.append(art,node('strong','',title),node('p','',sub));el.append(box)}
 for(const m of meds.slice(0,cabinetLimit)){const card=node('article','panel medicine-card'),head=node('div','medicine-card-head'),art=node('div','medicine-card-art'),info=node('div','medicine-card-copy');art.append(medicineSymbol(m.name));const slots=schedule([m],now);
 info.append(node('p','micro',repeatLabel(m)),node('h3','',m.name),node('p','',slots.length?m.dose:m.dose+' · '+doseTimes(m).sort().map(timeText).join(', ')));
 head.append(art,info);const risk=date===dayKey()?reviewUpcomingDose(m.name,m.dose,doseTimes(m).length,state.logs,state.ascension.safetyProfile):reviewDose(m.name,m.dose,doseTimes(m).length);if(['exceeds','review'].includes(risk.level))info.append(node('small','dose-risk-label','Amount needs review'));card.append(head,node('p','medicine-date','From '+m.start+(m.end?' · Ends before '+m.end:m.until?' · Through '+m.until:'')));if(m.group||m.lot||m.packages!=null&&m.packages!=='')card.append(node('p','asc-meta',[m.group,m.lot?'Lot '+m.lot:'',m.packages!==''&&m.packages!=null?m.packages+' packages':''].filter(Boolean).join(' · ')));if(m.notes)card.append(node('p','',m.notes));
 if(slots.length){
  const status=node('div','today-doses');
  status.append(node('strong','','Today'),...slots.map(slot=>doseStatus(slot,now)));
  card.append(status);
 }
 const actions=node('div','actions');if(m.end||scheduleEnded(m,now))actions.append(node('small','','Schedule '+(scheduleEnded(m,now)?'ended':'is ending')+'. Past records remain available.'));else actions.append(button('Edit','edit',m.id),button('Duplicate','duplicate',m.id),button('End schedule','archive',m.id));
 if(!scheduleEnded(m,now)){const stock=node('div','stock-line');const level=stockLevel(m.stock);stock.dataset.level=level;const info=node('div');info.append(node('strong','',level==='unknown'?'Stock not tracked':m.stock.remaining+(m.stock.remaining===1?' unit remaining':' units remaining')));if(level!=='unknown')info.append(node('small','',level==='empty'?'Out of stock':level==='low'?'Low stock':'In stock'));if(level!=='unknown')info.append(node('small','',m.stock.perDose===0?'Manual count':'Subtract '+(m.stock.perDose??1)+(m.stock.perDose===1||m.stock.perDose==null?' unit':' units')+' per dose'));stock.append(info,button(level==='unknown'?'Track stock':'Update stock','stock',m.id));card.append(stock);const dates=stockDates(m.stock,now);if(dates.length){const details=node('div','stock-dates');for(const d of dates){const line=node('div','stock-date');line.dataset.status=d.status;line.append(node('span','',d.kind==='refill'?'Refill date':'Expiry date'),node('strong','',d.date),node('small','',d.status==='past'?'Date passed':d.status==='today'?'Today':d.status==='soon'?'Coming up':'Planned'));details.append(line)}card.append(details)}}
 if(!scheduleEnded(m,now))actions.append(button('Packages'+(m.packageEntries?.length?' ('+m.packageEntries.length+')':''),'packages',m.id));if(m.previousId)actions.append(button('Versions','versions',m.id));{const remove=button('Remove medicine','delete-med',m.id);remove.classList.add('care-danger-action');actions.append(remove)}card.append(actions);el.append(card)}
}
function records({summary=true}={}){
 if(summary){renderHeat();renderWeekly()}
 const h=$('#history'),n=$('#notes'),q=$('#journalQuery').value.trim().toLowerCase(),period=$('#journalPeriod').value,cutoff=period==='all'?'':shift(dayKey(),1-Number(period));
 const match=(day,text)=>day>=cutoff&&String(text).toLowerCase().includes(q);
 const logs=Object.values(state.logs).filter(l=>match(l.day,l.name+' '+l.dose)).sort((a,b)=>b.day.localeCompare(a.day)||b.recorded.localeCompare(a.recorded));
 const notes=state.notes.filter(item=>match(item.day,item.text)).reverse().sort((a,b)=>b.day.localeCompare(a.day));
 const historyFragment=document.createDocumentFragment(),noteFragment=document.createDocumentFragment();
 if(!logs.length)empty(historyFragment,'No matching dose records.');
 for(const l of logs.slice(0,journalLimits.logs)){const row=node('div','history'),copy=node('div');copy.append(node('strong','',l.name),node('div','',l.day+' · '+l.time+' · '+l.dose));copy.append(node('small','','Logged '+new Date(l.recorded).toLocaleString()+(l.takenAt?' · Reported intake '+new Date(l.takenAt).toLocaleString():'')));const timeEditor=node('details','history-intake');timeEditor.append(node('summary','',l.takenAt?'Actual intake time recorded':'Add actual intake time'));const label=node('label','','When was this dose actually taken?'),input=node('input');input.type='datetime-local';const localValue=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);input.max=localValue(new Date());input.value=l.takenAt?localValue(new Date(l.takenAt)):'';label.append(input);const set=node('button','','Save intake time');set.type='button';set.addEventListener('click',()=>{const k=logKey(l.day,l.id);if(!mayChangeCare()||state.logs[k]!==l){notify('Record changed. Check again.');return}const at=input.value?new Date(input.value):null;if(at&&(!Number.isFinite(at.getTime())||at.getTime()>Date.now())){notify('Enter an actual time that is not in the future.');return}if(at)l.takenAt=at.toISOString();else delete l.takenAt;change(at?'Intake time saved':'Intake time removed')});timeEditor.append(label,node('small','','Use only a time you know. Leave blank if uncertain; the scheduled and recorded times are not proof of intake.'),set);copy.append(timeEditor);row.append(copy,node('small','','Recorded'));historyFragment.append(row)}
 if(!notes.length)empty(noteFragment,'No matching notes.');
 for(const item of notes.slice(0,journalLimits.notes)){const row=node('div','history'),copy=node('div');copy.append(node('div','',item.text),node('small','',item.day));const actions=node('div','note-actions');const edit=button('Edit','edit-note',item.id);edit.addEventListener('click',()=>{if(mayChangeCare())openNote(item)});actions.append(edit,button('Delete','delete-note',item.id));row.append(copy,actions);noteFragment.append(row)}
 h.replaceChildren(historyFragment);n.replaceChildren(noteFragment);
 for(const [kind,items,buttonId,statusId] of [['logs',logs,'moreHistory','historyCount'],['notes',notes,'moreNotes','notesCount']]){
 const shown=Math.min(journalLimits[kind],items.length);$('#'+statusId).textContent=items.length?'Showing '+shown+' of '+items.length:'';$('#'+buttonId).hidden=shown>=items.length;
 }
}
function editor(id,origin){const f=$('#medForm');f.reset();f.elements.id.value='';f.elements.start.value=dayKey();f.elements.time.value='08:00';$('#extraTimeRows').replaceChildren();updateAddTime();$('#editorTitle').textContent='Add medicine';if(id){const m=state.meds.find(m=>m.id===id);if(!m||m.end||scheduleEnded(m,dayKey()))return;for(const k of ['id','name','dose','start','time','interval','notes','until','group','lot','packages'])f.elements[k].value=m[k]??'';f.elements.interval.value=m.once?'once':Array.isArray(m.weekdays)?'weekdays':[1,2,3,7,14].includes(m.interval)?String(m.interval):'custom';f.elements.customInterval.value=m.interval;for(const b of f.querySelectorAll('[name=weekday]'))b.checked=!!m.weekdays?.includes(Number(b.value));for(const time of m.extraTimes||[])addTimeRow(time);$('#editorTitle').textContent='Edit medicine'}refreshSchedulePreview();syncPicker(f.elements.interval,true);const dialog=$('#editor');dialog.showModal();medicineIntelligence?.refreshEditor();if(origin?.isConnected){const from=origin.getBoundingClientRect(),to=dialog.getBoundingClientRect();if(to.width&&to.height){const clamp=v=>Math.max(12,Math.min(88,v));dialog.style.transformOrigin=clamp((from.left+from.width/2-to.left)/to.width*100)+'% '+clamp((from.top+from.height/2-to.top)/to.height*100)+'%';dialog.dataset.ascMorph='true'}}else{delete dialog.dataset.ascMorph;dialog.style.transformOrigin=''}}
$('#medForm').addEventListener('submit',e=>{e.preventDefault();if(storageIssue==='unreadable'||storageIssue==='conflict'||vaultBusy||vaultEnvelope&&!vaultSession){notify('Resolve the storage notice before editing.');return}const m=Object.fromEntries(new FormData(e.target));m.name=m.name.trim();m.dose=m.dose.trim();m.notes=m.notes.trim();m.group=m.group.trim();m.lot=m.lot.trim();m.packages=m.packages===''?null:Number(m.packages);if(m.packages!==null&&(!Number.isInteger(m.packages)||m.packages<0||m.packages>10000)){notify('Check package count.');return}const mode=m.interval;delete m.weekday;m.extraTimes=[...e.target.querySelectorAll('[name=extraTime]')].map(el=>el.value);delete m.extraTime;m.until=m.until||null;m.once=mode==='once';m.weekdays=mode==='weekdays'?[...e.target.querySelectorAll('[name=weekday]:checked')].map(b=>Number(b.value)):null;m.interval=m.once||m.weekdays!==null?1:mode==='custom'?Number(m.customInterval):Number(mode);delete m.customInterval;if(!validate(m)){notify('Check the name, amount, dates and times. Each daily time must be unique.');return}const doseReview=medicineIntelligence?.reviewSchedule(m);if(doseReview&&['exceeds','review'].includes(doseReview.level)){medicineIntelligence.refreshDose();$('#smartDoseReview').scrollIntoView({block:'center',behavior:'instant'});notify('Check the amount and medicine strength before saving this sample schedule.');return}const old=state.meds.find(x=>x.id===m.id);if(old){if(old.end||scheduleEnded(old,dayKey()))return;if(old.checks?.length||hasScheduleRecords(state.logs,old.id)){if(!canAppendRecord(state,'meds')){notify('Schedule limit reached. Existing schedules and records are unchanged.');return}if(!confirm('Keep past records and apply the edited schedule from tomorrow or its later start date?'))return;const next=shift(dayKey(),1);m.start=[next,m.start].sort().at(-1);if(!validate(m)){notify('Last scheduled date must be on or after the new start date.');return}old.end=next;if(validStock(old.stock)){m.stock={...old.stock};delete old.stock}m.start=[old.end,m.start].sort().at(-1);if(old.packageEntries){m.packageEntries=old.packageEntries;delete old.packageEntries}m.previousId=old.id;m.id=uid();state.meds.push(m)}else Object.assign(old,m)}else{if(!canAppendRecord(state,'meds')){notify('Schedule limit reached. Existing schedules are unchanged.');return}m.id=uid();state.meds.push(m)}$('#editor').close();change('Schedule saved')});
let editingNote=null;
function openNote(item=null){
 const f=$('#noteForm');f.reset();editingNote=item;
 $('#noteDialogTitle').textContent=item?'Edit note':'Add note';
 f.elements.noteDay.max=dayKey();
 f.elements.noteDay.value=item?.day||(active==='today'&&date<=dayKey()?date:dayKey());
 f.elements.note.maxLength=Math.max(300,item?.text.length||0);
 f.elements.note.value=item?.text||'';
 f.elements.note.setCustomValidity('');
 $('#noteDialog').showModal();
}
$('#noteDialog').addEventListener('close',()=>{if(!$('#noteDialog').open){editingNote=null;$('#noteForm').reset()}});
for(const b of $$('[data-note-prompt]'))b.addEventListener('click',()=>{
 const field=$('#noteForm').elements.note,prefix=(field.value?'\n':'')+b.dataset.notePrompt;
 if(field.value.length+prefix.length<=field.maxLength){field.value+=prefix;field.setCustomValidity('')}
 field.focus();field.setSelectionRange(field.value.length,field.value.length);
});
$('#noteForm').elements.note.addEventListener('input',e=>e.target.setCustomValidity(''));
$('#noteForm').addEventListener('submit',e=>{
 e.preventDefault();
 if(!$('#noteDialog').open||!mayChangeCare()){notify('Resolve the storage notice before saving a note.');return}
 const {note,noteDay}=e.target.elements,day=noteDay.value,text=note.value.trim();
 if(!text){note.setCustomValidity('Write a note before saving.');note.reportValidity();return}
 if(!inRange(day)||day>dayKey()){notify('Choose today or an earlier date.');return}
 if(editingNote){
  if(!state.notes.includes(editingNote)){notify('This note changed. Reopen it and try again.');return}
  Object.assign(editingNote,{day,text});
 }else{
  if(!canAppendRecord(state,'notes')){notify('Journal limit reached. Your existing notes are unchanged.');return}
  state.notes.push({id:uid(),text,day});
 }
 $('#noteDialog').close();change(editingNote?'Note updated':'Note saved');
});
$('#sortCabinet').addEventListener('click',()=>{
 const options=$('#cabinetSortOptions');options.hidden=!options.hidden;
 $('#sortCabinet').setAttribute('aria-expanded',String(!options.hidden));
});
$('#quickReset').addEventListener('click',()=>{$('#elyClearCabinet').click();$('#search').focus()});
function filterCabinet(){cabinetLimit=24;cabinet()}
$('#search').addEventListener('input',filterCabinet);$('#elyCabinetSort').addEventListener('change',filterCabinet);$('#elyMoreCabinet').addEventListener('click',()=>{cabinetLimit+=24;cabinet()});$('#elyClearCabinet').addEventListener('click',()=>{$('#search').value='';$('#ascGroupFilter').value='';$('#elyCabinetSort').value='original';cabinetFilter='active';filterCabinet()});$('#jumpDate').addEventListener('change',e=>{if(Number.isFinite(dayNumber(e.target.value))&&e.target.value>='1900-01-01'&&e.target.value<='2199-12-31'){date=e.target.value;today()}else{e.target.value=date;notify('Choose a date from 1900 to 2199.')}});
$('#theme').addEventListener('click',()=>{state.theme=state.theme==='night'?'day':'night';change()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(['add','edit','duplicate','archive','delete-med','take','note','delete-note','seed','reset','packages','stock','versions'].includes(b.dataset.do)&&(storageIssue==='unreadable'||storageIssue==='conflict'||vaultBusy||vaultEnvelope&&!vaultSession)){notify('Resolve the storage notice or unlock the workspace first.');return}if(b.dataset.cabinetFilter){cabinetFilter=b.dataset.cabinetFilter;filterCabinet();return}if(b.dataset.filter){filter=b.dataset.filter;today();return}if(b.dataset.nav){navigate(b.dataset.nav,{transition:b.classList.contains('nav')});return}if(b.dataset.date){visitDate(b.dataset.date);return}if(b.dataset.theme){state.theme=b.dataset.theme;change();return}if(b.dataset.motion){state.motion=b.dataset.motion;if(state.motion==='off'){cancelRouteIntent();for(const animation of routeAnimation)animation.cancel();routeAnimation=[];cancelVisualMotion()}change();return}if(b.dataset.reading){state.reading=b.dataset.reading;change();return}if(b.dataset.glass){state.glass=b.dataset.glass;change();return}for(const k of ['sound','haptics'])if(b.dataset[k]){state[k]=b.dataset[k];change();return}const a=b.dataset.do,id=b.dataset.id;
if(a==='add')editor();else if(a==='edit')editor(id,b.closest('.medicine-card'));else if(a==='duplicate'){const m=state.meds.find(x=>x.id===id);if(!m)return;editor(id,b.closest('.medicine-card'));if($('#editor').open){$('#medForm').elements.id.value='';$('#editorTitle').textContent='Duplicate schedule';$('#medForm').elements.start.value=dayKey();$('#medForm').elements.until.value='';$('#medForm').elements.lot.value='';$('#medForm').elements.packages.value='';refreshSchedulePreview();medicineIntelligence?.refreshEditor();notify('Review all copied times and amounts before saving.')}}else if(a==='versions')ascensionUI?.showHistory(id);else if(a==='packages')openPackages(id);else if(a==='stock')openStock(id);else if(a==='close')$('#editor').close();else if(a==='close-note')$('#noteDialog').close();else if(a==='today'){date=dayKey();filter='all';today()}else if(a==='take')handleDose(b,id);else if(a==='delete-med'){const m=state.meds.find(x=>x.id===id);if(!m)return;if(!mayDeleteSchedule(m)){const canEnd=!m.end&&!scheduleEnded(m,dayKey());showCareConfirm({title:'Remove medicine?',subject:m.name,body:canEnd?'This schedule has dose records or linked versions. You can end it after today while preserving its history. If a dose was marked by mistake, correct that record first. This does not change prescribed treatment.':'This schedule has historical records or linked versions and is already ended or ending. Its history is preserved.',cancel:'Keep medicine',accept:canEnd?'End schedule':'Close',run:()=>{if(canEnd&&mayChangeCare()&&state.meds.includes(m)&&!m.end&&!scheduleEnded(m,dayKey())){m.end=shift(dayKey(),1);change('Schedule ends after today')}}});return}showCareConfirm({title:'Delete medicine?',subject:m.name,body:'Remove this mistaken schedule and its attached package and stock details from this device? This cannot be undone. Schedules with dose records or linked versions cannot be deleted; end those schedules instead. This does not change prescribed treatment.',cancel:'Keep medicine',accept:'Delete medicine',run:()=>{if(!mayChangeCare()||!state.meds.includes(m)||!mayDeleteSchedule(m)){notify('This schedule cannot be deleted.');return}state.meds=state.meds.filter(x=>x.id!==id);change('Medicine deleted')}})}else if(a==='archive'){const m=state.meds.find(x=>x.id===id);if(m&&!m.end&&!scheduleEnded(m,dayKey())&&confirm('End this schedule after today? Past records will remain.')){m.end=shift(dayKey(),1);change('Schedule ends after today')}}else if(a==='note'){openNote()}else if(a==='delete-note'){if(confirm('Delete this note?')){state.notes=state.notes.filter(n=>n.id!==id);change('Note deleted')}}else if(a==='seed'){if(state.meds.length||state.notes.length||Object.keys(state.logs).length){notify('Clear existing local records before loading sample data.');return}for(const [name,time,interval] of [['Example A','08:00',1],['Example B','13:00',1],['Example C','20:00',2]])state.meds.push({id:uid(),name,time,interval,start:shift(dayKey(),-6),dose:'Example amount',notes:'Example entry'});change('Sample records loaded')}else if(a==='reset')clearLocalRecords()});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('#install').hidden=false});$('#install').addEventListener('click',async()=>{if(!installEvent)return;try{await installEvent.prompt();await installEvent.userChoice}finally{installEvent=null;$('#install').hidden=true}});window.addEventListener('appinstalled',()=>{$('#install').hidden=true;notify('App installed')});

document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dayKey()!==observedToday)render()});go(location.hash.slice(1),{scroll:false,animate:false});

// MotionCore: bounded pointer material and an interruptible spring on the instrument.
// No global animation loop; only responds to mouse input, not touch scrolling.
const stage=$('.stage'),instrument=$('.day-art');let raf=0,px=0,py=0,vx=0,vy=0,tx=0,ty=0,previous=0;
const reduced=(()=>{try{return window.matchMedia('(prefers-reduced-motion: reduce)')}catch{return {matches:true}}})();
reduced.addEventListener?.('change',()=>{if(!reduced.matches)return;const pending=pendingRoute;if(pending)navigate(pending);else cancelRouteIntent();for(const animation of routeAnimation)animation.cancel();routeAnimation=[];cancelVisualMotion();if(raf)cancelAnimationFrame(raf);raf=0;px=py=vx=vy=tx=ty=0;previous=0;instrument.style.transform='';stage.style.removeProperty('--mx');stage.style.removeProperty('--my')});
function spring(t){raf=0;if(reduced.matches||state.motion==='off'||active!=='today'||document.hidden){px=py=vx=vy=tx=ty=0;previous=0;instrument.style.transform='';return}
 const dt=Math.min(.025,previous?(t-previous)/1000:1/60);previous=t;
 vx+=(140*(tx-px)-23*vx)*dt;vy+=(140*(ty-py)-23*vy)*dt;px+=vx*dt;py+=vy*dt;
 instrument.style.transform='translate3d('+px.toFixed(2)+'px,'+py.toFixed(2)+'px,0)';
 if(Math.abs(tx-px)+Math.abs(ty-py)+Math.abs(vx)+Math.abs(vy)>.08)raf=requestAnimationFrame(spring);else{previous=0;instrument.style.transform='translate3d('+tx+'px,'+ty+'px,0)'}}
function kick(){if(!raf)raf=requestAnimationFrame(spring)}
stage.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduced.matches||state.motion==='off')return;const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;stage.style.setProperty('--mx',(x*100).toFixed(1)+'%');stage.style.setProperty('--my',(y*100).toFixed(1)+'%');tx=(x-.5)*10;ty=(y-.5)*10;kick()});
stage.addEventListener('pointerleave',()=>{tx=ty=0;stage.style.removeProperty('--mx');stage.style.removeProperty('--my');kick()});

const kapScene=$('.kap-scene'),kapMessage=$('#kapMessage'),kapTitle=$('#kapTitle'),kapAction=$('#kapAction');let kapTimer;
const kapGuides={supply:{title:'Plan your supply',message:'Open Medicines, select Track stock and enter a counted quantity or refill date. Set how many stock units to subtract when you mark a dose taken. For older dates, check the proposed count first. Use zero for manual tracking.',action:'Open Medicines',nav:'cabinet'},access:{title:'Make reading easier',message:'Open Settings and choose Large under Accessibility. You can also reduce animations or use solid navigation.',action:'Open Settings',nav:'settings'},schedule:{title:'Set up a schedule',message:'Open Medicines to add a medicine. Use Today to see its schedule.',action:'Open Medicines',nav:'cabinet'},journal:{title:'View your records',message:'Open Journal to see dose records and notes. To undo a dose, select its date in Today.',action:'Open Journal',nav:'records'},labels:{title:'Find medicine information',message:'Explore links to official medicine labels and the Philippine product registry. Ask a pharmacist about personal medication questions.',action:'View medicine information',nav:'explore'}};
function kapPose(pose){clearTimeout(kapTimer);kapScene.dataset.pose=pose;if(pose==='wave')kapTimer=setTimeout(()=>{kapScene.dataset.pose='idle'},1900)}
$('#kapWave').addEventListener('click',()=>{kapPose('wave');$$('[data-kap]').forEach(b=>b.setAttribute('aria-pressed','false'));kapTitle.textContent='Hello! I’m Kap.';kapMessage.textContent='I can show you how to use Nainom.';kapAction.textContent='View medicine information';kapAction.dataset.nav='explore'});
$$('[data-kap]').forEach(b=>b.addEventListener('click',()=>{const g=kapGuides[b.dataset.kap];if(!g)return;$$('[data-kap]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));kapTitle.textContent=g.title;kapMessage.textContent=g.message;kapAction.textContent=g.action;kapAction.dataset.nav=g.nav;kapPose('guide')}));
kapScene.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduced.matches||state.motion==='off')return;const r=kapScene.getBoundingClientRect();kapScene.style.setProperty('--look-x',((e.clientX-r.left)/r.width-.5)*8+'px');kapScene.style.setProperty('--look-y',((e.clientY-r.top)/r.height-.5)*5+'px')});kapScene.addEventListener('pointerleave',()=>{kapScene.style.removeProperty('--look-x');kapScene.style.removeProperty('--look-y')});
let kapVisible=true;function kapPause(){kapScene.dataset.paused=String(!kapVisible||document.hidden||active!=='explore')}if('IntersectionObserver'in window)new IntersectionObserver(entries=>{kapVisible=entries[0].isIntersecting;kapPause()},{threshold:.05}).observe(kapScene);document.addEventListener('visibilitychange',kapPause);window.addEventListener('hashchange',kapPause);document.addEventListener('nainom:routechange',kapPause);kapPause();

// UpdateCore: progress reflects confirmed lifecycle steps, not estimated download bytes.
const updateNotice=$('#updateNotice'),updateStatus=$('#updateStatus'),showUpdate=$('#showUpdate'),applyUpdate=$('#applyUpdate'),checkUpdate=$('#checkUpdate'),updateLater=$('#updateLater');
const currentRelease=document.querySelector('meta[name="nainom-release"]')?.content||'';
const UPDATE_PENDING='nainom.update.pending.v2';
let updateRegistration=null,waitingWorker=null,needsReload=false,applying=false,snoozed=false,lastCheck=0,checking=false,applyTimeout,reloadTimer;
function paintWorkerStatus(){const el=$('#elyWorkerStatus'),controlled=!!navigator.serviceWorker?.controller;el.textContent=controlled?(navigator.onLine?'Saved app files active in this browser.':'Offline. Saved app files are active in this browser.'):'Offline app access is not confirmed in this browser.'}paintWorkerStatus();window.addEventListener('online',paintWorkerStatus);window.addEventListener('offline',paintWorkerStatus);navigator.serviceWorker?.addEventListener('controllerchange',paintWorkerStatus);
function updateText(text){updateStatus.textContent=text}
function setUpdatePhase(phase,step=0,message){
 updateNotice.dataset.phase=phase;const progress=$('#updateProgress');progress.hidden=phase==='ready';
 const titles={ready:'Update ready',activating:'Updating Nainom',restarting:'Opening the new version',done:'You’re up to date',error:'Update needs attention'};
 const steps=['Ready to install','Activation requested','New files activated','New version verified'];
 $('#updateTitle').textContent=titles[phase];
 $('#updateMessage').textContent=message||({ready:'New app files are ready. Your saved records stay on this device.',activating:'Applying the new version. Your records are kept on this device.',restarting:'The new files are active. Reopening Nainom.',done:'The new version is running. Enjoy the improvements.',error:'The update could not be confirmed. You can try again.'}[phase]);
 $('#updateStep').textContent=steps[step];$('#updateStepCount').textContent=step+' of 3 steps';$('#updatePercent').textContent=Math.round(step/3*100)+'%';$('#updateBar').setAttribute('aria-valuenow',String(step));$('#updateFill').style.setProperty('--update-progress',step/3*100+'%');
 const busy=phase==='activating'||phase==='restarting';applyUpdate.disabled=busy;updateLater.hidden=busy||phase==='done';applyUpdate.textContent=phase==='done'?'Done':busy?'Updating…':phase==='error'?'Try again':'Update now';
}
function presentUpdate(force=false){if(applying||(!waitingWorker&&!needsReload))return;showUpdate.hidden=false;updateText('A new update is ready to install.');if(!snoozed||force){snoozed=false;setUpdatePhase('ready');updateNotice.hidden=false;if(force&&!document.querySelector('dialog[open]'))applyUpdate.focus({preventScroll:true})}}
function observeWaiting(worker){if(!worker)return;if(waitingWorker!==worker){waitingWorker=worker;snoozed=false}presentUpdate()}
function canReload(){return !document.querySelector('dialog[open]')&&!backupBusy&&!vaultBusy&&!clearBusy&&!storageRetryBusy&&!pendingWrites&&!storageUnsaved&&!storageIssue}
function pendingWrite(){try{sessionStorage.setItem(UPDATE_PENDING,JSON.stringify({from:currentRelease,at:Date.now()}))}catch{}}
function pendingClear(){try{sessionStorage.removeItem(UPDATE_PENDING)}catch{}}
function failedUpdate(message){clearTimeout(applyTimeout);clearTimeout(reloadTimer);applying=false;setUpdatePhase('error',needsReload?2:1,message);updateText('Update not confirmed. Try again.');updateNotice.hidden=false;showUpdate.hidden=false}
function reloadSafely(){if(!canReload()){applying=false;needsReload=true;failedUpdate('Finish editing and save your changes, then reopen the new version.');return}location.reload()}
updateLater.addEventListener('click',()=>{if(applying)return;snoozed=true;updateNotice.hidden=true;if(!showUpdate.closest('[hidden]'))showUpdate.focus({preventScroll:true});else $('#title').focus({preventScroll:true})});
showUpdate.addEventListener('click',()=>presentUpdate(true));
applyUpdate.addEventListener('click',()=>{
 if(updateNotice.dataset.phase==='done'){updateNotice.hidden=true;$('#title').focus({preventScroll:true});return}
 if(applying)return;
 if(!canReload()){$('#updateMessage').textContent='Finish editing and saving, or resolve the storage notice, before updating.';return}
 if(needsReload){pendingWrite();applying=true;setUpdatePhase('restarting',2);reloadTimer=setTimeout(reloadSafely,280);return}
 const worker=updateRegistration?.waiting||waitingWorker;
 if(!worker||worker.state==='redundant'){waitingWorker=null;failedUpdate('No update is ready. Checking for a new version.');checkForUpdate(true);return}
 pendingWrite();applying=true;setUpdatePhase('activating',0);updateText('Applying the latest version.');
 try{worker.postMessage({type:'NAINOM_ACTIVATE_UPDATE'});setUpdatePhase('activating',1)}catch{pendingClear();failedUpdate('Could not start the update. Try again.');return}
 clearTimeout(applyTimeout);applyTimeout=setTimeout(()=>{if(applying){pendingClear();failedUpdate('Activation was not confirmed. Try again or reopen Nainom.')}},20000)
});
async function checkForUpdate(force=false){if(!updateRegistration||checking||applying)return;if(!force&&Date.now()-lastCheck<60000)return;if(!navigator.onLine){if(!waitingWorker&&!needsReload)updateText('Offline. Updates will be checked when you reconnect.');return}checking=true;lastCheck=Date.now();checkUpdate.disabled=true;checkUpdate.setAttribute('aria-busy','true');try{if(updateRegistration.waiting)observeWaiting(updateRegistration.waiting);else if(!needsReload)updateText('Checking for updates…');await updateRegistration.update();if(updateRegistration.waiting)observeWaiting(updateRegistration.waiting);else if(!updateRegistration.installing&&!needsReload&&!waitingWorker)updateText('No new update found.')}catch{if(!waitingWorker&&!needsReload)updateText('Could not check for updates. Try again when connected.')}finally{checking=false;checkUpdate.disabled=false;checkUpdate.removeAttribute('aria-busy')}}
checkUpdate.addEventListener('click',()=>checkForUpdate(true));
function askRelease(worker){return new Promise(resolve=>{if(!worker||typeof MessageChannel!=='function'){resolve(null);return}const channel=new MessageChannel();let timer;const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value)};timer=setTimeout(()=>finish(null),1800);channel.port1.onmessage=e=>finish(e.data?.release||null);try{worker.postMessage({type:'NAINOM_GET_RELEASE'},[channel.port2])}catch{finish(null)}})}
async function verifyRestart(){let pending;try{pending=JSON.parse(sessionStorage.getItem(UPDATE_PENDING)||'null')}catch{}if(!pending||!Number.isFinite(pending.at)||Date.now()-pending.at>300000){pendingClear();return}const actual=await askRelease(navigator.serviceWorker.controller);if(actual===currentRelease&&currentRelease&&currentRelease!==pending.from){pendingClear();setUpdatePhase('done',3);updateNotice.hidden=false;showUpdate.hidden=true;updateText('Nainom is up to date.');document.dispatchEvent(new CustomEvent('nainom:confirm'))}else{pendingClear();updateText('New version could not be verified. Check for updates again.')}}
if('serviceWorker'in navigator&&location.protocol!=='file:'){
 let hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{const isUpdate=hadController||applying||!!waitingWorker;hadController=!!navigator.serviceWorker.controller;if(!isUpdate)return;clearTimeout(applyTimeout);waitingWorker=null;needsReload=true;if(applying){setUpdatePhase('restarting',2);reloadTimer=setTimeout(reloadSafely,280)}else{presentUpdate();$('#updateMessage').textContent='The new files are active. Reopen Nainom when ready.'}});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{updateRegistration=reg;checkUpdate.disabled=false;if(reg.waiting&&(reg.active||navigator.serviceWorker.controller))observeWaiting(reg.waiting);
 const watch=worker=>{if(!worker)return;const onState=()=>{if(worker.state==='installed'&&(navigator.serviceWorker.controller||reg.active))observeWaiting(reg.waiting||worker);if(worker.state==='redundant'&&waitingWorker===worker){waitingWorker=null;if(applying){pendingClear();failedUpdate('Installation was interrupted. Try again.')}else{updateNotice.hidden=true;showUpdate.hidden=true;updateText('Update interrupted. Check again.')}}};worker.addEventListener('statechange',onState);onState()};
 reg.addEventListener('updatefound',()=>watch(reg.installing));watch(reg.installing);verifyRestart().then(()=>{if(updateNotice.dataset.phase!=='done')checkForUpdate(true)});
 }).catch(()=>{checkUpdate.disabled=true;updateText('Automatic updates require a supported secure browser.');$('#installStatus').textContent='Offline setup unavailable. Medication reminders are not available yet.'});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkForUpdate()});window.addEventListener('online',()=>checkForUpdate(true));window.addEventListener('focus',()=>checkForUpdate());setInterval(()=>{if(!document.hidden)checkForUpdate()},300000);
}else{checkUpdate.disabled=true;updateText('Automatic updates are unavailable in this browser.')}

import {checkCloud} from './cloud.mjs';
$('#cloudCheck').addEventListener('click',async()=>{const b=$('#cloudCheck'),s=$('#cloudStatus');b.disabled=true;s.textContent='Checking cloud connection…';const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);try{await checkCloud({signal:controller.signal});s.textContent='Connected successfully. No records uploaded.'}catch{s.textContent='Could not connect. Check your internet and try again. If it still fails, contact support.'}finally{clearTimeout(timeout);b.disabled=false}});

import {initOnline} from './online.mjs';
initOnline({getPreferences:()=>({theme:state.theme,motion:state.motion}),applyPreferences:({theme,motion})=>{state.theme=theme;state.motion=motion;const ok=save();render();return ok}});

import {initGuide} from './guide.mjs';
import {initMedicineIntelligence,identifyMedicine,reviewDose,reviewUpcomingDose} from './medicine-intelligence.mjs';
function openOfflineGuide(name){
 if(!medicineIntelligence)return;
 medicineIntelligence.openProfile(name);
 const badge=$('#smartProfileDialog .smart-offline-label'),pin=guideUI.bookmark(name);
 if(badge&&pin){
   const bar=node('div','guide-save-line');
   badge.replaceWith(bar);bar.append(badge,pin);
 }
}
guideUI=initGuide({
 getPins:()=>vaultEnvelope&&!vaultSession?[]:state.ascension.guidePins,
 togglePin:name=>{
  if(!mayChangeCare()){notify('Unlock the workspace or resolve the storage notice first.');return false}
  const pins=state.ascension.guidePins,index=pins.indexOf(name);
  if(index<0)pins.push(name);else pins.splice(index,1);
  change(index<0?'Guide saved':'Guide removed from saved');return true;
 },
 identify:identifyMedicine,openOffline:openOfflineGuide,addSample:name=>{navigate('cabinet');editor();const f=$('#medForm');f.elements.name.value=('Example: '+name).slice(0,80);f.elements.dose.value='';f.elements.time.value='';f.elements.dose.focus()}});
medicineIntelligence=initMedicineIntelligence({getRecords:()=>state.meds,getLogs:()=>state.logs,getSafetyProfile:()=>state.ascension.safetyProfile,saveSafetyProfile:async p=>{if(!mayChangeCare()||!validateSafetyProfile(p))return false;state.ascension.safetyProfile=p;const ok=await save();render();return ok},openEditor:name=>{navigate('cabinet');editor();const f=$('#medForm');f.elements.name.value=name;f.elements.dose.value='';f.elements.time.value='';medicineIntelligence?.refreshEditor();f.elements.dose.focus()},today:dayKey,isLocked:()=>!!vaultEnvelope&&!vaultSession||storageIssue==='unreadable'||storageIssue==='conflict',getSecurity:()=>({encrypted:!!vaultEnvelope,backup:state.ascension.lastBackup,verified:state.ascension.lastVerified,rotation:state.ascension.lastRotation})});
document.querySelectorAll('[data-close-sheet]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.closeSheet==='backupSheet'&&backupBusy||b.dataset.closeSheet==='ascSecurity'&&vaultBusy)return;document.getElementById(b.dataset.closeSheet).close()}));

// Optional calendar and filters; preserve the primary daily workflow.
$('#openScheduleTools').addEventListener('click',()=>{const tools=$('#scheduleTools'),b=$('#openScheduleTools');tools.hidden=!tools.hidden;b.setAttribute('aria-expanded',String(!tools.hidden));if(tools.hidden&&filter!=='all'){filter='all';today()}});

// Passive glass highlights, never intercept navigation.
const glassDock=$('#dock');let lightFrame=0,lightX=50;
function clearGlassPress(){glassDock.removeAttribute('data-pressed');if(lightFrame){cancelAnimationFrame(lightFrame);lightFrame=0}}
function setGlassLight(e){const r=glassDock.getBoundingClientRect();if(!r.width)return;lightX=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100));if(!lightFrame)lightFrame=requestAnimationFrame(()=>{lightFrame=0;glassDock.style.setProperty('--light-x',lightX+'%')})}
glassDock.addEventListener('pointerdown',e=>{if(!e.isPrimary||document.body.dataset.glass==='off'||state.motion==='off'||reduced.matches)return;glassDock.dataset.pressed='true';setGlassLight(e)},{passive:true});
glassDock.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&document.body.dataset.glass!=='off'&&state.motion!=='off'&&!reduced.matches)setGlassLight(e)},{passive:true});
for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,clearGlassPress,{passive:true});glassDock.addEventListener('pointerleave',clearGlassPress,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden)clearGlassPress()});

function renderWeekly(){
 journalWeek(state,shift(dayKey(),journalOffset),visitDate,timeText);
}
for(const [id,delta] of [['weekOlder',-7],['weekCurrent',0],['weekNewer',7]]){
 $('#'+id).addEventListener('click',()=>{
   journalOffset=delta?Math.min(0,journalOffset+delta):0;
   renderWeekly();
   animateSafe($('#weekBars'),[{translate:'0 5px'},{translate:'0 0'}],{duration:260,easing:'ease-out'});
 });
}
function openStock(id){const m=state.meds.find(x=>x.id===id);if(!m||scheduleEnded(m,dayKey()))return;const f=$('#stockForm');f.reset();f.elements.id.value=id;$('#stockName').textContent=m.name;f.elements.remaining.value=validStock(m.stock)?m.stock.remaining:'';f.elements.threshold.value=validStock(m.stock)?m.stock.threshold:5;f.elements.perDose.value=m.stock?.perDose??1;f.elements.refill.value=m.stock?.refill||'';f.elements.expiry.value=m.stock?.expiry||'';$('#stockRemove').hidden=!validStock(m.stock);$('#stockDialog').showModal()}
$('#stockForm').addEventListener('submit',e=>{e.preventDefault();if(!$('#stockDialog').open||!canUseAscension())return;const f=e.target,m=state.meds.find(x=>x.id===f.elements.id.value);if(!m)return;if(scheduleEnded(m,dayKey()))return;const stock={remaining:f.elements.remaining.valueAsNumber,perDose:f.elements.perDose.valueAsNumber,countId:m.stock?.remaining===f.elements.remaining.valueAsNumber&&m.stock.countId?m.stock.countId:uid(),threshold:f.elements.threshold.valueAsNumber,refill:f.elements.refill.value||null,expiry:f.elements.expiry.value||null};if(!validStock(stock)){notify('Enter whole numbers for stock.');return}m.stock=stock;state.ascension.stockHistory.push({id:uid(),name:m.name,day:dayKey(),remaining:stock.remaining});if(state.ascension.stockHistory.length>300)state.ascension.stockHistory.shift();$('#stockDialog').close();change('Stock saved')});
$('#stockRemove').addEventListener('click',()=>{if(!$('#stockDialog').open||!canUseAscension())return;const m=state.meds.find(x=>x.id===$('#stockForm').elements.id.value);if(!m)return;delete m.stock;$('#stockDialog').close();change('Stock tracking removed')});
$('#settingsAbout').addEventListener('click',()=>$('#aboutPreview').showModal());

// Visual enhancement is independent of routing, storage and medicine logic.
try{initVisualMotion()}catch(err){console.warn('Motion enhancement unavailable',err?.name)}


// Explicit schedules only. The preview is computed from user-entered dates and days.
function refreshSchedulePreview(){const f=$('#medForm'),mode=f.elements.interval.value,weekdays=mode==='weekdays'?[...f.querySelectorAll('[name=weekday]:checked')].map(b=>Number(b.value)):null;$('#weekdayChoices').hidden=mode!=='weekdays';$('#ascCustomInterval').hidden=mode!=='custom';f.elements.customInterval.disabled=mode!=='custom';f.elements.customInterval.required=mode==='custom';const sample={name:'Preview',dose:'Preview',time:f.elements.time.value,extraTimes:[...f.querySelectorAll('[name=extraTime]')].map(el=>el.value),until:f.elements.until.value||null,start:f.elements.start.value,interval:mode==='once'||mode==='weekdays'?1:mode==='custom'?Number(f.elements.customInterval.value):Number(mode),once:mode==='once',weekdays};const dates=upcomingDates(sample,dayKey());$('#schedulePreview').textContent=dates.length?'Upcoming dates: '+dates.join(' · ')+' • '+doseTimes(sample).length+' time'+(doseTimes(sample).length===1?'':'s')+' per day':'Choose a valid date, time and repeat pattern.'}
$('#medForm').addEventListener('input',refreshSchedulePreview);$('#medForm').addEventListener('change',refreshSchedulePreview);
function filterJournal(){resetJournalLimits();records({summary:false})}
$('#journalQuery').addEventListener('input',filterJournal);$('#journalPeriod').addEventListener('change',filterJournal);
$('#moreHistory').addEventListener('click',()=>{journalLimits.logs+=journalPageSize;records({summary:false})});$('#moreNotes').addEventListener('click',()=>{journalLimits.notes+=journalPageSize;records({summary:false})});
try{initLens($('#dock'))}catch(err){console.warn('Glass enhancement unavailable',err?.name)}
const sensory=createSensory(()=>({sound:state.sound==='on',haptics:state.haptics==='on'}));
try{sensory.bind(document)}catch(err){console.warn('Touch enhancement unavailable',err?.name)}document.addEventListener('nainom:confirm',()=>sensory.play('confirm'));
$('#sensoryStatus').textContent=sensory.supportText();
$('#testSensory').addEventListener('click',()=>{sensory.play('confirm');notify(state.sound==='on'||state.haptics==='on'?'Feedback requested on this device.':'Turn on sound or vibration first.')});
const welcome=$('#welcomeNotice');welcome.addEventListener('cancel',e=>e.preventDefault());$('#acceptWelcome').addEventListener('click',()=>{try{localStorage.setItem('nainom.practice.notice.v1','1')}catch{}welcome.close()});let accepted=false;try{accepted=localStorage.getItem('nainom.practice.notice.v1')==='1'}catch{}const startup=beginStartup();if(!accepted&&!vaultEnvelope)startup.then(()=>{if(!welcome.open)welcome.showModal()});

// Refresh dates while the workspace is open without changing deliberately selected history.
setInterval(()=>{if(!document.hidden&&dayKey()!==observedToday)render()},30000);
let localExportUntil=0;$('#exportRecords').addEventListener('click',()=>{if(storageIssue||storageUnsaved||pendingWrites||vaultBusy||backupBusy||vaultEnvelope&&!vaultSession){notify('Resolve the storage notice or finish saving before exporting.');return}if(performance.now()<localExportUntil)return;if(!confirm('Export a local copy of your schedules, records and notes? The downloaded file is not encrypted. Keep it private.'))return;localExportUntil=performance.now()+800;try{const data={format:'nainom-practice-records',version:1,exportedAt:new Date().toISOString(),medicines:state.meds,records:Object.values(state.logs),notes:state.notes,ascension:state.ascension};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='nainom-records-'+dayKey()+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);notify('Records export requested')}catch{notify('Export unavailable on this device')}});

// A dismissible release tour. No new gate or automatic interruption for returning users.
const releaseTour=$('#releaseTour');for(const id of ['#homeReleaseTour','#settingsReleaseTour'])$(id).addEventListener('click',()=>{if(!releaseTour.open)releaseTour.showModal()});$$('[data-tour-nav]').forEach(b=>b.addEventListener('click',()=>{releaseTour.close();navigate(b.dataset.tourNav)}));

// Public education tools intentionally hold no personal information or saved selections.
for(const [buttonId,dialogId] of [['openQuestions','questionsSheet'],['openGlossary','glossarySheet'],['openVerify','verifySheet']])document.getElementById(buttonId).addEventListener('click',()=>document.getElementById(dialogId).showModal());
const questionList=$('#questionList'),checkedQuestions=()=>[...questionList.querySelectorAll('input:checked')];function updateQuestions(){$('#questionCount').textContent=checkedQuestions().length+' of 8 selected';$('#copyQuestions').disabled=checkedQuestions().length===0;$('#printQuestions').disabled=checkedQuestions().length===0;$('#questionStatus').textContent=''}function clearQuestions(){questionList.querySelectorAll('input').forEach(c=>c.checked=false);updateQuestions()}
questionList.addEventListener('change',updateQuestions);$('#resetQuestions').addEventListener('click',clearQuestions);$('#questionsSheet').addEventListener('close',clearQuestions);$('#copyQuestions').addEventListener('click',async()=>{const lines=checkedQuestions().map(c=>c.nextElementSibling.firstChild.textContent);if(!lines.length)return;try{await navigator.clipboard.writeText(lines.map((s,i)=>(i+1)+'. '+s).join('\n'));$('#questionStatus').textContent='Questions copied.'}catch{$('#questionStatus').textContent='Copy unavailable. You can read the selected questions from this screen.'}});updateQuestions();$('#welcomeGuide').addEventListener('click',()=>{$('#acceptWelcome').click();navigate('explore')});

// Native select remains the source of truth; enhanced controls are ordinary accessible buttons.
function syncPicker(select,collapse=false){const ui=select.parentElement.querySelector('.nainom-picker');if(!ui)return;const chosen=select.selectedOptions[0];ui.querySelector('.picker-value').textContent=chosen?.textContent||'';ui.querySelectorAll('[data-picker-value]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pickerValue===select.value)));if(collapse){ui.querySelector('.picker-options').hidden=true;ui.querySelector('.picker-trigger').setAttribute('aria-expanded','false')}}
function enhancePicker(select){const ui=select.parentElement.querySelector('.nainom-picker');if(!ui||ui.dataset.ready==='true')return;const trigger=ui.querySelector('.picker-trigger'),options=ui.querySelector('.picker-options'),label=select.parentElement.querySelector('label');if(label){label.id=select.id+'Label';trigger.setAttribute('aria-labelledby',label.id+' '+trigger.id);label.htmlFor=trigger.id}const close=()=>syncPicker(select,true);options.querySelectorAll('[data-picker-value]').forEach(b=>b.addEventListener('click',()=>{select.value=b.dataset.pickerValue;select.dispatchEvent(new Event('change',{bubbles:true}));close();trigger.focus({preventScroll:true})}));trigger.addEventListener('click',()=>{const opening=options.hidden;options.hidden=!opening;trigger.setAttribute('aria-expanded',String(opening));if(opening)animateSafe(options,[{opacity:.45,transform:'translate3d(0,-8px,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:340,easing:'cubic-bezier(.16,.78,.22,1)'})});ui.addEventListener('keydown',e=>{if(e.key==='Escape'&&!options.hidden){e.preventDefault();e.stopPropagation();close();trigger.focus({preventScroll:true})}});select.addEventListener('change',()=>syncPicker(select));syncPicker(select,true);ui.dataset.ready='true';ui.hidden=false;select.hidden=true}
// Finite launch sequence; no fake loading progress. Returning tabs and reduced motion bypass it.
function beginStartup(){const intro=$('#appIntro');if(!intro)return Promise.resolve();let seen=false;try{seen=sessionStorage.getItem('nainom.intro.seen.v5')==='1';sessionStorage.setItem('nainom.intro.seen.v5','1')}catch{}if(seen||!motionAllowed()){intro.hidden=true;return Promise.resolve()}document.body.classList.add('launching');return new Promise(resolve=>{let finished=false,timer;const media=window.matchMedia('(prefers-reduced-motion: reduce)');const onPreference=()=>{if(media.matches)finish()};const onVisibility=()=>{if(document.hidden)finish()};const onEnd=e=>{if(e.target===intro&&e.animationName==='launchExit')finish()};const finish=()=>{if(finished)return;finished=true;clearTimeout(timer);media.removeEventListener?.('change',onPreference);document.removeEventListener('visibilitychange',onVisibility);intro.removeEventListener('animationend',onEnd);intro.hidden=true;document.body.classList.remove('launching');if(motionAllowed()){document.body.classList.add('launch-arrived');setTimeout(()=>document.body.classList.remove('launch-arrived'),900)}resolve()};intro.addEventListener('animationend',onEnd);media.addEventListener?.('change',onPreference);document.addEventListener('visibilitychange',onVisibility);timer=setTimeout(finish,6950)})}

// Foundation: explicit schedules, supply planning, accessible reading and local package inspection.
function updateAddTime(){$('#addTime').disabled=$$('#extraTimeRows input').length>=5}
function addTimeRow(time=''){if($$('#extraTimeRows input').length>=5)return;const row=node('div','extra-time-row'),input=node('input');input.type='time';input.name='extraTime';input.required=true;input.value=time;input.setAttribute('aria-label','Additional scheduled time');const remove=node('button','','Remove');remove.type='button';remove.addEventListener('click',()=>{row.remove();updateAddTime();refreshSchedulePreview()});row.append(input,remove);$('#extraTimeRows').append(row);updateAddTime();refreshSchedulePreview()}
$('#addTime').addEventListener('click',()=>addTimeRow());
function renderSupply(){const items=supplyOverview(state.meds,dayKey()),list=$('#supplyList');$('#supplyPanel').hidden=!items.length;list.replaceChildren();for(const d of items){const row=node('div','supply-row'),copy=node('div');copy.append(node('strong','',d.name),node('small','',(d.kind==='refill'?'Refill':'Expiry')+' · '+d.date));row.append(copy,node('span','supply-status',d.status==='past'?'Date passed':d.status==='today'?'Today':'Coming up'));list.append(row)}}
const lens=$('#lensSheet'),photo=$('#lensPhoto');let photoUrl=null;function clearLens(){if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl=null;photo.removeAttribute('src');photo.hidden=true;$('#lensEmpty').hidden=false;$('#lensFile').value='';$('#lensName').value='';$('#lensStatus').textContent=''}
$('#openLens').addEventListener('click',()=>{clearLens();lens.showModal()});lens.addEventListener('close',()=>{if(!lens.open)clearLens()});
$('#lensFile').addEventListener('change',()=>{if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl=null;photo.removeAttribute('src');photo.hidden=true;$('#lensEmpty').hidden=false;$('#lensStatus').textContent='';const f=$('#lensFile').files[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>12*1024*1024){$('#lensStatus').textContent='Choose a JPEG, PNG or WebP photo under 12 MB.';return}photoUrl=URL.createObjectURL(f);photo.src=photoUrl;photo.hidden=false;$('#lensEmpty').hidden=true;$('#lensStatus').textContent='Read the package name and type it below.'});
photo.addEventListener('error',()=>{resetBarcode();if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl=null;photo.removeAttribute('src');photo.hidden=true;$('#lensEmpty').hidden=false;$('#lensStatus').textContent='The photo could not be opened.'});
$('#lensSearch').addEventListener('click',()=>{const name=$('#lensName').value.trim();if(name.length<2){$('#lensStatus').textContent='Enter the printed medicine name.';return}lens.close();navigate('explore');const q=$('#guideQuery');q.value=name;q.dispatchEvent(new Event('input',{bubbles:true}));q.focus()});
const backupSheet=$('#backupSheet'),backupPass=$('#backupPass'),backupStatus=$('#backupStatus');let backupBusy=false;
function setBackupBusy(on){backupBusy=on;for(const id of ['backupExport','backupRestore','backupPass','backupFile','ascBackupScope'])$('#'+id).disabled=on}
$('#openBackup').addEventListener('click',()=>{backupStatus.textContent='';backupSheet.showModal()});backupSheet.addEventListener('cancel',e=>{if(backupBusy)e.preventDefault()});backupSheet.addEventListener('close',()=>{if(backupSheet.open)return;backupPass.value='';$('#backupFile').value=''});
$('#backupExport').addEventListener('click',async()=>{if(backupBusy||clearBusy||pendingWrites||vaultBusy)return;if(storageIssue==='unreadable'||storageIssue==='conflict'||vaultEnvelope&&!vaultSession){backupStatus.textContent='Resolve the storage notice or unlock the workspace before exporting.';return}const pass=backupPass.value;backupPass.value='';if(pass.length<12){backupStatus.textContent='Use at least 12 characters.';return}setBackupBusy(true);backupStatus.textContent='Encrypting your copy…';try{const scope=$('#ascBackupScope').value;const records={meds:scope==='all'||scope==='meds'?state.meds:[],logs:scope==='all'||scope==='meds'?state.logs:{},notes:scope==='all'||scope==='notes'?state.notes:[]};if(scope==='all'||scope==='care')records.ascension=state.ascension;const data=await encryptBackup(records,pass);const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const link=node('a');link.href=url;link.download='nainom-encrypted-'+dayKey()+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);if(scope==='all'){state.ascension.lastBackup=dayKey();await save()}backupStatus.textContent='Encrypted download requested.'}catch{backupStatus.textContent='Could not create the encrypted copy.'}finally{setBackupBusy(false)}});
const emptyRecords=()=>!state.meds.length&&!Object.keys(state.logs).length&&!state.notes.length&&['appointments','measurements','expenses','profiles','bookmarks','guidePins','stockHistory','careNotes'].every(k=>!state.ascension[k].length);
async function clearLocalRecords(){
 if(clearBusy||backupBusy||vaultBusy||pendingWrites||storageRetryBusy||storageUnsaved||storageIssue||vaultEnvelope&&!vaultSession){notify('Finish saving or resolve the storage notice before deleting records.');return}
 if(emptyRecords()){notify('No local care records to delete.');return}
 if(!confirm('Permanently delete all local medicine schedules, dose records, notes and care workspace entries in this browser? This cannot be undone. Existing downloaded backups and cloud preview data are not deleted.'))return;
 const next={...fresh(),theme:state.theme,motion:state.motion,glass:state.glass,sound:state.sound,haptics:state.haptics,reading:state.reading,confirmDoses:state.confirmDoses===true};
 for(const key of ['layout','scene','shortcuts','palette','contrast','lockMinutes','privacy','lastRotation'])next.ascension[key]=structuredClone(state.ascension[key]);
 const shell=$('.shell'),wasInert=shell.inert,b=$('[data-do=reset]');clearBusy=true;b.disabled=true;shell.inert=true;
 try{if(!await writeState(next)){paintStorageStatus();notify('Records were not deleted. Resolve the storage notice and try again.');return}state=next;storageUnsaved=false;paintStorageStatus();render();await alerts.stop().catch(()=>{});notify('Local records deleted');}
 finally{clearBusy=false;b.disabled=false;shell.inert=wasInert;paintVaultSave()}
}
$('#backupRestore').addEventListener('click',async()=>{if(!backupSheet.open||backupBusy||clearBusy||pendingWrites||vaultBusy||storageUnsaved)return;const pass=backupPass.value,file=$('#backupFile').files[0];backupPass.value='';if(storageIssue==='conflict'||storageIssue==='unreadable'){backupStatus.textContent='Resolve the storage notice before restoring.';return}if(!emptyRecords()){backupStatus.textContent='Local records must be empty before restoring.';return}if(!file||file.size>8*1024*1024||pass.length<12){backupStatus.textContent='Choose a backup under 8 MB and enter its passphrase.';return}setBackupBusy(true);backupStatus.textContent='Checking your backup…';try{const data=await decryptBackup(JSON.parse(await file.text()),pass);if(!validateBackup(data)||!emptyRecords()||!backupSheet.open)throw Error('Invalid or conflicting records');if(!confirm('Restore these local records?')){backupStatus.textContent='Restore cancelled.';return}const next={...state,...data,ascension:readAscension(data.ascension)||freshAscension()};if(!await writeState(next)){paintStorageStatus();throw Error('Storage changed or unavailable')}state=next;storageUnsaved=false;paintStorageStatus();paintVaultSave();render();backupStatus.textContent='Backup restored.'}catch{backupStatus.textContent='Could not restore. Check the file, passphrase and available storage.'}finally{setBackupBusy(false)}});

// Optional barcode reading is local and never interpreted as a medicine identity.
const barcodeButton=$('#lensBarcode'),barcodeResult=$('#lensBarcodeResult');let barcodeRun=0;
const resetBarcode=()=>{barcodeRun++;barcodeButton.hidden=true;barcodeButton.disabled=false;barcodeResult.textContent=''};
lens.addEventListener('close',()=>{if(!lens.open)resetBarcode()});$('#lensFile').addEventListener('change',resetBarcode);lens.addEventListener('nainom:clear-photo',()=>{clearLens();resetBarcode()});
photo.addEventListener('load',()=>{barcodeButton.hidden=!photoUrl||photo.hidden||!lens.open||typeof window.BarcodeDetector!=='function'});
barcodeButton.addEventListener('click',async()=>{if(barcodeButton.disabled||photo.hidden||!lens.open)return;const ticket=++barcodeRun;barcodeButton.disabled=true;barcodeResult.textContent='Reading locally…';try{const detector=new window.BarcodeDetector(),codes=await detector.detect(photo);if(ticket!==barcodeRun||!lens.open||photo.hidden)return;const values=[...new Set(codes.map(c=>String(c.rawValue||'').slice(0,120)).filter(Boolean))].slice(0,3);barcodeResult.textContent=values.length?'Barcode text: '+values.join(' · ')+'. This does not identify or verify the medicine.':'No readable barcode found. Enter the name printed on the package.'}catch{if(ticket===barcodeRun&&lens.open&&!photo.hidden)barcodeResult.textContent='Barcode reading is unavailable on this device.'}finally{if(ticket===barcodeRun)barcodeButton.disabled=false}});
$('#printQuestions').addEventListener('click',()=>{const lines=checkedQuestions().map(c=>({en:c.nextElementSibling.firstChild.textContent,fil:c.nextElementSibling.querySelector('small')?.textContent||''}));if(!lines.length)return;const previous=$('#questionPrint');previous?.remove();const page=node('article');page.id='questionPrint';page.append(node('h1','','Questions for my care team'));const list=node('ol');for(const line of lines){const li=node('li');li.append(node('p','',line.en),node('p','',line.fil));list.append(li)}page.append(list,node('p','','Bring these questions to your pharmacist or clinician.'));document.body.append(page);document.body.classList.add('printing-questions');const clean=()=>{page.remove();document.body.classList.remove('printing-questions')};window.addEventListener('afterprint',clean,{once:true});try{window.print()}catch{clean();$('#questionStatus').textContent='Printing unavailable. Use Copy selected questions instead.'}});

/* CareVault: opt-in local encryption. The existing storage key changes atomically from
   a plaintext workspace to one authenticated envelope; the passphrase is never persisted. */
const vaultSetup=$('#vaultSetup'),vaultLock=$('#vaultLock');
function paintVaultSave(){const el=$('#vaultSaveStatus');el.hidden=!vaultEnvelope||!vaultSession||!pendingWrites;$('#lockVault').disabled=!vaultSession||vaultBusy||pendingWrites>0}
function paintVault(){const enabled=!!vaultEnvelope;$('#vaultSummary').textContent=enabled?'Encrypted on this device':'Local encryption is off';$('#openVault').hidden=enabled;$('#vaultDetail').hidden=!enabled;$('#lockVault').disabled=!vaultSession||vaultBusy||pendingWrites>0;document.body.dataset.vaultLocked=String(enabled&&!vaultSession);paintVaultSave()}
function vaultStatus(id,message){$('#'+id).textContent=message}
function clearSetup(){$('#vaultSetupForm').reset();vaultStatus('vaultSetupStatus','')}
$('#openVault').addEventListener('click',()=>{if(vaultEnvelope||vaultBusy)return;if(storageIssue||storageUnsaved||pendingWrites){notify('Resolve the storage notice before enabling CareVault.');return}clearSetup();vaultSetup.showModal()});
$('#closeVaultSetup').addEventListener('click',()=>{if(!vaultBusy)vaultSetup.close()});vaultSetup.addEventListener('cancel',e=>{if(vaultBusy)e.preventDefault()});vaultSetup.addEventListener('close',()=>{if(!vaultSetup.open)clearSetup()});
$('#vaultSetupForm').addEventListener('submit',async e=>{e.preventDefault();if(vaultBusy||vaultEnvelope||storageIssue||storageUnsaved||pendingWrites)return;const pass=$('#vaultNewPass').value,confirmPass=$('#vaultConfirmPass').value;if(pass!==confirmPass){vaultStatus('vaultSetupStatus','The passphrases do not match.');return}if(pass.length<12||pass.length>128||!$('#vaultConsent').checked)return;$('#vaultNewPass').value='';$('#vaultConfirmPass').value='';vaultBusy=true;$('#enableVault').disabled=true;$('#closeVaultSetup').disabled=true;vaultStatus('vaultSetupStatus','Encrypting and verifying the workspace…');const snapshot=JSON.stringify(state);try{const result=await createVault(JSON.parse(snapshot),pass);if(!vaultSetup.open||JSON.stringify(state)!==snapshot||!commitRaw(JSON.stringify(result.envelope)))throw Error('Workspace changed or storage unavailable');vaultEnvelope=result.envelope;vaultSession=result.session;lastActivity=Date.now();storageUnsaved=false;paintStorageStatus();vaultSetup.close();notify('CareVault enabled. Keep your passphrase safe.')}catch{paintStorageStatus();vaultStatus('vaultSetupStatus','Could not enable CareVault. Existing saved records were not intentionally changed. Check storage and try again.')}finally{vaultBusy=false;$('#enableVault').disabled=false;$('#closeVaultSetup').disabled=false;paintVault()}});
vaultLock.addEventListener('cancel',e=>e.preventDefault());
$('#vaultUnlockForm').addEventListener('submit',async e=>{e.preventDefault();if(vaultBusy||!vaultEnvelope||vaultSession)return;const pass=$('#vaultUnlockPass').value;$('#vaultUnlockPass').value='';vaultBusy=true;$('#unlockVault').disabled=true;$('#vaultUnlockPass').disabled=true;$('#vaultUnlockForm').setAttribute('aria-busy','true');vaultStatus('vaultUnlockStatus','Unlocking…');try{const result=await unlockVault(vaultEnvelope,pass);if(localStorage.getItem(STORE)!==savedSnapshot){storageIssue='conflict';throw Error('Vault changed')}const extension=readAscension(result.state.ascension);if(!extension)throw Error('Invalid care workspace');state={...fresh(),...result.state,ascension:extension};vaultSession=result.session;lastActivity=Date.now();vaultLock.close();paintVault();render();notify('Workspace unlocked')}catch{vaultStatus('vaultUnlockStatus',storageIssue==='conflict'?'The vault changed in another window. Reopen Nainom.':'Could not unlock. Check your passphrase or the saved vault.')}finally{vaultBusy=false;$('#unlockVault').disabled=false;$('#vaultUnlockPass').disabled=false;$('#vaultUnlockForm').removeAttribute('aria-busy');paintVault();if(vaultLock.open)$('#vaultUnlockPass').focus({preventScroll:true})}});
function lockWorkspace(manual=false){if(!vaultSession||vaultBusy||backupBusy||clearBusy||storageRetryBusy||pendingWrites||storageUnsaved||storageIssue||document.querySelector('dialog[open]')){if(manual)notify('Finish editing and saving before locking.');return false}document.body.dataset.vaultLocked='true';vaultSession=null;state=fresh();location.reload();return true}
$('#lockVault').addEventListener('click',()=>lockWorkspace(true));
// Avoid showing an old unlocked workspace from the browser back-forward cache.
window.addEventListener('pagehide',event=>{if(event.persisted&&vaultSession)document.body.dataset.vaultLocked='true'});
window.addEventListener('pageshow',event=>{if(event.persisted&&vaultSession){if(!lockWorkspace()){document.body.dataset.vaultLocked='false';notify('Finish editing and saving before locking.')}}});
for(const type of ['pointerdown','keydown','input'])document.addEventListener(type,()=>{lastActivity=Date.now()},{capture:true,passive:true});
function idleLock(){if(vaultSession&&Date.now()-lastActivity>=state.ascension.lockMinutes*60000)lockWorkspace()}
setInterval(()=>{if(!document.hidden)idleLock()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)idleLock()});
paintVault();if(vaultEnvelope&&!vaultSession){$('#appIntro').hidden=true;vaultLock.showModal()}

// Ascension: all personal-like example data shares the existing encrypted workspace.
$('#ascGroupFilter').addEventListener('change',filterCabinet);
const canUseAscension=()=>!clearBusy&&!vaultBusy&&!(vaultEnvelope&&!vaultSession)&&storageIssue!=='unreadable'&&storageIssue!=='conflict';
async function rotateAscensionPass(oldPass,nextPass){if(!vaultSession||vaultBusy||pendingWrites||storageUnsaved||storageIssue||backupBusy)throw Error('Finish saving first');vaultBusy=true;paintVaultSave();const snapshot=JSON.stringify(state);try{await unlockVault(vaultEnvelope,oldPass);const rotated=JSON.parse(snapshot);rotated.ascension.lastRotation=dayKey();const next=await createVault(rotated,nextPass);if(JSON.stringify(state)!==snapshot||!commitRaw(JSON.stringify(next.envelope)))throw Error('Workspace changed');vaultEnvelope=next.envelope;vaultSession=next.session;state=rotated;lastActivity=Date.now()}finally{vaultBusy=false;paintVaultSave();paintStorageStatus()}}
function updatePrivacyCurtain(){const concealed=!!vaultSession&&state.ascension.privacy&&document.hidden;document.body.classList.toggle('asc-privacy',concealed);$('#ascPrivacyCurtain').setAttribute('aria-hidden',String(!concealed))}document.addEventListener('visibilitychange',updatePrivacyCurtain);
const alerts=setupAlerts({getState:()=>state,canUse:()=>canUseAscension()&&!storageUnsaved&&!pendingWrites&&!storageIssue&&localStorage.getItem(STORE)===savedSnapshot,notify,visit:visitDate});
ascensionUI=initAscension({getState:()=>state,commit:change,navigate,editor,notify,uid,canUse:canUseAscension,hasVault:()=>!!vaultSession,rotatePass:rotateAscensionPass,getMetrics:()=>({...localMetrics}),openGuide:openOfflineGuide,openLens:()=>$('#openLens').click()});
// Separate package records: counted units are independent of the stock counter.
const packageSheet=$('#packageSheet'),packageForm=$('#packageForm');let packageMedicine=null;
function packageEditable(){const m=state.meds.find(m=>m.id===packageMedicine);return canUseAscension()&&m&&!scheduleEnded(m,dayKey())?m:null}
function resetPackageForm(){packageForm.reset();packageForm.elements.entryId.value='';$('#packageSave').textContent='Add package'}
function renderPackages(){const m=packageEditable(),list=$('#packageRows');list.replaceChildren();if(!m)return;$('#packageMedicineName').textContent=m.name;const entries=m.packageEntries||[];$('#packageCount').textContent=entries.length+' of 50 package records';if(!entries.length)empty(list,'No individual packages recorded.');for(const p of entries){const row=node('div','asc-row'),copy=node('div');copy.append(node('strong','',p.label),node('small','',[p.units+' counted units',p.lot?'Lot '+p.lot:'',p.expiry?'Expiry '+p.expiry:''].filter(Boolean).join(' · ')));const edit=node('button','','Edit'),remove=node('button','','Remove');edit.type=remove.type='button';edit.addEventListener('click',()=>{if(!packageEditable())return;for(const k of ['label','lot','expiry','units'])packageForm.elements[k].value=p[k]??'';packageForm.elements.entryId.value=p.id;$('#packageSave').textContent='Save package';packageForm.elements.label.focus()});remove.addEventListener('click',()=>{const current=packageEditable();if(!current||!confirm('Remove this package reference?'))return;current.packageEntries=current.packageEntries.filter(x=>x.id!==p.id);resetPackageForm();change('Package removed');renderPackages()});row.append(copy,edit,remove);list.append(row)}}
function openPackages(id){packageMedicine=id;if(!packageEditable())return;resetPackageForm();renderPackages();packageSheet.showModal()}
packageForm.addEventListener('submit',e=>{e.preventDefault();const m=packageEditable();if(!m)return;const f=packageForm.elements,p={id:f.entryId.value||uid(),label:f.label.value.trim(),lot:f.lot.value.trim(),expiry:f.expiry.value||null,units:f.units.valueAsNumber};const entries=[...(m.packageEntries||[])],i=entries.findIndex(x=>x.id===p.id);if(i>=0)entries[i]=p;else entries.push(p);if(!validPackageEntries(entries)){notify('Check package details and the 50-package limit.');return}m.packageEntries=entries;resetPackageForm();change('Package saved');renderPackages()});
$('#packageCancelEdit').addEventListener('click',resetPackageForm);packageSheet.addEventListener('close',()=>{packageMedicine=null;resetPackageForm();$('#packageRows').replaceChildren()});

// Keep jump links usable for keyboards, screen readers and touch.
for (const b of $$('[data-jump]')) b.addEventListener('click',()=>{
 const target=document.getElementById(b.dataset.jump);
 if (!target.matches('button,input')) target.tabIndex=-1;
 target.focus({preventScroll:true});
 target.scrollIntoView({block:'start',behavior:'instant'});
});
const settingsQuery=$('#findSettings');
function findSettings(){
 const words=settingsQuery.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 let matches=0;
 for(const group of $$('#settings .setting-group')) {
  const heading=group.querySelector('h2').textContent;
  const visible=words.every(w=>(heading+' '+group.textContent).toLowerCase().includes(w));
  group.hidden=!visible;
  if (visible) matches++;
 }
 $('.apex-settings-index').hidden=!!words.length;$('#stylePreview').hidden=!!words.length;
 $('#settingMatches').textContent=!words.length?'':matches?matches+' matching section'+(matches===1?'':'s'):'No matching sections. Try “theme” or “backup”.';
}
settingsQuery.addEventListener('input',findSettings);
document.addEventListener('nainom:routechange',()=>{if(active!=='settings'&&settingsQuery.value){settingsQuery.value='';findSettings()}});

refreshCoast=setupCoast({getState:()=>state,getDate:()=>date,visit:visitDate,canUse:canUseAscension,timeText,openSupplyEditor:openStock,openPackages});

setupReview({getState:()=>state,canUse:canUseAscension,visitSlot,openStock,timeText,change});
