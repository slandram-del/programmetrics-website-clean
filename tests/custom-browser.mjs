import assert from 'node:assert/strict';

// Follow the public links without opening an email application or sending a request.
export async function checkCustomInquiries(browser,origin){
  const tools=['business','grant','kpi','monthly','project','survey','complete-toolkit','crew-gear'];
  const context=await browser.newContext({hasTouch:true,reducedMotion:'reduce'});
  const unexpected=[];
  await context.route(/^https?:/,route=>{
    const req=route.request();
    if(req.url().startsWith(origin+'/') && req.method()==='GET' &&
       ['document','script','stylesheet','image','font'].includes(req.resourceType()))return route.continue();
    unexpected.push(req.method()+' '+req.url());
    return route.abort();
  });
  const page=await context.newPage();
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  page.setDefaultTimeout(5000);
  page.on('pageerror',error=>unexpected.push(error.message));
  const selector=page.locator('#tool');
  async function checkPage(tool,lang){
    await selector.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(new URL(page.url()).pathname,'/custom.html');
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await selector.inputValue(),tool);
    assert.equal(await page.locator('select.pm-language').first().inputValue(),lang);
    assert.ok(await page.locator('#task').isVisible());
    assert.ok(await page.locator('#draft').isVisible());
    assert.ok(await page.locator('#copy').isVisible());
    assert.equal(await page.locator('#selection').textContent(),await selector.locator('option:checked').textContent());
    assert.match(await page.locator('#consent').innerText(),lang==='es'?/Nada se envía automáticamente/:/Nothing is sent automatically/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tool+' '+lang+' page width');
  }
  try{
    for(const [index,tool] of tools.entries()){
      const file=tool==='crew-gear'?'crew-gear/index.html':'preview-'+tool+'.html';
      for(const lang of ['en','es']){
        // Exercise every tool in both languages and at both breakpoints.
        const compact=index%2===(lang==='es'?0:1);
        await page.setViewportSize(compact?{width:320,height:700}:{width:1440,height:900});
        await page.goto(origin+'/'+file+'?lang='+lang);
        const link=page.locator('a.custom-inquiry:visible');
        assert.equal(await link.count(),1,file+' '+lang);
        assert.equal(await link.getAttribute('lang'),lang);
        const url=new URL(await link.evaluate(a=>a.href));
        url.searchParams.sort();
        assert.equal(url.href,origin+'/custom.html?lang='+lang+'&tool='+tool);
        await link.tap();
        await checkPage(tool,lang);
      }
    }
    await page.goto(origin+'/custom.html?lang=en');
    await checkPage('new','en');
    const english=await page.locator('main h1').innerText();
    await selector.selectOption('project');
    await page.locator('select.pm-language').first().selectOption('es');
    await checkPage('project','es');
    assert.notEqual(await page.locator('main h1').innerText(),english);
    await page.goto(origin+'/custom.html?tool=unknown&lang=es');
    await checkPage('new','es');
    for(const lang of ['en','es']){
      await page.goto(origin+'/custom.html?tool=crew-gear&lang='+lang+'&task=ignored');
      const task=page.locator('#task');
      assert.equal(await task.inputValue(),'');
      await page.locator('#copy').click();
      assert.equal(await task.getAttribute('aria-invalid'),'true');
      assert.ok(await task.evaluate(e=>document.activeElement===e));
      const input='A & B / 10% + año\nShift-42';
      await task.fill(input);
      await page.locator('#copy').click();
      const manual=page.locator('#request-text');
      await manual.waitFor();
      const label=lang==='es'?'Herramienta o proyecto':'Tool or project';
      const selected=await page.locator('#selection').textContent();
      assert.equal(await manual.inputValue(),label+': '+selected+'\n\n'+input);
      assert.equal(await page.locator('main a[href^="mailto:"]').getAttribute('href'),'mailto:hello@programmetrics.io');
      assert.ok(await manual.evaluate(e=>e.readOnly&&e.selectionStart===0&&e.selectionEnd===e.value.length));
      assert.ok(await page.evaluate(text=>![location.href,JSON.stringify(localStorage),JSON.stringify(sessionStorage)].some(s=>s.includes(text)),'Shift-42'));
      await page.reload();
      assert.equal(await task.inputValue(),'');
    }
    assert.deepEqual(unexpected,[]);
  }finally{await context.close();}

  const fallback=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:700}});
  try{
    await fallback.route(/^https?:/,route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const page=await fallback.newPage();
    await page.goto(origin+'/custom.html?lang=es');
    assert.ok(await page.locator('#manual-start').isVisible());
    assert.ok(await page.locator('main a[href="mailto:hello@programmetrics.io"]').isVisible());
    assert.ok(await page.locator('#composer').isHidden());
  }finally{await fallback.close();}
}
