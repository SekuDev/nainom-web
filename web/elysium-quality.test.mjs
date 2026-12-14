import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {freshAscension} from './ascension-data.mjs';
import {dayKey,shift,logKey} from './engine.mjs';
import {validateBackup} from './backup.mjs';

const now=dayKey(),past=shift(now,-3),future=shift(now,2);
const a={id:'audit-a',name:'Sample medicine A',dose:'Sample amount',time:'08:00',start:past,interval:1,group:'Routine',stock:{remaining:3,threshold:5,refill:future,expiry:shift(now,20)},packageEntries:[{id:'audit-box',label:'Sample package',lot:'A1',expiry:shift(now,20),units:4}]};
const b={id:'audit-b',name:'Sample medicine B',dose:'Sample amount',time:'18:30',start:past,interval:1};
const ended={...b,id:'audit-ended',name:'Ended schedule',end:now};
const ascension={...freshAscension(),appointments:[{id:'visit',title:'Sample visit',day:now,time:'10:00',done:false}],expenses:[{id:'cost',title:'Sample purchase',day:now,centavos:12550}],measurements:[{id:'weight',kind:'weight',day:now,value:65,unit:'kg',second:null}],careNotes:[{id:'care',kind:'general',day:now,text:'Sample care note'}],profiles:[{id:'family',name:'Sample profile',tasks:[{id:'task',title:'Sample task',day:future,done:false}]}],stockHistory:[{id:'stock',name:a.name,day:now,remaining:3}],bookmarks:[{id:'a1234567-1234-1234-1234-123456789012',title:'Saved sample label'}]};
const fixture={meds:[a,b,ended],logs:{[logKey(now,a.id)]:{id:a.id,day:now,name:a.name,dose:a.dose,time:a.time,recorded:new Date().toISOString()}},notes:[{id:'note',day:now,text:'Sample journal note'}],ascension};
assert.ok(validateBackup(fixture),'audit fixture must validate');
const results=new Map(),errors=[];
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:320,height:844},reducedMotion:'reduce',serviceWorkers:'allow'});
await context.addInitScript(state=>{Object.defineProperty(navigator,'standalone',{configurable:true,value:true});localStorage.setItem('nainom.practice.notice.v1','1');if(!localStorage.getItem('nainom.web.sample.v1'))localStorage.setItem('nainom.web.sample.v1',JSON.stringify(state))},fixture);
const page=await context.newPage();page.setDefaultTimeout(3500);page.on('pageerror',e=>errors.push(e.message));
function record(id,ok,detail){const old=results.get(id);results.set(id,{id,ok:!!ok&&(!old||old.ok),detail:old&&!old.ok?old.detail:detail})}
async function check(id,fn,description){try{await fn();record(id,true,description)}catch(e){record(id,false,String(e.message||e).slice(0,240))}}
async function nav(id){await page.locator('#dock [data-nav='+id+']').click();await page.locator('#'+id).waitFor()}
async function open(id,trigger){await page.locator(trigger).first().click();await page.locator('#'+id).waitFor()}
async function close(id){await page.locator('#'+id+' [data-close-sheet]').first().click();await page.locator('#'+id).waitFor({state:'hidden'})}
const layout=async scope=>{
 const problems=await scope.evaluate(el=>{
  const r=el.getBoundingClientRect(),bad=[];
  if(!r.width||r.left< -1||r.right>innerWidth+1)bad.push('scope outside viewport');
  for(const e of [el,...el.querySelectorAll('button,input,select,textarea,label,a,h2,h3,p,summary')]){
   const s=getComputedStyle(e),b=e.getBoundingClientRect();
   if(!b.width||!b.height||s.visibility==='hidden'||e.closest('[hidden]'))continue;
   if(s.position==='absolute'&&s.opacity==='0')continue;
   if(e.classList.contains('visually-hidden')&&b.width<=2&&b.height<=2&&s.clipPath!=='none')continue;
   let scroller=e.parentElement;
   while(scroller&&scroller!==el.parentElement&&!['scroll','auto'].includes(getComputedStyle(scroller).overflowX))scroller=scroller.parentElement;
   if((b.left< -1||b.right>innerWidth+1)&&(!scroller||scroller===el.parentElement))bad.push((e.id||e.tagName)+' crosses viewport');
   if(e.matches('button,label,p,h2,h3,summary')&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+3&&!['auto','scroll'].includes(s.overflowX)){
    if(e.classList.contains('asc-quick-tile')){
     // The clipped decorative ::after can extend beyond the card. Check real text, not the ornament.
     const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let node;
     while(node=walker.nextNode()){if(!node.textContent.trim())continue;const range=document.createRange();range.selectNodeContents(node);for(const t of range.getClientRects())if(t.width&&(t.left<b.left-1||t.right>b.right+1))bad.push('shortcut text clipping');}
    }else bad.push((e.id||e.tagName)+' horizontal clipping');
   }
  }return bad.slice(0,6);
 });
 assert.deepEqual(problems,[]);
};
const keyboard=async scope=>{
 const info=await scope.evaluate(root=>{
  const selector='button,input:not([type=hidden]),select,textarea,a[href],summary,[tabindex][role=region]';
  const nodes=[...(root.matches(selector)?[root]:[]),...root.querySelectorAll(selector)].filter(el=>{const s=getComputedStyle(el),r=el.getBoundingClientRect();return !el.disabled&&r.width&&r.height&&s.visibility!=='hidden'&&!el.closest('[hidden],[aria-hidden=true]')});
  const problems=[];for(const el of nodes){
   const explicit=el.getAttribute('aria-label')||(el.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>document.getElementById(id)?.textContent||'').join(' ').trim();
   const labels=Array.from(el.labels||[]).map(l=>l.textContent).join(' ');
   const text=el.matches('button,a,summary')?el.innerText:'';
   const name=(explicit||labels||text||el.title||'').trim();
   const id=el.id||el.tagName;
   if(!name)problems.push(id+' lacks a name');
   if(el.tabIndex<0)problems.push(id+' not keyboard reachable');
   try{el.focus({preventScroll:true});if(document.activeElement!==el)problems.push(id+' not focusable')}catch{problems.push(id+' focus threw')}
  }return {n:nodes.length,problems:problems.slice(0,8)};
 });
 assert.ok(info.n>0,'no enabled controls in scope');assert.deepEqual(info.problems,[]);
};
const reduced=async scope=>{
 assert.ok(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
 assert.equal(await scope.evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0);
};
// Sample the actual rendered dark background beneath visible text. This is a scoped
// readability check, not a complete WCAG conformance assessment.
async function darkContrast(scope){
 await scope.scrollIntoViewIfNeeded();
 const samples=await scope.evaluate(root=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const rgba=c=>{ctx.clearRect(0,0,1,1);ctx.fillStyle='#000';ctx.fillStyle=c;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data]};
  const inView=(r,el)=>{if(r.width<4||r.height<5||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight)return false;const hit=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return hit&&(hit===el||el.contains(hit)||hit.contains(el)||(hit.id==='lensFile'&&Number(getComputedStyle(hit).opacity)===0&&el.closest('.lens-file-button')?.contains(hit)))};
  const points=[];
  const add=(r,el,style,tag)=>{
   if(!inView(r,el))return;const color=rgba(style.color);if(color[3]<180)return;
   const size=parseFloat(style.fontSize),weight=parseInt(style.fontWeight)||400;
   points.push({tag:tag.slice(0,48),color,threshold:size>=24||size>=18.66&&weight>=700?3:4.5,coords:[.18,.5,.82].map(t=>[Math.floor(r.left+r.width*t),Math.floor(r.top+r.height*.5)])});
  };
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;
  while(node=walker.nextNode()){
   const el=node.parentElement;if(!el||!node.textContent.trim()||el.closest('[hidden],.visually-hidden,svg,script,style,[aria-hidden=true],button:disabled'))continue;
   const s=getComputedStyle(el);if(s.visibility!=='visible'||s.display==='none'||Number(s.opacity)<.9)continue;
   const range=document.createRange();range.selectNodeContents(node);for(const r of range.getClientRects())add(r,el,s,node.textContent.trim());
   if(points.length>=24)break;
  }
  for(const el of [root,...root.querySelectorAll('input,textarea,select')]){
   if(!el.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),textarea,select')||el.disabled||el.closest('[hidden],.visually-hidden'))continue;
   const r=el.getBoundingClientRect(),s=getComputedStyle(el),style=!el.value&&el.placeholder?getComputedStyle(el,'::placeholder'):s;
   if(!el.value&&!el.placeholder)continue;const inset=12;
   add({left:r.left+inset,right:r.right-inset,top:r.top+4,bottom:r.bottom-4,width:r.width-inset*2,height:r.height-8},el,style,el.id||el.name||el.tagName);
  }
  return points.slice(0,32);
 });
 assert.ok(samples.length,'no visible readable text sampled');
 const style=await page.addStyleTag({content:'html body *{-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important} html body *::placeholder{-webkit-text-fill-color:transparent!important;text-shadow:none!important}'});
 const saved=await page.evaluate(()=>{const entries=[];for(const el of document.querySelectorAll('body *')){if(el instanceof SVGElement||!el.getClientRects().length)continue;entries.push([el,el.getAttribute('style')]);el.style.setProperty('-webkit-text-fill-color','transparent','important');el.style.setProperty('text-shadow','none','important')}window.__elysiumHiddenText=entries;return entries.length});
 let png;try{png=PNG.sync.read(await page.screenshot({animations:'disabled',caret:'hide',scale:'css'}))}finally{await page.evaluate(()=>{for(const [el,old] of window.__elysiumHiddenText||[])old===null?el.removeAttribute('style'):el.setAttribute('style',old);delete window.__elysiumHiddenText});await style.evaluate(el=>el.remove())}
 const lum=rgb=>rgb.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
 let min=Infinity;const bad=[];
 for(const s of samples){
  for(const [x,y] of s.coords){if(x<0||y<0||x>=png.width||y>=png.height)continue;const i=(y*png.width+x)*4,bg=[...png.data.slice(i,i+3)],alpha=s.color[3]/255,fg=s.color.slice(0,3).map((v,j)=>v*alpha+bg[j]*(1-alpha));const a=lum(fg),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);min=Math.min(min,ratio);if(ratio<s.threshold-.04)bad.push(s.tag+' '+ratio.toFixed(2)+':1');}
 }
 assert.ok(Number.isFinite(min),'no measurable samples');assert.deepEqual([...new Set(bad)].slice(0,6),[]);
}
// The composition checks below verify particular refinements rather than
// inferring design completion merely from the existence of an element.
async function composition(id,selector,test,description){
 await check(id,async()=>{
  const el=page.locator(selector).first();await el.waitFor({state:'visible'});
  const report=await el.evaluate((root,config)=>{
   const s=getComputedStyle(root),b=root.getBoundingClientRect(),num=x=>parseFloat(x)||0;
   const value=config.prop==='width'?b.width:config.prop==='height'?b.height:num(s[config.prop]);
   const failures=[];
   if(config.min!=null&&value<config.min-.1)failures.push(config.prop+' '+value);
   if(config.child){const items=[...root.querySelectorAll(config.child)].filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height&&!e.closest('[hidden]'));if(!items.length)failures.push('no visible children');for(const e of items){const t=getComputedStyle(e),r=e.getBoundingClientRect();if(config.childMinHeight&&r.height<config.childMinHeight-.1)failures.push('short '+(e.id||e.tagName));if(config.childGap&&num(t.rowGap)<config.childGap)failures.push('gap '+(e.id||e.tagName));}}
   return failures;
  },test);
  assert.deepEqual(report,[]);await layout(el);
 },description);
}
const compositions={
 0:['.asc-brief',{prop:'marginBottom',min:16},'greeting separates the heading from progress with a 16px rhythm'],
 10:['.home-summary .statline',{prop:'columnGap',min:7,child:':scope > div',childMinHeight:36},'progress uses separated stat cards with readable vertical padding'],
 20:['#week',{prop:'columnGap',min:2,child:'.day',childMinHeight:50},'seven date cells retain 50px touch height'],
 30:['#filters',{prop:'paddingTop',min:4,child:'button',childMinHeight:44},'schedule filters grouped in one padded surface with 44px actions'],
 40:['#nextDose',{prop:'paddingTop',min:13,child:'#nextDoseMark',childMinHeight:44},'next dose has separated summary and full-height action'],
 60:['#ascQuick',{prop:'columnGap',min:8,child:'.asc-quick-tile',childMinHeight:66},'quick actions use spaced tool cards with distinct labels'],
 70:['.asc-agenda-link',{prop:'height',min:66},'agenda link has a distinct two-line action surface'],
 90:['#supplyPanel .section-head',{prop:'columnGap',min:10,child:'button',childMinHeight:44},'supply section keeps heading and cabinet action separate'],
 100:['.cabinet-search',{prop:'height',min:50},'medicine search has a dedicated 50px input surface'],
 110:['.asc-cabinet-tools',{prop:'columnGap',min:9,child:':scope > button',childMinHeight:46},'collection controls retain distinct spacing and full-height action'],
 120:['#cabinetList',{prop:'rowGap',min:12,child:'.medicine-card',childMinHeight:44},'active medicine cards separated by a 12px rhythm'],
 130:['#stockOverview',{prop:'paddingTop',min:13},'low-stock notice visually distinct from medicine cards'],
 200:['.journal-week',{prop:'paddingTop',min:16},'weekly chart uses a padded reading surface'],
 220:['#notes',{prop:'rowGap',min:10},'journal notes have separate reading rows'],
 240:['#journalPeriodTrigger',{prop:'height',min:44},'period picker remains a dedicated full-height control'],
 250:['#ascMeasurements',{prop:'rowGap',min:4,child:'.asc-row',childMinHeight:44},'measurement rows use individual readable surfaces'],
 260:['#ascCareNotes',{prop:'rowGap',min:4,child:'.asc-row',childMinHeight:44},'care notes use distinct readable rows'],
 270:['#ascTasks',{prop:'rowGap',min:4,child:'.asc-row',childMinHeight:44},'family task rows separate text and actions'],
 280:['#ascPlanner .apex-sheet-index',{prop:'columnGap',min:8,child:'button',childMinHeight:44},'planner navigation groups section actions'],
 290:['.ely-report-total',{prop:'paddingTop',min:15},'report preview foregrounds selected count in a distinct panel'],
 300:['#guideList',{prop:'rowGap',min:4,child:'.medicine-row',childMinHeight:65},'medicine browse rows have a consistent reading rhythm'],
 310:['#apexLetter',{prop:'height',min:44},'letter filter has full-height selection surface'],
 330:['#medicineReader .label-section',{prop:'paddingTop',min:14},'official label sections provide padded reading blocks'],
 400:['#lensSheet .lens-file-button',{prop:'height',min:48},'photo chooser has a full-height touch surface'],
 410:['#ascCamera',{prop:'height',min:48},'camera launch matches photo chooser touch size'],
 470:['#lensSheet .lens-text-step',{prop:'paddingTop',min:11},'printed detail entry has a separate contextual surface'],
 480:['#lensSheet .lens-name-step',{prop:'paddingTop',min:11},'manual name lookup has a separate contextual surface'],
 530:['.ely-switch-label:has(#ascContrast)',{prop:'paddingTop',min:12},'high contrast control includes explanatory text and generous spacing'],
 740:['#backupExport',{prop:'height',min:46},'encrypted export action has a distinct full-height button'],
 750:['#backupRestore',{prop:'height',min:46},'restore action has a distinct full-height button'],
 900:['#ascAppointmentForm',{prop:'paddingTop',min:11,child:'button.primary',childMinHeight:44},'appointment form uses a padded panel and dedicated save action'],
 910:['#ascExpenseForm',{prop:'paddingTop',min:11,child:'button.primary',childMinHeight:44},'expense form uses a padded panel and dedicated save action'],
 920:['#ascDatePicker .asc-month-nav',{prop:'marginBottom',min:14,child:'button',childMinHeight:44},'calendar month navigation separated from date cells'],
 930:['.asc-time-face',{prop:'paddingTop',min:24},'clock value has a separate prominent reading surface'],
 940:['#ascHealthForm',{prop:'paddingTop',min:11,child:'button.primary',childMinHeight:44},'measurement entry retains a dedicated save action'],
 950:['#ascProfileForm',{prop:'paddingTop',min:11,child:'button.primary',childMinHeight:44},'family profile creation has a distinct form surface'],
 960:['#ascReminder .ely-family-filter',{prop:'columnGap',min:10},'agenda filters align in a separate two-column group'],
 970:['.ely-switch-label:has(#ascCalendarNames)',{prop:'paddingTop',min:12},'calendar name-sharing consent is a separate readable control'],
 990:['#ascReport fieldset',{prop:'rowGap',min:10},'report selection separates each optional category']
};

