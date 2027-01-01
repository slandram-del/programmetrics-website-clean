import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';

export async function checkDisplaySettings(browser, origin) {
  const context = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'no-preference'});
  await context.route(/^https?:/,route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  const opener=page.getByRole('button',{name:'Accessibility',exact:true});
  const panel=page.getByRole('dialog',{name:'Accessibility'});
  const close=panel.getByRole('button',{name:'Close accessibility panel'});
  const done=panel.getByRole('button',{name:'Done'});
  const root=page.locator('html');
  const size=()=>root.getAttribute('data-pm-size');
  const mainScale=()=>page.locator('main').evaluate(node=>Number(getComputedStyle(node).zoom));
  const home=origin+'/index.html';
  try {
    await page.goto(home);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.textContent.trim()),'Skip to content');
    await opener.focus();
    await page.keyboard.press('Enter');
    await close.waitFor();
    assert(await close.evaluate(el=>el===document.activeElement));
    await page.screenshot({path:'visual-verification/display-panel.png'});
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    assert.equal(await size(),'115');
    assert.equal(await mainScale(),1.15);
    await page.keyboard.press('Escape');
    await panel.waitFor({state:'hidden'});
    assert(await opener.evaluate(el=>el===document.activeElement));
    await page.reload();
    assert.equal(await size(),'115');
    await opener.tap();
    await panel.getByText('130%',{exact:true}).tap();
    for(const setting of ['More line spacing','Underline links','Reduce motion','High contrast']) {
      const toggle=panel.getByRole('switch',{name:setting});
      await toggle.tap();
      assert.equal(await toggle.getAttribute('aria-checked'),'true');
    }
    await page.screenshot({path:'visual-verification/display-contrast.png'});
    await done.tap();
    assert.equal(await mainScale(),1.3);
    assert.equal(await page.locator('.market-hero').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(0, 0, 0)');
    assert(await page.locator('.market-hero .secondary').evaluate(el=>getComputedStyle(el).textDecorationLine.includes('underline')));
    assert(await page.locator('.market-hero .market-blurb').evaluate(el=>parseFloat(getComputedStyle(el).lineHeight)/parseFloat(getComputedStyle(el).fontSize)>1.8));
    await page.locator('.pm-mobile-menu summary').tap();
    await page.locator('.pm-mobile-menu a[href="reporting.html"]').tap();
    await page.waitForURL(origin+'/reporting.html');
    assert(!await page.locator('.pm-mobile-menu nav').isVisible());
    assert.equal(await page.locator('.reading:visible .curve').evaluate(el=>getComputedStyle(el).animationName),'none');
    await page.goto(home+'?topic=surveys#examples');
    await page.waitForURL(origin+'/reporting.html?topic=surveys#examples');
    await page.locator('#examples').waitFor();
    assert.equal(await page.locator('#filters [data-topic="surveys"]').getAttribute('aria-pressed'),'true');
    assert(await page.locator('#set-surveys').isVisible());
    await page.screenshot({path:'visual-verification/display-reading.png',fullPage:true});

    // Check real HTTP loading and persisted settings, including CSP-protected dashboards.
    const pages=readdirSync('.').filter(file=>file.endsWith('.html')&&!readFileSync(file,'utf8').includes('http-equiv="refresh"'));
    for (const file of pages) {
      await page.goto(origin+'/'+file);
      await opener.waitFor();
      assert.equal(await size(),'130',file);
      assert.equal(await mainScale(),1.3,file);
      assert(await root.evaluate(el=>['spacing','links','contrast','motion'].every(k=>el.hasAttribute('data-pm-'+k))),file);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),file+' horizontal overflow');
    }
    await page.goto(origin+'/survey-reporting-sample.html?v=3');
    await page.locator('label[for="m2"]').tap();
    assert(await page.locator('.p2').isVisible());
    await opener.tap();
    await page.emulateMedia({media:'print'});
    assert(!await page.locator('#pm-access').isVisible());
    assert(!await page.locator('#pm-access-open').isVisible());
    assert.equal(await mainScale(),1);
    await page.emulateMedia({media:'screen'});
    await panel.getByRole('button',{name:'Reset all'}).tap();
    await done.tap();
    await page.goto(home);
    assert.equal(await size(),'100');
    assert(!await root.evaluate(el=>['spacing','links','contrast','motion'].some(k=>el.hasAttribute('data-pm-'+k))));
    assert(await page.evaluate(()=>localStorage.getItem('programmetrics.display.v1')===null));
    await page.setViewportSize({width:320,height:480});
    await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable');}}));
    await page.reload();
    await opener.tap();
    await panel.getByRole('switch',{name:'High contrast'}).tap();
    assert(await root.evaluate(el=>el.hasAttribute('data-pm-contrast')));
    assert(await panel.getByText('Preferences apply to this page only.',{exact:true}).isVisible());
    await done.tap();
    await panel.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('Accessibility panel passed on '+pages.length+' pages');
  } finally {await context.close()}
}
