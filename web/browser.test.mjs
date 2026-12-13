import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true});
try {
 for(const width of [320,390,768,1280]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:width===390||width===1280?'no-preference':'reduce'});
  await context.addInitScript(()=>{const original=window.matchMedia.bind(window);window.matchMedia=q=>q==='(display-mode: standalone)'?{matches:true,media:q,addEventListener(){},removeEventListener(){}}:original(q)});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});
  await page.goto('http://127.0.0.1:8080/');await page.locator('#today').waitFor();await page.locator('#acceptWelcome').click();
  assert.equal(await page.title(),'Nainom');await page.waitForFunction(()=>document.querySelector('#title').textContent==='Today');assert.equal(await page.locator('.stage h2').textContent(),'Dose progress');assert.equal(await page.locator('#dock [data-nav=settings]').textContent(),'Settings');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+width);
  const nav=width<=850?'#dock':'#side';await page.locator('#homeReleaseTour').click();await page.locator('#releaseTour').waitFor();await page.locator('[data-tour-nav=explore]').click();await page.locator('#explore').waitFor();assert.equal(await page.locator('#releaseTour').isVisible(),false);await page.locator(nav+' [data-nav=today]').click();await page.locator('#today').waitFor();
  for(const id of ['cabinet','records','explore','settings','today','explore','today']){
   await page.locator(nav+' [data-nav='+id+']').click();
   await page.locator('#'+id).waitFor();
   assert.deepEqual(await page.locator('.view:not([hidden])').evaluateAll(v=>v.map(x=>x.id)),[id]);
   assert.equal(await page.locator(nav+' [aria-current=page]').getAttribute('data-nav'),id);if(width<=850)await page.waitForFunction(()=>{const a=document.querySelector('#dock .nav.active').getBoundingClientRect(),b=document.querySelector('.dock-lens').getBoundingClientRect();return Math.abs(a.x-b.x)<1.5&&Math.abs(a.width-b.width)<1.5});
   assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow in '+id+' at '+width);
   if(['cabinet','records','explore','settings'].includes(id))await page.screenshot({path:'artifacts/atelier-'+id+'-'+width+'.png',fullPage:true,animations:'disabled'});
  }
  await page.goBack();await page.locator('#explore').waitFor();await page.goForward();await page.locator('#today').waitFor();
  await page.locator(nav+' [data-nav=settings]').click();await page.locator('#settings').waitFor();
  await page.locator('[data-motion=off]').click();await page.locator(nav+' [data-nav=cabinet]').click();await page.locator('#cabinet').waitFor();await page.locator(nav+' [data-nav=settings]').click();await page.locator('[data-motion=on]').click();await page.locator('[data-theme=night]').click();assert.equal(await page.locator('body').getAttribute('data-theme'),'night');await page.screenshot({path:'artifacts/atelier-dark-'+width+'.png',fullPage:true,animations:'disabled'});await page.locator('[data-theme=day]').click();
  await page.locator(nav+' [data-nav=settings]').click();await page.locator('#settings').waitFor();
  assert.equal(await page.locator('#exportRecords').isVisible(),true);assert.equal(await page.locator('#settings .setting-group').count(),4);await page.locator('[data-haptics=on]').click();assert.equal(await page.locator('[data-haptics=on]').getAttribute('aria-pressed'),'true');await page.locator('[data-haptics=off]').click();await page.screenshot({path:'artifacts/settings-'+width+'.png',fullPage:true,animations:'disabled'});await page.locator('[data-glass=off]').click();assert.equal(await page.locator('body').getAttribute('data-glass'),'off');await page.locator('[data-glass=on]').click();await page.locator('#openLogin').click();await page.locator('#accountForm').waitFor();await page.locator('#loginDialog [aria-label="Close sign in"]').click();assert.equal(await page.locator('#cloudDemo').isVisible(),false);await page.locator(nav+' [data-nav=explore]').click();await page.locator('#guideQuery').fill('Alendronate');assert.equal(await page.locator('#guideList .medicine-row').count(),1);await page.locator(nav+' [data-nav=settings]').click();await page.locator('[data-do=seed]').click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('nainom.web.sample.v1')||'null')?.meds?.length===3);
  await page.locator(nav+' [data-nav=today]').click();await page.locator('#today').waitFor();
  await page.waitForFunction(()=>Number(document.querySelector('#total').textContent)>=2);
  assert.equal(await page.locator('#kapWave').isVisible(),false);assert.equal(await page.locator('#heat').isVisible(),false);await page.locator(nav+' [data-nav=explore]').click();await page.locator('#kapWave').click();assert.equal(await page.locator('#kapTitle').textContent(),'Hello! I’m Kap.');
  await page.locator('[data-kap=journal]').click();assert.equal(await page.locator('#kapAction').getAttribute('data-nav'),'records');
  await page.locator('#kapAction').click();await page.locator('#records').waitFor();assert.equal(await page.locator('#weekBars .week-col').count(),7);
  await page.locator(nav+' [data-nav=today]').click();await page.locator('#today').waitFor();
  assert.ok(Number(await page.locator('#total').textContent())>=2);
  await page.locator('#nextDoseMark').evaluate(b=>{b.click();b.click()});assert.equal(await page.locator('#taken').textContent(),'1');assert.equal(await page.locator('.home-summary').getAttribute('data-progress'),'active');
  await page.locator('#openScheduleTools').click();await page.locator('[data-filter=taken]').click();assert.equal(await page.locator('#timeline .dose').count(),1);
  await page.locator('#timeline [data-do=take]').click();assert.equal(await page.locator('#taken').textContent(),'0');
  await page.locator('[data-filter=all]').click();await page.locator('#openScheduleTools').click();
  await page.locator(nav+' [data-nav=cabinet]').click();await page.locator('#cabinet').waitFor();
  await page.locator('#cabinet [data-do=add]').click();await page.locator('#medForm [name=name]').fill('Browser test sample');await page.locator('#medForm [name=dose]').fill('1 fictional unit');await page.locator('#medForm [name=interval]').selectOption('weekdays');await page.locator('#medForm [name=weekday][value="1"]').check();assert.match(await page.locator('#schedulePreview').textContent(),/Upcoming dates/);await page.locator('#medForm button[type=submit], #medForm button.primary').click();
  await page.locator('#search').fill('Browser test');assert.equal(await page.locator('#cabinetList article').count(),1);
  await page.locator('#cabinetList [data-do=stock]').click();await page.locator('#stockForm [name=remaining]').fill('3');await page.locator('#stockForm [name=threshold]').fill('5');await page.locator('#stockForm [name=refill]').fill('2027-01-10');await page.locator('#stockForm .primary').click();assert.equal(await page.locator('#cabinetList .stock-line').getAttribute('data-level'),'low');assert.equal(await page.locator('#cabinetList .stock-date strong').textContent(),'2027-01-10');await page.locator('[data-cabinet-filter=low]').click();assert.equal(await page.locator('#cabinetList article').count(),1);await page.locator('[data-cabinet-filter=active]').click();
  await page.reload();await page.locator('#cabinet').waitFor();await page.waitForFunction(()=>document.querySelectorAll('#cabinetList article').length>=4);await page.locator('#search').fill('Browser test');assert.equal(await page.locator('#cabinetList article').count(),1);assert.equal(await page.locator('#cabinetList .stock-line').getAttribute('data-level'),'low');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'cabinet overflow '+width);
  await page.locator(nav+' [data-nav=today]').click();await page.locator('#today').waitFor();await page.screenshot({path:'artifacts/nainom-'+width+'.png',fullPage:true,animations:'disabled'});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);await page.reload();await page.locator('#today').waitFor();await page.waitForFunction(()=>Number(document.querySelector('#total').textContent)>=2);await context.setOffline(false);assert.deepEqual(errors,[]);await context.close();
 }
 console.log('Browser flows passed at four viewport widths.');
} finally {await browser.close()}
