import {dayKey,shift,schedule,logKey} from './engine.mjs';

const key='nainom.alerts.v1', tag='nainom-review', minute=60000;
const messages=[
 'Have you taken your medicine yet?', 'Did you already take your medicine?',
 'Have you logged your medicine today?', 'A medicine entry is still open.',
 'Have you checked your medicine record?', 'Is your medicine log up to date?',
 'Already taken your medicine? Check your log.', 'A scheduled medicine has no entry yet.',
 'Did you record your last dose?', 'A little reminder to check your medicine log.',
 'Have you marked your medicine as taken?', 'Time to review your medicine record.'
];
const privateMessages=['A scheduled check-in is ready.','Have you checked your schedule?',
 'A check-in is still open.','Is your log up to date?', 'A quick reminder to review your day.'];

export function notice(index,explicit){
 const list=explicit?messages:privateMessages;
 return list[index%list.length]+(explicit?' Check your record before taking anything.':' Open Nainom to review.');
}

// Group simultaneous times. Never turn a missing log into a dosing instruction.
const cadence=id=>id==='early'?[5,15]:id==='spaced'?[30,60]:[15,45];
export function pending(state,now,since,repeats,delay){
 const [first,last]=cadence(delay);
 const today=dayKey(new Date(now)), times=new Set(), reviews=new Set();
 if(repeats)for(const med of state.meds)for(const check of med.checks||[]){
  const age=(now-check.at)/minute;
  // Opt in to upcoming follow-ups, even for a flag created before enabling alerts.
  const due=age>=last?last:first;
  if(age>=due&&age<=last+10&&check.at+due*minute>=since)reviews.add(check.at);
 }
 for(const day of [shift(today,-1),today]){
  for(const slot of schedule(state.meds,day)){
   if(state.logs[logKey(day,slot.id)]||slot.checks?.some(c=>c.day===day&&c.time===slot.time))continue;
   const at=Date.parse(day+'T'+slot.time+':00');
   if(at>=since&&at<=now&&now-at<=(repeats?last+10:10)*minute)times.add(at);
  }
 }
 return [...reviews].map(at=>({at:'review-'+at,stage:now-at>=last*minute?2:1,review:true})).concat([...times].map(at=>{
  const age=(now-at)/minute;
  return {at,stage:repeats&&age>=last?2:repeats&&age>=first?1:0};
 }));
}

// Generate one short, downloadable PCM bell motif locally.
export function chime(){
 const rate=24000,n=rate*1.6,buffer=new ArrayBuffer(44+n*2),v=new DataView(buffer);
 const word=(i,s)=>[...s].forEach((c,j)=>v.setUint8(i+j,c.charCodeAt(0)));
 const u=(i,x)=>v.setUint32(i,x,true),h=(i,x)=>v.setUint16(i,x,true);
 word(0,'RIFF');u(4,36+n*2);word(8,'WAVEfmt ');u(16,16);h(20,1);h(22,1);
 u(24,rate);u(28,rate*2);h(32,2);h(34,16);word(36,'data');u(40,n*2);
 for(const [start,hz,volume] of [[0,587.33,.34],[.17,880,.26],[.39,739.99,.32]]){
  for(let i=start*rate;i<n;i++){
   const t=i/rate-start,a=t*hz*Math.PI*2;
   const env=Math.min(1,t*100,(n-i)/1200)*Math.exp(-4.9*t);
   const sample=volume*env*(Math.sin(a)+.17*Math.sin(a*2.01)*Math.exp(-6*t));
   v.setInt16(44+i*2,v.getInt16(44+i*2,true)+sample*32767,true);
  }
 }
 return buffer;
}

