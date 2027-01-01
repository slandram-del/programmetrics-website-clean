import assert from 'node:assert/strict';

export async function checkAssistant(browser, origin) {
  const context = await browser.newContext({
    viewport:{width:390,height:844}, isMobile:true, hasTouch:true, reducedMotion:'reduce',
    serviceWorkers:'block',
  });
  const reporting=origin+'/reporting.html';
  const errors=[], requests=[];
  let inspecting=false;
  // Block any outbound traffic, including unexpected requests for the entered data.
  await context.route('**/*', route=>{
    if(inspecting) requests.push(route.request().resourceType());
    if(inspecting || !route.request().url().startsWith(origin+'/')) return route.abort();
    return route.continue();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror', error=>errors.push(error.message));
  page.on('websocket', ()=>requests.push('websocket'));
  const open=page.locator('#reports .start');
  const panel=page.locator('#ask');
  const source=page.locator('#ask-source');
  const values=page.locator('#ask-values');
  const question=page.locator('#ask-question');
  const latest=page.locator('#ask-log .ask-answer').last();
  const storage=()=>page.evaluate(()=>[JSON.stringify(localStorage),JSON.stringify(sessionStorage),document.cookie]);
  const fit=async()=>{
    const ok=await panel.evaluate(el=>{
      const box=el.getBoundingClientRect();
      return box.left>=-1 && box.right<=innerWidth+1 && box.top>=-1 && box.bottom<=innerHeight+1 &&
        el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1;
    });
    assert(ok,'Assistant exceeds viewport at '+page.viewportSize().width+'px');
  };
  async function ask(text, expected, enter=false) {
    await question.fill(text);
    if(enter) await question.press('Enter');
    else await page.locator('#ask-send').tap();
    await latest.filter({hasText:expected}).waitFor();
    assert.match(await latest.innerText(),expected,text);
  }
  async function cleared(){
    assert(['sales','cost','satisfaction'].includes(await source.inputValue()),'Sample not restored');
    assert(!/Wave A37|Wave B82/i.test(await panel.textContent()),'Custom label retained in dialog');
    assert.doesNotMatch(await values.inputValue(),/Wave A37|Wave B82/);
    assert.equal(await question.inputValue(),'');
  }
  try {
    await page.goto(reporting);
    await page.evaluate(()=>document.fonts.ready);
    await open.focus();
    await page.keyboard.press('Enter');
    await panel.waitFor();
    assert(await panel.evaluate(el=>el.matches(':modal') && el.contains(document.activeElement)));
    await fit();
    assert.equal(await source.inputValue(),'sales');
    await source.selectOption('reach');
    await ask('What is the highest value?',/\b248\b/,true);
    await ask('Compare Feb and May',/Up 31/,true);
    await ask('Explain that',/219.*188/,true);
    await ask('Board update',/People served rose from 155 in Jan to 248 in Jun/);
    await page.evaluate(()=>window.print=()=>{});
    await latest.getByRole('button',{name:'Print'}).tap();
    await page.emulateMedia({media:'print'});
    assert(await page.locator('#ask-print').isVisible());
    assert.match(await page.locator('#ask-print').innerText(),/Fictional example/);
    assert(!(await page.locator('main').isVisible()));
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await source.selectOption('sales');
    await page.locator('#ask-summary').tap();
    await latest.filter({hasText:'Executive summary'}).waitFor();
    assert.match(await latest.innerText(),/Monthly sales increased from \$38,000.00/);
    assert.match(await latest.innerText(),/2 of 6 recorded values/);
    await source.selectOption('cost');
    await page.locator('#ask-summary').tap();
    assert.match(await latest.innerText(),/3 of 6 recorded values/);
    await source.selectOption('satisfaction');
    await page.locator('#ask-summary').tap();
    assert.match(await latest.innerText(),/11 percentage points/);
    await source.selectOption('sessions');
    await ask('What is the highest value?',/\b42\b/);
    await source.selectOption('completions');
    await ask('What is the highest value?',/\b84\b/);
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    assert(await open.evaluate(el=>el===document.activeElement),'Keyboard focus did not return');
    await open.tap();
    await page.locator('#ask-close').tap();
    await panel.waitFor({state:'hidden'});

    await page.goto('about:blank');
    await page.goto(reporting+'#ask');
    await panel.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.setViewportSize({width:320,height:640});
    await fit();
    await page.locator('#ask-edit').tap();
    await values.waitFor();
    await fit();
    const initialStorage=await storage();
    const initialURL=page.url();
    inspecting=true;
    await context.setOffline(true);
    await values.fill('Month,Rate\nJan,75\nFeb,wrong');
    await page.locator('#ask-apply').tap();
    await page.locator('#ask-error').waitFor();
    assert((await page.locator('#ask-error').innerText()).trim(),'Missing validation message');
    assert(await values.isVisible(),'Invalid data should remain editable');
    await values.fill('Period\tRate\nWave A37\t75\nWave B82\t80');
    await page.locator('#ask-unit').selectOption('percent');
    await page.locator('#ask-target').fill('78');
    await page.locator('#ask-apply').tap();
    await ask('How much did it change?',/\b5(?:\.0+)?\s+percentage points?/i,true);
    await ask('Did we meet the target?',/\b78(?:\.0+)?\s*%/);
    await fit();
    assert.equal(page.url(),initialURL,'Form changed the URL');
    assert.deepEqual(await storage(),initialStorage,'Unexpected browser storage change');
    await page.locator('#ask-clear').tap();
    await cleared();
    await page.locator('#ask-edit').tap();
    await values.fill('Period,Value\nWave A37,11\nWave B82,17');
    await page.locator('#ask-unit').selectOption('number');
    await page.locator('#ask-apply').tap();
    await ask('What is the average?',/\b14\b/);
    assert.equal(page.url(),initialURL);
    assert.deepEqual(await storage(),initialStorage);
    assert.deepEqual(requests,[],'The assistant attempted a network request');
    inspecting=false;
    await context.setOffline(false);
    await page.reload();
    if(!await panel.isVisible()) await open.tap();
    await panel.waitFor();
    await cleared();
    await page.setViewportSize({width:980,height:1768});
    await fit();
    assert.deepEqual(errors,[]);
    console.log('Assistant sample, custom data, keyboard, mobile layout and offline checks passed');
  } finally {
    await context.close();
  }
}
