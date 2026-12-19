import assert from 'node:assert/strict';

export async function exerciseCoast(browser){
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[];
  try{
    await context.addInitScript(()=>{
      Object.defineProperty(navigator,'standalone',{configurable:true,value:true});
      localStorage.setItem('nainom.practice.notice.v1','1');
    });
    const page=await context.newPage();
    page.on('pageerror',e=>{errors.push(e.message);console.error('Coast page error',e.message)});
    page.setDefaultTimeout(6500);
    const $=selector=>page.locator(selector),click=selector=>$(selector).click();
    const visit=async id=>{await click('#dock [data-nav='+id+']');await $('#'+id).waitFor()};
    const capture=async name=>{
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:'artifacts/coast-'+name+'.png',animations:'disabled'});
    };
    const close=id=>click('#'+id+' [data-close-sheet]');
    const ready=async()=>page.waitForFunction(()=>document.documentElement.dataset.appReady==='true');
    await page.goto('http://127.0.0.1:8080/app');await ready();
    async function checkSpacing(id){
      const pairs=id==='today' ? [
        ['#today .dc2-instrument','.apex-date-rail',10],
        ['.apex-date-rail','#today .home-actions',8],
      ] : [['#cabinet .cinema-collection','#openSupply',10]];
      for(const [top,bottom,minGap] of pairs){
        // Read both rectangles in the same animation frame during route motion.
        const [a,b]=await page.evaluate(selectors=>selectors.map(selector=>
          document.querySelector(selector).getBoundingClientRect().toJSON()),[top,bottom]);
        assert.ok(b.y-a.y-a.height>=minGap-0.5,top+' overlaps '+bottom);
        assert.ok(Math.abs(a.x-b.x)<1&&Math.abs(a.width-b.width)<1,top+' edges');
      }
      if(id==='today'){
        const calendar=await $('.dc2-header .month-open').boundingBox();
        const heading=await $('.dc2-header .page-heading').boundingBox();
        assert.ok(heading.x+heading.width<=calendar.x,'Calendar has its own space');
      }
    }
    await capture('today');
    // Check the in-between phone sizes as well as the standard devices.
    for(const width of [320,365,366,380,412,420,481]){
      await page.setViewportSize({width,height:866});
      for(const id of ['today','cabinet','records','explore','settings']){
        await visit(id);
        await page.evaluate(()=>document.fonts.ready);
        if(id==='today'||id==='cabinet')await checkSpacing(id);
        if(width===420)await capture('phone-'+id);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' overflows at '+width);
        assert.ok(await page.evaluate(()=>{
          const dock=document.querySelector('#dock').getBoundingClientRect();
          return parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)>=innerHeight-dock.top;
        }),'Reserve room for the floating navigation');
        if(id==='cabinet'){
          assert.ok(await $('.cabinet-result').isHidden());
          await $('#search').fill('No match');
          assert.ok(await $('.cabinet-result').isVisible());
          await click('#quickReset');
        }
        if(id==='records'){
          assert.ok(await $('#weekNewer').isHidden());
          await click('#weekOlder');await click('#weekCurrent');
        }
        if(id==='explore'){
          const heights=await $('.medicine-guide-actions button').evaluateAll(nodes=>nodes.map(n=>n.offsetHeight));
          assert.equal(heights[0],heights[1]);
        }
      }
    }
    await page.setViewportSize({width:390,height:844});
    await visit('today');
    for(const id of ['cabinet','records','explore','settings']){
      await visit(id);await capture(id);
      await click('#pageHelp');await $('#howSheet').waitFor();
      assert.equal(await $('#howContent .help-path').count(),3);
      await close('howSheet');
    }
    await click('[data-apex-settings="0"]');
    assert.ok(await $('#settings .setting-group').first().evaluate(s=>document.activeElement===s));
    await page.keyboard.press('Control+k');await $('#ascSearch').waitFor();await close('ascSearch');
    await visit('today');await click('#sceneButton');
    await $('#sceneChoices input[value=moon]').check();
    await click('#ascSaveDesign');assert.equal(await $('body').getAttribute('data-scene'),'moon');
    await click('#pageHelp');await capture('help');await $('#howSheet .help-path').first().click();
    assert.equal(await $('#weekRows details').count(),7);
    await close('weekSheet');
    await $('#week .day').first().click();
    await click('#returnToday');assert.ok(await $('#returnToday').isHidden());
    await click('.sample-start');
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await capture('scheduled');
    await checkSpacing('today');
    await page.emulateMedia({reducedMotion:'no-preference'});
    for(const id of ['cabinet','today']){
      await visit(id);
      await checkSpacing(id);
      await page.waitForFunction(route=>document.getElementById(route).getAnimations().length===0,id);
      await checkSpacing(id);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    const persisted=()=>page.evaluate(()=>localStorage.getItem('nainom.web.sample.v1'));
    const initial=await persisted();
    await click('#openWeek');
    assert.match(await $('#weekWindowCount').innerText(),/^18 scheduled doses/);
    await $('#weekRows summary').first().click();
    await $('.day-inspection').waitFor();
    assert.equal(await $('.plan-entry').count(),3);await capture('week');
    await click('#planNext');assert.equal(await $('#planNow').isEnabled(),true);
    await click('#planNow');await close('weekSheet');assert.equal(await persisted(),initial);
    await click('#today [data-do=note]');await click('#noteForm [data-note-prompt="Ask about "]');
    assert.equal(await $('#noteForm textarea').inputValue(),'Ask about ');
    await $('#noteForm textarea').fill('Example question');await click('#noteForm .primary');
    await visit('records');await capture('journal');
    await click('#weekOlder');assert.equal(await $('#weekCurrent').isEnabled(),true);
    await click('#weekCurrent');assert.equal(await $('#weekBars .has-note').count(),1);
    await click('#notes [data-do=edit-note]');assert.equal(await $('#noteForm textarea').inputValue(),'Example question');
    await $('#noteForm textarea').fill('Updated example');await click('#noteForm .primary');
    assert.match(await $('#notes').innerText(),/Updated example/);
    await visit('cabinet');await click('#openSupply');await click('#stockSheet [data-span="90"]');
    assert.equal(await $('#stockSheet [data-span="90"]').getAttribute('aria-pressed'),'true');await capture('supply');
    await close('stockSheet');
    await visit('explore');
    const pin=$('#guideList .save-guide').first(),name=await pin.getAttribute('data-pin');
    await pin.click();await click('#pinnedGuide');
    assert.equal(await $('#guideList .medicine-row').count(),1);
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await context.setOffline(true);await page.reload();await ready();
    assert.equal(await $('body').getAttribute('data-scene'),'moon');
    assert.ok(await page.evaluate(async()=>{
      const assets=['bay-night.webp','bay-dawn.webp','bay-day.webp','objects.webp','NainomSerif-Bold.woff','week.mjs','coast.mjs'];
      return (await Promise.all(assets.map(async name=>(await fetch('./'+name)).ok))).every(Boolean);
    }));
    await visit('explore');await click('#pinnedGuide');
    assert.equal(await pin.getAttribute('data-pin'),name);
    await click('#guideList .medicine-row');await $('#smartProfileDialog').waitFor();
    assert.equal(await $('#smartProfileTitle').textContent(),name);
    const save='#smartProfileDialog .save-guide';
    assert.equal(await $(save).getAttribute('aria-pressed'),'true');
    await click(save);assert.equal(await $(save).getAttribute('aria-pressed'),'false');
    await click(save);await page.keyboard.press('Escape');
    await visit('today');await click('#apexGlobalSearch');
    await click('[data-apex-search=guides]');await $('#ascQuery').fill(name);
    assert.ok(await $('#ascSearchResults button').first().innerText().then(s=>s.includes('Saved')));
    await capture('search');
    await $('#ascSearchResults button').first().click();
    assert.equal(await $('#smartProfileTitle').textContent(),name);
    await page.keyboard.press('Escape');
    await click('#apexGlobalSearch');await $('#ascQuery').fill('Week at a glance');
    await $('#ascSearchResults button').first().click();await $('#weekSheet').waitFor();
    assert.deepEqual(errors,[]);
    console.log('Coast week, journal, stock, page help, scenes and offline bookmarks passed');
  }finally{await context.close()}
}