export function setupAlerts({getState,canUse,notify,visit}){
 const $=id=>document.getElementById(id),button=$('alertEnable'),status=$('alertStatus');
 const read=()=>JSON.parse(localStorage.getItem(key)||'null');
 const save=p=>localStorage.setItem(key,JSON.stringify(p));
 let sound;
 try{
  sound=new Audio(URL.createObjectURL(new Blob([chime()],{type:'audio/wav'})));
  $('alertDownload').href=sound.src;
 }catch{
  $('alertDownload').hidden=$('alertListen').disabled=$('bell').disabled=true;
 }
 function ring(){sound.currentTime=0;return sound.play()}
 $('alertListen').onclick=()=>ring().catch(()=>status.textContent='Sound unavailable. Check your media volume.');
 const delay=$('reviewDelay');
 function preview(){
  const [first,last]=cadence(delay.value);
  delay.disabled=!$('repeats').checked;
  $('alertPreview').textContent=delay.disabled?'One scheduled alert. No follow-ups.':
   'Example · A 9:00 AM entry gets follow-ups at 9:'+String(first).padStart(2,'0')+' and '+(last===60?'10:00':'9:'+last)+' AM if still open. Only upcoming alerts are included.';
 }
 const options=['explicit','repeats','bell'];
 function paint(){
  const p=read();
  button.textContent=p?'Turn off reminders':'Enable phone reminders';
  for(const id of options)$(id).checked=p?p[id]:id!=='explicit';
  delay.value=p?.delay==='early'||p?.delay==='spaced'?p.delay:'standard';
  preview();
  status.textContent=p?(window.Notification?.permission==='granted'?'On while Nainom is running and unlocked.':'Paused. Allow notifications in your browser settings.'):'Off on this device.';
 }
 const registration=()=>navigator.serviceWorker?.getRegistration();
 async function dismiss(reg){
  for(const item of await reg?.getNotifications?.({tag})||[])item.close();
 }
 async function stop(){
  localStorage.removeItem(key);sound?.pause();paint();await dismiss(await registration());
 }
 let busy=false;
 button.onclick=async()=>{
  if(busy||!canUse())return;
  busy=button.disabled=true;
  try{
   if(read()){await stop();return}
   if(!window.Notification||!navigator.serviceWorker)throw Error();
   const permission=await Notification.requestPermission();
   if(permission!=='granted'){status.textContent='Notifications blocked. Allow them in your phone or browser settings.';return}
   const reg=await registration();
   if(!reg?.active||!reg.showNotification)throw Error();
   if(!canUse()||!$('ascReminder').open)return;
   save({since:Math.floor(Date.now()/minute)*minute,index:0,seen:{},delay:delay.value,
    ...Object.fromEntries(options.map(id=>[id,$(id).checked]))});
   paint();tick();
  }catch{status.textContent='Could not enable alerts. Try the installed app or use calendar alerts.'}
  finally{busy=button.disabled=false}
 };
 for(const id of [...options,'reviewDelay'])$(id).onchange=()=>{
  try{
   const p=read();
   if(p){save({...p,...(id==='reviewDelay'?{delay:delay.value}:{[id]:$(id).checked})});tick()}
   preview();
  }catch{status.textContent='Could not save alert preferences.'}
 };
 async function check(){
  if(!read()||!canUse()||window.Notification?.permission!=='granted')return;
  const reg=await registration(),p=read();
  if(!reg||!p||!canUse())return;
  const now=Date.now(),items=pending(getState(),now,p.since,p.repeats,p.delay);
  if(!items.length){
   if(p.last){delete p.last;p.seen={};save(p);await dismiss(reg)}
   return;
  }
  if(!items.some(({at,stage})=>(p.seen[at]??-1)<stage)||now-p.last<minute)return;
  const body=items.some(i=>i.review)
   ?(p.explicit?'Unsure about a dose? Check with a pharmacist or prescriber before taking more.':'An entry needs review. Open Nainom to check.')
   :notice(p.index,p.explicit),custom=p.bell&&sound&&!document.hidden&&navigator.userActivation?.hasBeenActive;
  const next={...p,last:now,index:p.index+1,seen:Object.fromEntries(items.map(({at,stage})=>[at,stage]))};
  save(next);
  try{
   await reg.showNotification('Nainom',{body,icon:'./icon-192.png',tag,renotify:true,...(custom?{silent:true}:{})});
   if(!read()||!canUse()){await dismiss(reg);return}
   if(!document.hidden){notify(body);if(custom)ring().catch(()=>status.textContent='Alert shown. Tap Play chime to enable audio.')}
  }catch{
   if(read()?.last===now)save(p);
   status.textContent='Phone notification failed. Check permissions or use calendar alerts.';
  }
 }
 let checking=false;
 async function tick(){
  if(checking)return;
  checking=true;
  try{
   if(!read())return;
   if(navigator.locks)await navigator.locks.request(key,check);else await check();
  }catch{status.textContent='Reminders unavailable. Check device storage and permissions.'}
  finally{checking=false}
 }
 try{paint()}catch{button.disabled=true;status.textContent='Local storage unavailable.'}
 window.addEventListener('storage',e=>{if(e.key===key||!e.key)paint()});
 navigator.serviceWorker?.addEventListener('message',e=>{
  if(e.data?.type==='NAINOM_REVIEW'&&canUse()&&!document.querySelector('dialog[open]'))visit(dayKey());
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
 document.addEventListener('nainom:confirm',tick);
 setInterval(tick,15000);tick();
 return {stop};
}
