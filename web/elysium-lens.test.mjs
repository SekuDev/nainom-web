import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const c=await browser.newContext({viewport:{width:320,height:844},reducedMotion:'reduce',permissions:['camera']});
await c.addInitScript(()=>{
 Object.defineProperty(navigator,'standalone',{configurable:true,value:true});localStorage.setItem('nainom.practice.notice.v1','1');
 // Simulated recognition engines: only application lifecycle is tested, not recognition accuracy.
 window.TextDetector=class{async detect(){return [{rawValue:'SAMPLE 500 mg'}]}};
 window.BarcodeDetector=class{async detect(){return [{rawValue:'AUDIT-BARCODE'}]}};
});
const p=await c.newPage(),results=[],errors=[];p.setDefaultTimeout(10000);p.on('pageerror',e=>errors.push(e.message));
const l=s=>p.locator(s),txt=async s=>(await l(s).textContent()).trim();
async function check(id,detail,fn){try{await fn();results.push([id,true,detail])}catch(e){results.push([id,false,String(e.message||e).slice(0,240)])}}
async function openLens(){await l('#openLens').click();await l('#lensSheet').waitFor()}
async function closeLens(){await l('#lensSheet [data-close-sheet]').click();await l('#lensSheet').waitFor({state:'hidden'})}
async function camera(){await l('#ascCamera').click();await l('#ascCapture').waitFor();await p.waitForFunction(()=>document.querySelector('#ascVideo').videoWidth>0)}
async function capture(){await l('#ascCapture').click();await p.waitForFunction(()=>{const x=document.querySelector('#lensPhoto');return !x.hidden&&x.complete&&x.naturalWidth>0})}
try{
 await p.goto('http://127.0.0.1:8080/app');await p.waitForFunction(()=>document.documentElement.dataset.appReady==='true');await l('#dock [data-nav=explore]').click();await openLens();
 await check(416,'camera preview is initially absent and populated after simulated permission',async()=>{assert.equal(await l('#ascVideo').isVisible(),false);await camera();assert.equal(await l('#ascVideo').isVisible(),true)});
 await check(422,'capture control has readable name and receives keyboard focus',async()=>{await l('#ascCapture').focus();assert.equal(await l('#ascCapture').evaluate(e=>document.activeElement===e),true);assert.match(await txt('#ascCapture'),/Capture photo/)});
 await check(423,'capture control fits 320px with large reading size',async()=>{await p.evaluate(()=>document.body.dataset.reading='large');const box=await l('#ascCapture').boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=321);await p.evaluate(()=>document.body.dataset.reading='normal')});
 await check(425,'capture control has no running motion under reduced-motion preference',async()=>assert.equal(await l('#ascCapture').evaluate(e=>e.getAnimations({subtree:true}).filter(a=>a.playState==='running').length),0));
 await check(419,'camera preview asks for package without patient details',async()=>assert.match(await txt('#ascLensStatus'),/without patient details/));
 await check(426,'capture creates a local image and removes live preview',async()=>{assert.equal(await l('#lensPhoto').isVisible(),false);await capture();assert.equal(await l('#ascVideo').isVisible(),false);assert.ok((await l('#lensPhoto').getAttribute('src')).startsWith('blob:'))});
 await check(427,'second camera capture replaces previous image and hides stale preview',async()=>{const old=await l('#lensPhoto').getAttribute('src');await camera();assert.equal(await l('#lensPhoto').isVisible(),false);await capture();assert.notEqual(await l('#lensPhoto').getAttribute('src'),old)});
 await check(429,'capture instructions explicitly state local image handling',async()=>assert.match(await txt('#lensSheet .lens-privacy'),/Images stay on this device/));
 await check(456,'simulated OCR fills printed details after capture',async()=>{assert.equal(await l('#ascPackageText').inputValue(),'');await l('#ascOCR:enabled').click();await p.waitForFunction(()=>document.querySelector('#ascPackageText').value.includes('500 mg'));assert.match(await txt('#ascCandidates'),/500 mg/)});
 await check(459,'OCR results require manual review rather than automatic identification',async()=>{assert.match(await txt('#ascLensStatus'),/Review all detected text manually/);assert.match(await txt('#ascCandidates'),/Unverified printed text/)});
 await check(466,'simulated barcode returns text, not inferred product identity',async()=>{assert.equal(await txt('#lensBarcodeResult'),'');await l('#lensBarcode').click();await p.waitForFunction(()=>document.querySelector('#lensBarcodeResult').textContent.includes('AUDIT-BARCODE'));assert.match(await txt('#lensBarcodeResult'),/AUDIT-BARCODE/)});
 await check(469,'barcode output explicitly denies verification',async()=>assert.match(await txt('#lensBarcodeResult'),/does not identify or verify/));
 await check(497,'camera stream tracks stop on close and reopening does not retain captured image',async()=>{await camera();await p.evaluate(()=>{window.__auditTracks=[...document.querySelector('#ascVideo').srcObject.getTracks()]});await closeLens();await p.waitForFunction(()=>window.__auditTracks.every(t=>t.readyState==='ended'));await openLens();assert.equal(await l('#lensPhoto').isVisible(),false);assert.equal(await l('#ascOCR').isDisabled(),true)});
 await check(418,'camera permission failure provides local photo fallback',async()=>{await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Audit denial','NotAllowedError')}});await l('#ascCamera').click();await p.waitForFunction(()=>document.querySelector('#ascLensStatus').textContent.includes('Camera unavailable'));assert.match(await txt('#ascLensStatus'),/Choose a package photo instead/)});
 await check(458,'recognition controls are disabled without an image after permission failure',async()=>assert.equal(await l('#ascOCR').isDisabled(),true));
 await check(489,'manual medicine search asks for the printed name and confirmation',async()=>{await l('#lensName').fill('');await l('#lensSearch').click();assert.match(await txt('#lensStatus'),/Enter the printed medicine name/);assert.match(await txt('#lensSheet .guide-foot'),/Confirm the name, strength and manufacturer/)});
 await closeLens();
 await p.route('https://api.fda.gov/drug/label.json?**',async route=>{const url=new URL(route.request().url()),q=url.searchParams.get('search')||'';if(q.includes('Alendronate')){await new Promise(r=>setTimeout(r,350));try{await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({results:[{set_id:'a1234567-1234-1234-1234-123456789012',openfda:{brand_name:['STALE LABEL'],generic_name:['Alendronate']}}]})})}catch{}}else await route.abort()});
 await check(867,'rapid typing after starting official search prevents old result from overwriting browse results',async()=>{await l('#guideQuery').fill('Alendronate');await l('#guideOnline').click();await l('#guideQuery').fill('Aspirin');await p.waitForTimeout(650);assert.doesNotMatch(await txt('#guideList'),/STALE LABEL/);assert.match(await txt('#guideList'),/Aspirin/);assert.equal(await l('#guideOnline').isEnabled(),true)});
 await check(857,'network failure returns safe fallback and permits retry',async()=>{await l('#guideOnline').click();await p.waitForFunction(()=>document.querySelector('#guideCount').textContent.includes('unavailable'));assert.match(await txt('#guideList'),/official registry/);await l('#guideOnline').click();await p.waitForFunction(()=>document.querySelector('#guideCount').textContent.includes('unavailable'));assert.equal(await l('#guideOnline').isEnabled(),true)});
 await check(859,'failed official search does not invent medicine details',async()=>{assert.match(await txt('#guideCount'),/unavailable/);assert.equal(await l('#guideList .medicine-row').count(),0)});
 assert.deepEqual(errors,[]);
}catch(e){console.error('ELYSIUM_LENS_ERROR',e.stack||e);process.exitCode=1}
finally{await mkdir('artifacts',{recursive:true});await writeFile('artifacts/elysium-lens.json',JSON.stringify({results,errors},null,2));console.log('ELYSIUM_LENS_RESULTS '+JSON.stringify(results));await browser.close()}
