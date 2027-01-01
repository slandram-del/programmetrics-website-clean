import assert from 'node:assert/strict';

// Expected lead metric after using each built-in sample change.
const scenarios = {
  kpi:'2 of 3', monthly:'95.83%', survey:'90%', business:'4,000',
  grant:'2 of 2', project:'0 of 3', csv:'0 of 12', rate:'95%',
};

export async function checkExpandedDemos(browser,localOrigin) {
  const context=await browser.newContext({viewport:{width:320,height:740},hasTouch:true,reducedMotion:'reduce'});
  const unexpected=[];
  await context.route(/^https?:/,route=>{
    const request=route.request();
    if(request.url().startsWith(localOrigin+'/') && request.method()==='GET' &&
       ['document','script','stylesheet','font','image'].includes(request.resourceType()))return route.continue();
    unexpected.push(request.url());
    return route.abort();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>unexpected.push(error.message));
  page.on('download',item=>unexpected.push('download '+item.suggestedFilename()));
  await page.addInitScript(()=>{window.print=()=>{throw Error('Demo opened the print dialog')};});
  const $=selector=>page.locator(selector);
  const paper=$('#td-paper'), toggle=$('#td-print-preview'), picker=$('#td-mode');
  const rows=$('.td-rows .td-row'), extra=$('.td-row.td-extra'), add=$('#td-add');
  const lang=$('select.pm-language').first();
  const reading=()=>$('#td-main').innerText();
  async function report(label){
    assert.ok(await paper.isVisible(),label+' report hidden');
    assert.equal(await toggle.getAttribute('aria-expanded'),'true',label);
    assert.ok((await paper.locator('.td-print-label').innerText()).includes(await reading()),label+' missing live result');
    assert.equal(await paper.locator('dl dd').first().innerText(),String(await rows.count()),label+' report row count');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' page overflow');
    assert.equal(await paper.locator('a[download],input,select,textarea').count(),0,label+' read-only preview');
    return paper.locator('.td-sheet').innerText();
  }
  try{
    const modes=Object.keys(scenarios);
    for(const product of [...modes.slice(0,6),'complete-toolkit']){
      const toolkit=product==='complete-toolkit';
      await page.goto(localOrigin+'/preview-'+product+'.html?lang=en');
      await page.evaluate(()=>document.fonts.ready);
      if(toolkit)assert.deepEqual((await picker.locator('option').evaluateAll(os=>os.map(o=>o.value))).sort(),[...modes].sort());
      assert.ok(await paper.isHidden(),product);
      await toggle.tap();
      let previous;
      for(const mode of toolkit?modes:[product]){
        const label=product+' / '+mode;
        if(toolkit)await picker.selectOption(mode);
        const count=await rows.count(), baseline=await reading(), initial=await report(label);
        assert.notEqual(initial,previous,label+' stale previous mode');
        await $('#td-try').tap();
        assert.equal(await reading(),scenarios[mode],label+' sample change');
        assert.notEqual(await report(label),initial,label+' sample change missing from paper');
        await $('#td-reset').tap();
        assert.equal(await reading(),baseline,label+' reset');
        await add.tap();
        assert.equal(await rows.count(),count+1,label+' added row');
        if(mode==='business')assert.equal(await reading(),'5,500',label+' added revenue less costs');
        const added=await report(label);
        assert.notEqual(added,initial,label+' missing added row');
        const edit=$('#td-'+count+'-'+(mode==='project'||mode==='csv'?1:0));
        if(mode==='project')await edit.selectOption('done');
        else if(mode==='csv')await edit.selectOption('blank');
        else await edit.fill('0');
        const value=await edit.inputValue();
        assert.notEqual(await report(label),added,label+' row edit missing from paper');
        if(mode!=='csv'){
          const preset=extra.locator('.td-preset');
          await preset.selectOption('1');
          assert.ok((await report(label)).includes(await preset.locator('option:checked').innerText()),label+' missing preset');
        }
        assert.match(await paper.locator('.td-disclaimer').innerText(),/in English or Spanish/i);
        const english=await paper.innerText();
        await lang.selectOption('es');
        assert.equal(await edit.inputValue(),value,label+' lost edit in Spanish');
        assert.match(await $('#td-title').innerText(),/Prueba/);
        assert.match(await paper.locator('.td-disclaimer').innerText(),/en español o inglés/i);
        if(mode==='survey')assert.match(await paper.innerText(),/Respuestas que cumplen el criterio/);
        assert.notEqual(await report(label),english,label+' untranslated paper');
        // CSV uses fixed choices, including deliberate blanks. All other modes accept edits.
        if(mode!=='csv'){
          const field=$('#td-0-0'), valid=await field.inputValue();
          await field.fill('');
          assert.equal(await field.getAttribute('aria-invalid'),'true',label);
          assert.ok(await paper.isHidden(),label+' invalid report visible');
          assert.ok(await toggle.isDisabled(),label+' invalid preview available');
          await field.fill(valid);
          await report(label);
        }
        await extra.locator('.td-remove').tap();
        assert.equal(await rows.count(),count,label+' remove');
        await lang.selectOption('en');
        assert.equal(await report(label),initial,label+' removed row still on paper');
        await add.tap();
        if(toolkit&&mode==='kpi'){
          await add.tap();
          await add.tap();
          assert.equal(await extra.count(),3);
          assert.ok(await add.isDisabled(),'row limit');
          await report(label);
          await extra.nth(1).locator('.td-remove').tap();
          assert.ok(await add.isEnabled(),'row limit should release after removal');
          assert.equal(await extra.count(),2);
        }
        await $('#td-reset').tap();
        assert.equal(await extra.count(),0,label+' reset left extra rows');
        previous=await report(label);
      }
      await toggle.tap();
      assert.ok(await paper.isHidden(),product+' preview did not close');
    }
    assert.deepEqual(unexpected,[]);
  } finally { await context.close(); }
}
