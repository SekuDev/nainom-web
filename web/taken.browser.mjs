import assert from 'node:assert/strict';

export async function exerciseTaken(browser){
 const context=await browser.newContext({viewport:{width:360,height:800},timezoneId:'Asia/Manila',reducedMotion:'reduce',hasTouch:true});
 try{
  await context.addInitScript(()=>{
   Object.defineProperty(navigator,'standalone',{value:true});
   localStorage.setItem('nainom.practice.notice.v1','1');
   const key='nainom.web.sample.v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
    meds:[{id:'example',name:'Example',stock:{remaining:5,threshold:1,perDose:2},dose:'Sample',time:'07:00',extraTimes:['12:00','19:00'],start:'2020-01-01',interval:1}],logs:{},notes:[]
   }));
  });
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.appReady==='true');
  const tab=async id=>{await p.tap('#dock [data-nav='+id+']');await p.waitForSelector('#'+id)};
  await p.goto('http://127.0.0.1:8080/app');await ready();
  const unsure='#nextDose .dose-check button';
  await p.tap(unsure);await p.tap('#careConfirmAccept');
  await p.reload();await ready();
  assert.equal(await p.textContent('#taken'),'0');
  assert.match(await p.textContent('#doseChecks'),/7:00 AM/);
  await p.screenshot({path:'artifacts/review-dose.png',fullPage:true});
  await p.tap('#timeline [data-id="example@12:00"]');
  assert.match(await p.textContent('#careConfirmBody'),/needs review/);
  await p.tap('#careConfirmCancel');
  await tab('cabinet');assert.equal(await p.textContent('.stock-line strong'),'5 units remaining');
  await tab('today');await p.tap('#doseChecks button:last-child');await p.tap('#nextDoseMark');
  assert.match(await p.textContent('#careConfirmTitle'),/Check before/);
  await p.tap('#careConfirmCancel');
  await p.tap(unsure);await p.tap('#careConfirmAccept');
  assert.ok(await p.isHidden('#doseChecks'));
  await p.locator('#nextDoseMark').evaluate(b=>{b.click();b.click()});
  assert.equal(await p.textContent('#taken'),'1');
  assert.match(await p.textContent('#careConfirmSubject'),/12:00 PM/);
  await p.tap('#careConfirmAccept');
  assert.equal(await p.textContent('#taken'),'2');
  assert.match(await p.textContent('#nextDoseTime'),/7:00 PM/);
  await p.reload();await ready();
  assert.equal(await p.locator('#timeline .recorded').count(),2);
  await tab('cabinet');
  assert.equal(await p.textContent('.stock-line strong'),'1 unit remaining');
  assert.equal(await p.getAttribute('.stock-line','data-level'),'low');
  assert.deepEqual(await p.locator('.today-doses .dose-status').allTextContents(),['7:00 AM · ✓ Taken','12:00 PM · ✓ Taken','7:00 PM · Unmarked']);
  await tab('records');
  assert.equal(await p.locator('#history .history').count(),2);
  await tab('today');await p.tap('#nextDoseMark');
  assert.equal(await p.isHidden('#nextDose'),true);
  assert.equal(await p.textContent('#pending'),'0');
  await tab('cabinet');assert.equal(await p.textContent('.stock-line strong'),'0 units remaining');await tab('today');
  await p.tap('#timeline [data-id="example@12:00"]');
  await p.tap('#careConfirmAccept');
  assert.match(await p.textContent('#nextDoseTime'),/12:00 PM/);
  await tab('cabinet');
  assert.equal(await p.textContent('.stock-line strong'),'2 units remaining');
  assert.equal(await p.getAttribute('.stock-line','data-level'),'ok');
  assert.deepEqual(await p.locator('.today-doses .dose-status:not(.recorded)').allTextContents(),['12:00 PM · Unmarked']);
  // Backdate an extra time. Check cancellation, a reload, exact undo and a physical recount.
  await tab('today');
  const yesterday=()=>p.locator('#week .day').nth(2).tap();
  const noon=()=>p.tap('#timeline [data-id="example@12:00"]');
  const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('nainom.web.sample.v1')));
  const count=async()=> (await stored()).meds[0].stock.remaining;
  await yesterday();
  assert.ok(await p.isVisible('#logCaution'));
  await noon();
  assert.match(await p.textContent('#lateStockPreview'),/from 2 to 0/);
  await p.screenshot({path:'artifacts/late-stock.png'});
  await p.tap('#careConfirmCancel');
  assert.equal(await count(),2);
  await noon();await p.tap('#careConfirmAccept');
  assert.equal(await count(),0);
  assert.equal(await p.textContent('#taken'),'1');
  await p.reload();await ready();await tab('cabinet');
  assert.equal(await p.textContent('.stock-line strong'),'0 units remaining');
  await tab('today');
  if(await p.isHidden('#returnToday'))await yesterday();
  await noon();assert.ok(await p.isHidden('#lateStockChoice'));
  await p.tap('#careConfirmAccept');
  assert.equal(await count(),2);
  await noon();await p.uncheck('#lateStockDeduct');await p.tap('#careConfirmAccept');
  assert.equal(await count(),2);
  assert.equal(await p.textContent('#taken'),'1');
  await noon();await p.tap('#careConfirmAccept');
  assert.equal(await count(),2);
  await p.tap('#timeline .dose-check button');await p.tap('#careConfirmAccept');
  await p.tap('#doseChecks button:last-child');await p.tap('#timeline [data-id="example"]');
  await p.tap('#careConfirmAccept');
  assert.ok(await p.isHidden('#doseChecks'));
  assert.equal(await count(),0);
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
}