async function inspect(base,selector,mode,keys=true){
 const scope=page.locator(selector).first();
 if(mode==='normal'&&compositions[base]){const [target,config,detail]=compositions[base];await composition(base+1,target,config,detail)}
 if(mode==='dark'){const targets={310:'#apexGuideTools',400:'.lens-file-button',480:'.lens-name-step',530:'.ely-switch-label:has(#ascContrast)',740:'#backupPass'};const target=targets[base]?page.locator(targets[base]).first():scope;if(await target.isVisible())await check(base+4,()=>darkContrast(target),'sampled visible text contrast in dark theme: '+(targets[base]||selector));return}
 if(mode==='offline'){if([320,400,410,480,740,750,820,980].includes(base))return;if(await scope.isVisible())await check(base+8,async()=>{assert.equal(await page.evaluate(()=>navigator.onLine),false);assert.ok(await scope.isVisible());const content=await scope.evaluate(el=>({text:el.innerText?.trim(),value:el.value,controls:el.querySelectorAll('button,input,select,textarea,a').length,tag:el.tagName}));assert.ok(content.text||content.value||content.controls||['INPUT','SELECT','TEXTAREA'].includes(content.tag));},'local surface available after offline reload: '+selector);return}
 if(!await scope.isVisible()){record(base+3,false,'scope not visible: '+selector);if(mode==='large'){record(base+5,false,'scope not visible: '+selector);if(keys)record(base+2,false,'scope not visible: '+selector)}return}
 await check(base+3,()=>layout(scope),'320px normal and large text: '+selector);
 if(mode==='large'){
  if(keys)await check(base+2,()=>keyboard(scope),'named, tabbable and focusable controls: '+selector);
  await check(base+5,()=>reduced(scope),'OS reduced motion: '+selector);
 }
}
const inspectAll=async(arr,mode)=>{for(const [base,selector,keys] of arr)await inspect(base,selector,mode,keys!==false)};
async function sheet(id,trigger,arr,mode,extra){try{await open(id,trigger);if(extra)await extra();await inspectAll(arr,mode)}catch(e){console.error('ELYSIUM_SCOPE_ERROR '+id+' '+String(e.message||e).slice(0,250));for(const [base,,keys] of arr){if(mode==='dark'||mode==='offline'){record(base+(mode==='dark'?4:8),false,'dialog flow could not finish');continue}record(base+3,false,'dialog flow could not finish');if(mode==='large'){record(base+5,false,'dialog flow could not finish');if(keys!==false)record(base+2,false,'dialog flow could not finish')}}}finally{if(await page.locator('#'+id).isVisible()){try{await close(id)}catch{await page.locator('#'+id).evaluate(el=>el.close())}}}}
try{
 await page.goto('http://127.0.0.1:8080/app');await page.waitForFunction(()=>document.documentElement.dataset.appReady==='true');assert.equal(await page.locator('#startupRecovery').isVisible(),false);
 for(const mode of ['normal','large','dark','offline']){
  await nav('settings');if(mode==='dark'){await page.locator('#settings button[data-theme=night]').click();assert.equal(await page.locator('body').getAttribute('data-theme'),'night')}else if(mode==='offline'){await page.locator('#settings button[data-theme=day]').click();await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:15000});await context.setOffline(true);await page.reload();await page.waitForFunction(()=>document.documentElement.dataset.appReady==='true');assert.equal(await page.evaluate(()=>navigator.onLine),false);await nav('settings')}else{await page.locator('#settings button[data-reading='+mode+']').click();assert.equal(await page.locator('body').getAttribute('data-reading'),mode)}
  await inspectAll([[500,'#settings button[data-theme=day]'],[510,'#settings button[data-theme=night]'],[540,'#settings button[data-reading=large]'],[550,'#settings button[data-glass=on]'],[560,'#settings button[data-glass=off]'],[820,'#checkUpdate',false],[760,'#exportRecords'],[770,'#settings [data-do=reset]'],[680,'#settings button[data-motion=off]'],[670,'#testSensory']],mode);
  await sheet('ascCustomize','#settings [data-asc-open=ascCustomize]',[[520,'#ascPalette'],[530,'#ascContrast'],[570,'#ascLayout'],[580,'#apexDesignPreview',false]],mode);
  await sheet('ascDiagnostics','#settings [data-asc-open=ascDiagnostics]',[[890,'#ascDiagnostics']],mode);
  await sheet('backupSheet','#openBackup',[[740,'#backupPass'],[750,'#backupRestore']],mode);
  await open('vaultSetup','#openVault');try{await inspect(700,'#vaultSetup',mode)}finally{await page.locator('#closeVaultSetup').click();await page.locator('#vaultSetup').waitFor({state:'hidden'})}
  await nav('today');
  await inspectAll([[0,'.asc-brief'],[10,'.home-summary',false],[20,'#week'],[40,'#nextDose'],[60,'#ascQuick'],[70,'.asc-agenda-link'],[90,'#supplyPanel']],mode);
  if(!await page.locator('#scheduleTools').isVisible())await page.locator('#openScheduleTools').click();
  await inspect(30,'#filters',mode);await page.locator('#openScheduleTools').click();
  await nav('cabinet');
  await inspectAll([[100,'.cabinet-search'],[110,'.asc-cabinet-tools'],[120,'#cabinetList'],[130,'#stockOverview',false]],mode);
  await page.locator('[data-cabinet-filter=ended]').click();await inspect(140,'#cabinetList',mode);await page.locator('[data-cabinet-filter=active]').click();
  await sheet('packageSheet','#cabinetList [data-do=packages]',[[150,'#packageSheet']],mode);
  await sheet('stockDialog','#cabinetList [data-do=stock]',[[170,'#stockForm [name=refill]'],[180,'#stockForm [name=expiry]']],mode);
  await nav('records');
  await inspectAll([[50,'#history',false],[200,'#weekBars',false],[210,'#heat'],[220,'#notes'],[230,'#journalQuery'],[240,'#journalPeriodTrigger']],mode);
  await sheet('ascPlanner','#records [data-asc-open=ascPlanner]',[[160,'#ascStockHistory',false],[280,'#ascPlanner .apex-sheet-index'],[900,'#ascAppointmentForm'],[910,'#ascExpenseForm']],mode,async()=>{
   await page.locator('#ascAppointmentForm .asc-picker-button').first().click();await page.locator('#ascPicker').waitFor();await inspect(920,'#ascDatePicker',mode);await page.locator('#ascPickerCancel').click();await page.locator('#ascPicker').waitFor({state:'hidden'});
   await page.locator('#ascAppointmentForm .asc-picker-button').nth(1).click();await page.locator('#ascPicker').waitFor();await inspect(930,'#ascTimePicker',mode);await page.locator('#ascPickerCancel').click();await page.locator('#ascPicker').waitFor({state:'hidden'});
  });
  await sheet('ascHealth','#records [data-asc-open=ascHealth]',[[250,'#ascMeasurements'],[260,'#ascCareNotes'],[940,'#ascHealthForm']],mode);
  await sheet('ascFamily','#records [data-asc-open=ascFamily]',[[270,'#ascTasks'],[950,'#ascProfileForm']],mode,async()=>{await page.locator('#ascProfiles button').filter({hasText:'Open'}).first().click()});
  await sheet('ascReport','#ascPrintReport',[[290,'#ascReportConfirm'],[990,'#ascReport fieldset']],mode);
  await nav('today');
  await sheet('ascReminder','#today [data-asc-open=ascReminder]',[[960,'#ascReminder .ely-family-filter'],[970,'#elyCalendarDays'],[980,'#ascTestNotification']],mode);
  await nav('explore');
  await inspectAll([[300,'#guideList'],[310,'#apexLetter'],[320,'#guideOnline']],mode);
  await sheet('ascLibrary','#explore [data-asc-open=ascLibrary]',[[360,'#ascBookmarks']],mode);
  await sheet('verifySheet','#openVerify',[[370,'#verifySheet']],mode);
  await sheet('questionsSheet','#openQuestions',[[380,'#questionList']],mode);
  await sheet('glossarySheet','#openGlossary',[[390,'#glossarySheet']],mode,async()=>{await page.locator('#glossarySheet summary').first().click()});
  await sheet('lensSheet','#openLens',[[400,'#lensFile',false],[410,'#ascCamera'],[470,'#ascPackageText'],[480,'#lensName']],mode);
  if(mode==='offline'){await page.locator('#guideQuery').fill('Alendronate');await page.locator('#guideOnline').click();await check(328,async()=>{await page.waitForFunction(()=>document.querySelector('#guideCount').textContent.includes('unavailable'));assert.match(await page.locator('#guideList').textContent(),/official registry/);assert.equal(await page.locator('#guideOnline').isEnabled(),true)},'official search fails safely offline and offers registry fallback');await page.locator('#guideQuery').fill('');await context.setOffline(false);continue}
  await page.route('https://api.fda.gov/drug/label.json?**',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({results:[{set_id:'a1234567-1234-1234-1234-123456789012',effective_time:'20261201',openfda:{brand_name:['Sample label'],generic_name:['Sample generic'],manufacturer_name:['Sample manufacturer']},boxed_warning:['Automated fixture, not clinical guidance.'],indications_and_usage:['Sample indication.'],dosage_and_administration:['Sample label text. '.repeat(150)]}]})}));
  await page.locator('#guideQuery').fill('Alendronate');await page.locator('#guideOnline').click();await page.locator('#guideList .medicine-row').first().click();await page.locator('#medicineSheet .boxed-label').waitFor();
  await inspectAll([[330,'#medicineReader',false],[340,'.apex-reader-tools'],[350,'#fullLabel']],mode);await close('medicineSheet');await page.unroute('https://api.fda.gov/drug/label.json?**');await page.locator('#guideQuery').fill('');
 }
 // Additional scoped wording and functional checks. Sample mode is explicit.
 const copyChecks=[
 [949,'#ascHealth','does not interpret readings'],
 [269,'#ascHealth','suspected effect does not establish'],
 [959,'#ascFamily','Do not add personal health information'],[289,'#ascPlanner','do not provide medical advice'],
 [969,'#ascReminder','hiding an item does not change its date'],
 [989,'#ascReminder','Scheduled background push is not available'],
 [999,'#ascReport','not a prescription or clinical assessment'],
 [709,'#vaultSetup','not independently audited'],
 [359,'#medicineSheet','Read the full official label'],
 [389,'#questionsSheet','temporary and are not saved'],
 [379,'#verifySheet','Registration is not proof'],
 [399,'#glossarySheet','not instructions for a particular medicine'],
 [479,'#lensSheet','Confirm the name, strength and manufacturer']
 ];
 for(const [id,selector,needle] of copyChecks)await check(id,async()=>assert.ok((await page.locator(selector).textContent()).includes(needle)),selector+' explicitly states '+needle);
 await check(605,async()=>assert.equal(await page.locator('#appIntro').isVisible(),false),'startup bypasses animation under reduced motion');
 await nav('today');await page.evaluate(()=>{document.querySelector('#dock [data-nav=cabinet]').click();document.querySelector('#dock [data-nav=records]').click();document.querySelector('#dock [data-nav=settings]').click()});await check(695,async()=>{assert.equal(await page.locator('body').getAttribute('data-route'),'settings');assert.equal(await page.locator('body').getAttribute('data-route-pending'),null);assert.equal(await page.locator('#settings').evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0)},'rapid navigation under reduced-motion preference');

 // Exercise the populated fixture after the real offline reload. Keep each check independently reported.
 const p=page, loc=s=>p.locator(s), tx=async s=>(await loc(s).textContent()).trim();
 const task=async(id,detail,fn)=>check(id,fn,detail);
 await nav('today');
 await task(27,'date rail repeated selection keeps exactly one pressed date',async()=>{const target=loc('#week [data-date="'+now+'"]');await target.click();await target.click();assert.equal(await loc('#week [aria-pressed=true]').count(),1);assert.equal(await loc('#jumpDate').inputValue(),now)});
 await task(37,'repeated schedule filter switches do not duplicate records',async()=>{if(!await loc('#scheduleTools').isVisible())await loc('#openScheduleTools').click();for(const f of ['taken','all','taken','all'])await loc('[data-filter='+f+']').click();assert.equal(await loc('#timeline .dose').count(),2);assert.equal(await loc('#filters [aria-pressed=true]').count(),1)});
 await task(29,'future date rail selection has no enabled marking controls',async()=>{await loc('#jumpDate').fill(future);await loc('#jumpDate').dispatchEvent('change');assert.equal(await loc('#timeline [data-do=take]:enabled').count(),0);await loc('#jumpDate').fill(now);await loc('#jumpDate').dispatchEvent('change')});
 await task(19,'progress reflects recorded doses rather than clinical adherence',async()=>{assert.match(await tx('#stageText'),/marked taken/);assert.equal(await tx('#total'),'2');assert.equal(await tx('#taken'),'1')});
 await task(49,'next dose explicitly asks to mark a record',async()=>{assert.match(await tx('#nextDoseMark'),/Mark taken/);assert.match(await tx('#nextDoseName'),/Sample medicine B/)});
 await task(69,'quick actions open local care tools with non-clinical scope',async()=>{await open('ascHealth','#ascQuick [data-tool=health]');assert.match(await tx('#ascHealth'),/does not interpret readings/);await close('ascHealth')});
 await nav('cabinet');
 await task(107,'search handles repeated no-match and cleared input',async()=>{for(const q of ['zz-no-match','Sample medicine A','','Sample medicine B',''])await loc('#search').fill(q);assert.equal(await loc('#cabinetList article').count(),2)});
 await task(116,'collection filter distinguishes grouped, ungrouped and no-match results',async()=>{await loc('#ascGroupFilter').selectOption('Routine');assert.equal(await loc('#cabinetList article').count(),1);assert.match(await tx('#cabinetList'),/Sample medicine A/);await loc('#search').fill('Sample medicine B');assert.equal(await loc('#cabinetList article').count(),0);await loc('#search').fill('');await loc('#ascGroupFilter').selectOption('');assert.equal(await loc('#cabinetList article').count(),2)});
 await task(117,'repeated collection changes preserve the filter result',async()=>{for(let i=0;i<3;i++){await loc('#ascGroupFilter').selectOption('Routine');await loc('#ascGroupFilter').selectOption('')}assert.equal(await loc('#cabinetList article').count(),2)});
 await task(129,'active medicine list excludes ended entries',async()=>{assert.equal(await loc('#cabinetList article').count(),2);assert.doesNotMatch(await tx('#cabinetList'),/Ended schedule/)});
 await task(127,'active filter remains stable on repeated presses',async()=>{for(let i=0;i<3;i++)await loc('[data-cabinet-filter=active]').click();assert.equal(await loc('#cabinetList article').count(),2)});
 await task(137,'repeated low-stock filter shows only tracked low stock',async()=>{await loc('[data-cabinet-filter=low]').click();await loc('[data-cabinet-filter=low]').click();assert.equal(await loc('#cabinetList article').count(),1);assert.match(await tx('#cabinetList'),/Low stock/);await loc('[data-cabinet-filter=active]').click()});
 await task(139,'stock wording describes counted supply rather than treatment',async()=>assert.match(await tx('#stockOverview'),/counted supply/));
 await task(147,'ended filter remains stable on repeated presses',async()=>{await loc('[data-cabinet-filter=ended]').click();await loc('[data-cabinet-filter=ended]').click();assert.equal(await loc('#cabinetList article').count(),1);assert.match(await tx('#cabinetList'),/Ended schedule/);await loc('[data-cabinet-filter=active]').click()});
 await task(149,'ended schedule preserves past records and has no active editing controls',async()=>{await loc('[data-cabinet-filter=ended]').click();assert.match(await tx('#cabinetList'),/Past records remain available/);assert.equal(await loc('#cabinetList [data-do=edit]').count(),0);await loc('[data-cabinet-filter=active]').click()});
 await task(157,'reopened package form does not retain previous editing fields',async()=>{await open('packageSheet','#cabinetList [data-do=packages]');await loc('#packageRows button').filter({hasText:'Edit'}).click();assert.equal(await loc('#packageForm [name=label]').inputValue(),'Sample package');await close('packageSheet');await open('packageSheet','#cabinetList [data-do=packages]');assert.equal(await loc('#packageForm [name=label]').inputValue(),'');await close('packageSheet')});
 await task(159,'package records show counted units and printed expiry separately',async()=>{await open('packageSheet','#cabinetList [data-do=packages]');assert.match(await tx('#packageRows'),/4 counted units/);assert.match(await tx('#packageRows'),/Expiry/);await close('packageSheet')});
 await task(179,'refill dates are described as dates, not doses',async()=>assert.match(await tx('#cabinetList'),/Refill date/));
 await task(189,'expiry dates are displayed distinctly from refill dates',async()=>assert.match(await tx('#cabinetList'),/Expiry date/));
 await nav('records');
 await task(219,'heatmap names distinguish recorded activity and no record',async()=>{assert.match(await loc('#heat button').first().getAttribute('aria-label'),/no record/);assert.match(await loc('#heat button').last().getAttribute('aria-label'),/recorded/)});
 await task(237,'journal query repeated clearing returns original notes',async()=>{for(const q of ['not-found','Sample journal','not-found',''])await loc('#journalQuery').fill(q);assert.match(await tx('#notes'),/Sample journal note/)});
 await task(247,'journal period repeated switches preserve the original notes',async()=>{const period=loc('#journalPeriod');const opts=await period.locator('option').evaluateAll(es=>es.map(e=>e.value));for(const x of [...opts,'all']){await period.evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))},x)}assert.match(await tx('#notes'),/Sample journal note/)});
 await task(209,'weekly chart explains missing records are not proof of missed doses',async()=>assert.match(await tx('#weekSummary'),/does not prove a dose was missed/));
 await task(257,'measurement editing can be cancelled and reopened without changing saved value',async()=>{await open('ascHealth','#records [data-asc-open=ascHealth]');await loc('#ascMeasurements button').filter({hasText:'Edit'}).click();await loc('#ascHealthForm [name=value]').fill('99');await close('ascHealth');await open('ascHealth','#records [data-asc-open=ascHealth]');assert.match(await tx('#ascMeasurements'),/65/);assert.doesNotMatch(await tx('#ascMeasurements'),/99/);await close('ascHealth')});
 await task(287,'planner repeated opening leaves one dialog and one appointment',async()=>{for(let i=0;i<2;i++){await open('ascPlanner','#records [data-asc-open=ascPlanner]');assert.equal(await loc('dialog[open]').count(),1);assert.match(await tx('#ascAppointments'),/Sample visit/);await close('ascPlanner')}});
 await task(297,'report close and reopen resets optional categories',async()=>{await open('ascReport','#ascPrintReport');await loc('[name=ascReportSection][value=careNotes]').check();await close('ascReport');await open('ascReport','#ascPrintReport');assert.equal(await loc('[name=ascReportSection][value=careNotes]').isChecked(),false);await close('ascReport')});
 await task(296,'report selection handles selected and empty categories',async()=>{await open('ascReport','#ascPrintReport');assert.equal(await loc('#ascReportConfirm').isEnabled(),true);await loc('[name=ascReportSection][value=meds]').uncheck();assert.equal(await loc('#ascReportConfirm').isDisabled(),true);await close('ascReport')});
 await nav('explore');
 await task(307,'medicine directory repeated query clearing restores first page',async()=>{for(const q of ['Alendronate','','zz-no-match',''])await loc('#guideQuery').fill(q);assert.equal(await loc('#guideList .medicine-row').count(),12)});
 await task(317,'letter filter repeated selection and clear restores browse page',async()=>{for(const v of ['A','','A',''])await loc('#apexLetter').selectOption(v);assert.equal(await loc('#guideList .medicine-row').count(),12)});
 await task(306,'directory shows matching names and a no-match state',async()=>{await loc('#guideQuery').fill('Alendronate');assert.equal(await loc('#guideList .medicine-row').count(),1);await loc('#guideQuery').fill('zz-no-match');assert.equal(await loc('#guideList .medicine-row').count(),0);await loc('#guideQuery').fill('')});
 await task(387,'repeated visit question selection resets after close',async()=>{await open('questionsSheet','#openQuestions');await loc('#questionList input').first().check();await loc('#questionList input').first().uncheck();await loc('#questionList input').first().check();await close('questionsSheet');await open('questionsSheet','#openQuestions');assert.equal(await loc('#questionList input:checked').count(),0);await close('questionsSheet')});
 await task(397,'glossary opens and closes repeatedly without duplicating definitions',async()=>{await open('glossarySheet','#openGlossary');try{const d=loc('#glossarySheet details').first(),n=await loc('#glossarySheet details').count();if(await d.getAttribute('open')!==null)await d.locator('summary').click();await d.locator('summary').click();await p.waitForFunction(()=>document.querySelector('#glossarySheet details').open);await d.locator('summary').click();await p.waitForFunction(()=>!document.querySelector('#glossarySheet details').open);assert.equal(await loc('#glossarySheet details').count(),n)}finally{await close('glossarySheet')}});
 await task(406,'photo chooser accepts a valid image and rejects unsupported media',async()=>{await open('lensSheet','#openLens');const png=PNG.sync.write(new PNG({width:20,height:20}));await loc('#lensFile').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});await p.waitForFunction(()=>document.querySelector('#lensPhoto').naturalWidth>0);await loc('#lensFile').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('sample')});assert.equal(await loc('#lensPhoto').isVisible(),false);assert.match(await tx('#lensStatus'),/Choose a JPEG/);await close('lensSheet')});
 await task(437,'contrast toggle is reversible and resets on replacement',async()=>{await open('lensSheet','#openLens');const png=PNG.sync.write(new PNG({width:20,height:20}));await loc('#lensFile').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});await loc('#ascEnhance:enabled').waitFor();await loc('#ascEnhance').click();assert.equal(await loc('#ascEnhance').getAttribute('aria-pressed'),'true');await loc('#ascEnhance').click();assert.equal(await loc('#ascEnhance').getAttribute('aria-pressed'),'false');await close('lensSheet')});
 await task(447,'zoom toggle is reversible',async()=>{await open('lensSheet','#openLens');const png=PNG.sync.write(new PNG({width:20,height:20}));await loc('#lensFile').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});await loc('#ascZoom:enabled').waitFor();await loc('#ascZoom').click();assert.equal(await loc('#ascZoom').getAttribute('aria-pressed'),'true');await loc('#ascZoom').click();assert.equal(await loc('#ascZoom').getAttribute('aria-pressed'),'false');await close('lensSheet')});
 await task(496,'closing lens removes image source and disables image tools',async()=>{await open('lensSheet','#openLens');const png=PNG.sync.write(new PNG({width:20,height:20}));await loc('#lensFile').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});await loc('#ascZoom:enabled').waitFor();await close('lensSheet');await open('lensSheet','#openLens');assert.equal(await loc('#lensPhoto').getAttribute('src'),null);assert.equal(await loc('#ascZoom').isDisabled(),true);await close('lensSheet')});
 await nav('settings');
 await task(507,'day theme can be selected repeatedly without changing preference',async()=>{await loc('#settings button[data-theme=day]').click();await loc('#settings button[data-theme=day]').click();assert.equal(await loc('body').getAttribute('data-theme'),'day')});
 await task(517,'night theme remains selected across repeated presses',async()=>{await loc('#settings button[data-theme=night]').click();await loc('#settings button[data-theme=night]').click();assert.equal(await loc('body').getAttribute('data-theme'),'night');await loc('#settings button[data-theme=day]').click()});
 await task(547,'reading preference switches repeatedly and persists',async()=>{for(const mode of ['normal','large','normal','large'])await loc('#settings button[data-reading='+mode+']').click();await p.reload();await p.waitForFunction(()=>document.documentElement.dataset.appReady==='true');assert.equal(await loc('body').getAttribute('data-reading'),'large')});
 await task(557,'glass mode repeated switches preserve the selected mode',async()=>{for(const mode of ['off','on','off','on'])await loc('#settings button[data-glass='+mode+']').click();assert.equal(await loc('body').getAttribute('data-glass'),'on')});
 await task(567,'solid mode remains selected when pressed twice',async()=>{await loc('#settings button[data-glass=off]').click();await loc('#settings button[data-glass=off]').click();assert.equal(await loc('body').getAttribute('data-glass'),'off');await loc('#settings button[data-glass=on]').click()});
 await task(687,'repeated motion switches leave no active route animations',async()=>{for(const mode of ['off','on','off'])await loc('#settings button[data-motion='+mode+']').click();await nav('today');assert.equal(await loc('#today').evaluate(e=>e.getAnimations().length),0);await nav('settings')});
 await task(897,'diagnostics repeated refresh produces local status without duplicate rows',async()=>{await open('ascDiagnostics','#settings [data-asc-open=ascDiagnostics]');const n=await loc('#ascDiagnosticList .asc-row').count();await loc('#ascRefreshDiag').click();await loc('#ascRefreshDiag').click();assert.equal(await loc('#ascDiagnosticList .asc-row').count(),n);assert.match(await tx('#ascDiagStatus'),/No information uploaded/);await close('ascDiagnostics')});

 const updateContext=await browser.newContext({viewport:{width:320,height:844},reducedMotion:'reduce',serviceWorkers:'allow'});
 try{
  const updatePage=await updateContext.newPage();updatePage.setDefaultTimeout(10000);
  await updateContext.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{configurable:true,value:true});localStorage.setItem('nainom.practice.notice.v1','1')});
  await updatePage.goto('http://127.0.0.1:8080/app');await updatePage.waitForFunction(()=>document.documentElement.dataset.appReady==='true');
  await updatePage.locator('#dock [data-nav=settings]').click();await updatePage.locator('#checkUpdate:enabled').waitFor();
  await check(822,()=>keyboard(updatePage.locator('#checkUpdate')),'named and focusable update check with service worker enabled');
 }catch(e){record(822,false,String(e.message||e).slice(0,240))}finally{await updateContext.close()}
 assert.deepEqual(errors,[],'uncaught browser errors');
}catch(e){console.error('ELYSIUM_HARNESS_ERROR',e.stack||e);process.exitCode=1}
finally{
 await mkdir('artifacts',{recursive:true});
 const all=[...results.values()].sort((a,b)=>a.id-b.id);
 await writeFile('artifacts/elysium-quality.json',JSON.stringify({results:all,errors},null,2));
 console.log('ELYSIUM_RESULTS '+JSON.stringify(all.map(({id,ok,detail})=>[id,ok,detail])));
 console.log('ELYSIUM_TOTAL '+all.filter(r=>r.ok).length+'/'+all.length+' checks passed; failed checks remain open.');
 await browser.close();
}
