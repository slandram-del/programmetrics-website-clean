import { checkExpandedDemos } from './demo-expansion.mjs';
import { checkAssistant } from './ask-browser.mjs';
import { checkDisplaySettings } from './accessibility.mjs';
import { checkCustomInquiries } from './custom-browser.mjs';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const policies=['privacy-policy.html','terms-of-service.html','refund-liability-policy.html','security-data-use.html'];
const pages = ['program-evaluation-dashboard-template.html','monthly-reporting-automation-template.html','survey-reporting-template.html','referral-service-tracker-template.html','index.html','reporting.html','pricing.html','one-time-analytics.html','beta-testers.html','contact.html',...policies,'custom.html','templates-workflow-apps.html','reporting-quick-start.html','resources/quick-data-tools.html'];
const newHeaders=['index.html','reporting.html','pricing.html','templates-workflow-apps.html','reporting-quick-start.html','custom.html',...policies];
const viewports = [
  {name:'mobile',width:390,height:844},
  {name:'compact-phone',width:320,height:700},
  {name:'tablet',width:768,height:1024},
  {name:'desktop',width:1440,height:900},
];
// Real same-origin HTTP is required for HTML download attributes; file://
 // can navigate rather than download in Chromium.
const root=resolve('.');
const server=createServer((req,res)=>{
  try{
    const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!path.startsWith(root+'/')){res.writeHead(403).end();return;}
    const ext=path.split('.').pop();
    const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',txt:'text/plain; charset=utf-8',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',woff:'font/woff'};
    const bytes=readFileSync(path);
    res.writeHead(200,{'Content-Type':types[ext]||'application/octet-stream'});res.end(bytes);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const localOrigin='http://127.0.0.1:'+server.address().port;
const browser = await chromium.launch({headless:true,executablePath:process.env.PM_CHROMIUM || undefined});
mkdirSync('visual-verification',{recursive:true});
const results=[];
try {
  await checkAssistant(browser,localOrigin);
  await checkDisplaySettings(browser,localOrigin);
  await checkCustomInquiries(browser,localOrigin);
  await checkExpandedDemos(browser,localOrigin);
  // Some phones report a desktop width in portrait. Check both the stacked
  // chart and the footer when a taller viewport has room for the entire page.
  for (const [width,height] of [[780,1400],[980,1768],[1080,1920],[1024,1366]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
    await page.goto(localOrigin+'/index.html');
    await page.evaluate(()=>document.fonts.ready);
    const homeLayout=await page.evaluate(()=>({
      gap:innerHeight-document.querySelector('footer').getBoundingClientRect().bottom,
      overflow:document.documentElement.scrollWidth-innerWidth,
    }));
    if(homeLayout.gap>1 || homeLayout.overflow>1)throw new Error('Homepage layout at '+width+'x'+height+' '+JSON.stringify(homeLayout));
    if(width===980)await page.screenshot({path:'visual-verification/index-tall-portrait.png',fullPage:true});
    await page.goto(localOrigin+'/reporting.html');
    await page.evaluate(()=>document.fonts.ready);
    const layout=await page.evaluate(()=>{
      const box=selector=>document.querySelector(selector).getBoundingClientRect();
      return {
        gap:innerHeight-box('footer').bottom,
        overflow:document.documentElement.scrollWidth-innerWidth,
        stacked:box('.snapshot').top>=box('#reports .market-copy').bottom,
      };
    });
    if(layout.gap>1 || layout.overflow>1 || layout.stacked!==(width<820)){
      throw new Error('Reporting layout at '+width+'x'+height+' '+JSON.stringify(layout));
    }
    if(width===980){
      await page.screenshot({path:'visual-verification/reporting-tall-portrait.png',fullPage:true});
      await page.locator('.snapshot').getByText('Costs',{exact:true}).tap();
      if(await page.locator('.reading:visible strong').innerText()!=='$27,200')throw new Error('Portrait chart did not switch to Costs');
    }
    await page.close();
  }
  for (const viewport of viewports) {
    const context = await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1});
    await context.route(/^https?:\/\//,route=>route.request().url().startsWith(localOrigin+'/')?route.continue():route.abort());
    // Verify the first tap from each public gallery, including real touch events.
    const touch=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    await touch.route(/^https?:\/\//,route=>route.request().url().startsWith(localOrigin+'/')?route.continue():route.abort());
    const tab=await touch.newPage();
    // Follow demo routes and inspect the exact payment URL without visiting a payment provider.
    for(const file of ['index.html','pricing.html','templates-workflow-apps.html']){
      await tab.goto(localOrigin+'/'+file);
      const offer=tab.locator(file==='index.html'?'.market-hero .primary':'.gear-links a').first();
      // The home links use display:contents. Tap their visible actions, which have real hit boxes.
      const action=file==='index.html'?offer.locator('.work-action'):offer;
      if(!await action.isVisible() || await offer.getAttribute('href')!=='crew-gear/index.html')throw Error('Missing demo link: '+file);
      for(const selector of file==='index.html'?['#inventory .home-buy']:['.gear-links .buy-gear']){
        const buy=tab.locator(selector);
        if(!await buy.isVisible()||await buy.getAttribute('href')!==(file==='index.html'?'crew-gear/index.html#full':'https://programmetrics.gumroad.com/l/jzeynt'))throw Error('Unexpected Crew Gear listing: '+file);
      }
      await Promise.all([tab.waitForURL(localOrigin+'/crew-gear/index.html'),action.tap()]);
      if(await tab.locator('#teams a.open-stock').count()!==6)throw Error('Six inventory demos required');
      for(const selector of ['.buy-now','.buybox a.action','.templates-buy']){
        const buy=tab.locator(selector);
        if(!await buy.isVisible()||await buy.getAttribute('href')!==(selector==='.buy-now'?'#full':selector==='.templates-buy'?'https://programmetrics.gumroad.com/l/uxpkvn':'https://programmetrics.gumroad.com/l/jzeynt'))throw Error('Missing inventory purchase action: '+selector);
      }
    }
    // Follow both choices on the home page and the existing links in previews and dashboards.
    await tab.goto(localOrigin+'/index.html');
    const reports=tab.locator('.market-hero .secondary');
    const examples=reports.locator('.work-action');
    if(!await examples.isVisible() || await reports.getAttribute('href')!=='reporting.html')throw Error('Missing reporting link');
    await Promise.all([tab.waitForURL(localOrigin+'/reporting.html'),examples.tap()]);
    await tab.locator('#reports .start').waitFor();
    await tab.locator('#reports .snapshot').waitFor();
    await tab.goto(localOrigin+'/index.html#examples');
    await tab.waitForURL(localOrigin+'/reporting.html#examples');
    await tab.locator('#set-business').waitFor();
    async function returnToExamples(link,topic){
      const target='?topic='+topic+'#examples';
      if(await link.getAttribute('href')!=='index.html'+target)throw Error('Missing original return route for '+topic);
      await Promise.all([tab.waitForURL(localOrigin+'/reporting.html'+target),link.tap()]);
      await tab.locator('#set-'+topic).waitFor();
      if(await tab.locator('#filters [data-topic="'+topic+'"]').getAttribute('aria-pressed')!=='true')throw new Error('Topic not restored: '+topic);
    }
    for(const [topic,stem] of [['business','monthly-reporting-automation'],['surveys','survey-reporting'],['programs','program-evaluation-dashboard'],['programs','referral-service-tracker']]){
      await tab.goto(localOrigin+'/reporting.html');
      await tab.locator('#filters [data-topic="'+topic+'"]').tap();
      const dest=stem+'-sample.html';
      await Promise.all([tab.waitForURL(localOrigin+'/'+dest),tab.locator('a.example[href="'+dest+'"]').tap()]);
      await tab.getByText('Choose a metric',{exact:true}).waitFor({state:'visible'});
      await returnToExamples(tab.getByText('Back to examples',{exact:true}),topic);
      await tab.goto(localOrigin+'/templates-workflow-apps.html');
      await Promise.all([tab.waitForURL(localOrigin+'/'+dest+'?v=3'),tab.locator('a.sf-workbook[href="'+dest+'?v=3"] .sf-link').tap()]);
    }
    for(const [topic,stem] of [['business','business'],['business','kpi'],['projects','project'],['projects','monthly'],['surveys','survey'],['programs','grant'],['programs','complete-toolkit']]){
      await tab.goto(localOrigin+'/reporting.html');
      await tab.locator('#filters [data-topic="'+topic+'"]').tap();
      const dest='preview-'+stem+'.html?topic='+topic;
      await Promise.all([tab.waitForURL(localOrigin+'/'+dest),tab.locator('#examples a[href$="'+dest+'"]:visible').tap()]);
      await tab.locator('#template-demo[data-tool="'+stem+'"]').waitFor({state:'visible'});
      await returnToExamples(tab.locator('.preview-actions').getByText('Back to examples',{exact:true}),topic);
    }
    // A tap should switch the story in place, with the summary and points in sync.
    await tab.goto(localOrigin+'/reporting.html');
    const snapshot=tab.locator('.snapshot');
    for (const [name,value,change] of [['Sales','$56,000','+9.8%'],['Costs','$27,200','-2.9%'],['Satisfaction','89%','+4 pts']]) {
      await snapshot.getByText(name,{exact:true}).tap();
      const panel=snapshot.locator('.reading:visible');
      if (await panel.count()!==1 || await panel.locator('strong').textContent()!==value ||
         !(await panel.locator('.delta').innerText()).includes(change))throw new Error('Inconsistent monthly example for '+name);
      await panel.getByText('What changed in June?',{exact:true}).tap();
      await snapshot.locator('.ask-open').waitFor({state:'visible',timeout:5000});
      if(await tab.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw new Error('Sample overflow: '+name);
    }
    await tab.goto(localOrigin+'/reporting.html#resources');
    for (const file of ['monthly-report-planner','data-quality-checklist','quick-data-tools']){
      const tool=tab.locator('#resources a.tool[href^="resources/'+file+'.html"]');
      const destination=localOrigin+'/resources/'+file+'.html'+(file==='quick-data-tools'?'':'?v=fillable1');
      await tab.evaluate(()=>document.fonts.ready);
      await tool.scrollIntoViewIfNeeded();
      await Promise.all([tab.waitForURL(destination),tool.tap()]);
      if(!await tab.locator('main h1').isVisible())throw new Error('Free tool did not open: '+file);
      await tab.goto(localOrigin+'/reporting.html#resources');
    }
    await touch.close();
    for (const file of pages) {
      const page = await context.newPage();
      await page.goto('file://'+resolve(file),{waitUntil:'load'});
      await page.evaluate(async()=>{
        await document.fonts.ready;
        await Promise.all(Array.from(document.images,img=>{img.loading='eager';return img.decode().catch(()=>{})}));
      });
      const metrics=await page.evaluate(()=>{
        const heading=document.querySelector('h1');
        const visible=heading && !!(heading.getBoundingClientRect().width && heading.getBoundingClientRect().height);
        const images=[...document.querySelectorAll('img')];
        return {title:document.title,headingVisible:Boolean(visible),bodyWidth:document.body.scrollWidth,docWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,brokenImages:images.filter(i=>!i.complete || i.naturalWidth===0).map(i=>i.getAttribute('src'))};
      });
      const pass=metrics.headingVisible && metrics.docWidth<=metrics.viewportWidth+2 && metrics.brokenImages.length===0;
      results.push({file,viewport:viewport.name,pass,...metrics});
      if(viewport.name!=='tablet') await page.screenshot({path:'visual-verification/'+file.replaceAll('/','-').replace('.html','')+'-'+viewport.name+'.png',fullPage:true});
      if(file!=='resources/quick-data-tools.html'){
        const refreshed=newHeaders.includes(file);
        const mobile=viewport.width<=(['index.html','reporting.html'].includes(file)?1099:!refreshed||file==='reporting-quick-start.html'?1320:1049);
        const menu=page.locator('.pm-mobile-menu'),desktop=page.locator('.pm-desktop-nav');
        if(mobile){
          if(!await menu.isVisible()||await desktop.isVisible())throw new Error('Mobile navigation visibility: '+file);
          const height=await page.locator('.site-header').evaluate(h=>h.getBoundingClientRect().height);
          if(height>80)throw new Error('Mobile header exceeds 80px: '+file+' '+height);
          if(await menu.locator('nav').isVisible())throw new Error('Menu must start closed: '+file);
          await menu.locator('summary').click();
          const names=refreshed?['Inventory','Reporting','Pricing','Free tools','Try AI insights']:['Free resources'];
          for(const name of names)if(!await menu.getByRole('link',{name,exact:true}).isVisible())throw new Error('Menu missing '+name+': '+file);
          await menu.locator('summary').click();
          if(await menu.locator('nav').isVisible())throw new Error('Menu did not close: '+file);
        }else if(!await desktop.isVisible()||await menu.isVisible())throw new Error('Desktop navigation visibility: '+file);
        if(file==='index.html'&&viewport.name==='mobile'){
          const button=page.locator('.market-hero .primary .work-action');
          const bottom=await button.evaluate(e=>e.getBoundingClientRect().bottom);
          if(bottom>viewport.height)throw new Error('Primary action is below fold');
          for (const [name,path,target] of [['Inventory','crew-gear/index.html','#teams'],['Reporting','reporting.html','#reports .snapshot'],['Try AI insights','reporting.html#ask','#ask']]){
            await page.goto(localOrigin+'/index.html');
            await menu.locator('summary').click();
            await Promise.all([page.waitForURL(localOrigin+'/'+path),menu.getByRole('link',{name,exact:true}).click()]);
            await page.locator(target).waitFor();
          }
        }
      }
      if(policies.includes(file)){
        const language=page.locator('select.pm-language').first();
        const main=page.locator('main');
        const title=main.locator('h1:visible');
        const english=await title.innerText();
        await language.selectOption('es');
        if(await title.innerText()===english || await page.locator('html').getAttribute('lang')!=='es')throw Error('Policy language: '+file);
        if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Spanish policy overflow: '+file);
        const spanish=await main.innerText();
        if(!/datos/i.test(spanish)||!/beta/i.test(spanish))throw Error('Spanish policy boundaries: '+file);
        await language.selectOption('en');
        if(await title.innerText()!==english)throw Error('Policy language did not reset: '+file);
      }
      if(file.endsWith('-template.html')){
        const target=file.replace('-template.html','-sample.html?v=3');
        await page.getByRole('link',{name:/^Open interactive dashboard/}).click();
        if(!page.url().endsWith('/'+target) || !await page.getByText('Sample dashboard · Fictional data',{exact:true}).isVisible())throw new Error('Sample navigation failed: '+file);
        const views=new Set();
        for(const metric of await page.locator('fieldset label').all()){
          await metric.click();
          if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw new Error('Dashboard overflow: '+target);
          const selected=page.locator('section.panel:visible');
          if(await selected.count()!==1)throw new Error('Missing chart: '+target);
          views.add(await selected.locator('h2').innerText());
        }
        if(views.size!==3)throw new Error('Metric switch failed: '+target);
        await page.emulateMedia({media:'print'});
        if(!await page.locator('.panel:visible').isVisible() || await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)!=='rgb(255, 255, 255)')throw new Error('Dashboard print failed: '+target);
        await page.emulateMedia({media:'screen'});
        await page.getByRole('link',{name:'About this workbook'}).click();
        if(!page.url().endsWith('/'+file+'?v=3'))throw new Error('Sample return failed: '+target);
        const info=page.locator('main details summary').first();
        if(await info.count()){
          await info.click();
          if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw new Error('Overflow in detail: '+file);
        }
      }
      if(file==='templates-workflow-apps.html'){
        const ids=['kpi','monthly','survey','business','grant','project','complete-toolkit'];
        for(const id of ids){
          const card=page.locator('a.sf-product-link[href="preview-'+id+'.html"]');
          await card.click();
          if(!page.url().endsWith('preview-'+id+'.html'))throw new Error('Preview link failed: '+id);
          await page.locator('#template-demo[data-tool="'+id+'"]').waitFor({state:'visible'});
          const detail=await page.evaluate(()=>({
            width:document.documentElement.scrollWidth,viewport:innerWidth,
            scripts:[...document.scripts].map(s=>s.defer&&s.getAttribute('src')).sort(),
            fallbackHidden:document.querySelector('#demo-fallback').getClientRects().length===0,
            mobile:getComputedStyle(document.querySelector('#demo-fallback .mobile-results')).display,
          }));
          const scripts=['accessibility.js?v=1','pm-language.js?v=3','return.js?v=1','template-demo.js?v=3','template-print.js?v=2'];
          if(detail.width>detail.viewport+2||JSON.stringify(detail.scripts)!==JSON.stringify(scripts)||!detail.fallbackHidden||((viewport.width<=640)!==(detail.mobile!=='none')))throw new Error('Preview layout or isolation: '+id+' '+JSON.stringify(detail));
          if(viewport.name!=='tablet')await page.screenshot({path:'visual-verification/preview-'+id+'-'+viewport.name+'.png',fullPage:true});
          await page.getByRole('link',{name:'All reporting tools',exact:true}).click();
          if(!page.url().includes('templates-workflow-apps.html#offline-catalog'))throw new Error('Preview return link failed: '+id);
        }
      }
      if(file==='reporting-quick-start.html'){
        await page.goto(localOrigin+'/reporting-quick-start.html');
        for(const stem of ['monthly-report-planner','data-quality-checklist']){
          const pending=page.waitForEvent('download');
          await page.locator('a[href="resources/'+stem+'.html"][download]').click();
          const download=await pending;
          const fs=await import('node:fs/promises');
          const bytes=await fs.readFile(await download.path(),'utf8');
          if(bytes!==readFileSync('resources/'+stem+'.html','utf8')||!bytes.includes('--turquoise:#5eead4'))throw new Error('Unbranded downloaded resource: '+stem);
          await page.locator('a[href^="resources/'+stem+'.html"]:not([download])').click();
          const metrics=await page.evaluate(()=>({docWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,bg:getComputedStyle(document.body).backgroundImage}));
          if(metrics.docWidth>metrics.viewportWidth+2||!metrics.bg.includes('rgb(7, 24, 39)'))throw new Error('Resource brand/layout: '+stem);
          await page.locator('textarea').first().fill('January target review');
          await page.locator('input[type=checkbox]').first().check();
          if(stem==='monthly-report-planner'){
            await page.locator('#add').click();
            await page.locator('.measure').nth(1).locator('textarea').first().fill('Second measure');
          }
          await page.emulateMedia({media:'print'});
          if(!await page.getByText('January target review',{exact:true}).isVisible() || !await page.locator('input:checked+.ink').isVisible())throw new Error('Worksheet print values: '+stem);
          if(stem==='monthly-report-planner'&&!await page.getByText('Second measure',{exact:true}).isVisible())throw new Error('Extra measure missing');
          if(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)!=='rgb(255, 255, 255)')throw new Error('Print background: '+stem);
          await page.emulateMedia({media:'screen'});
          const copyWait=page.waitForEvent('download');
          await page.locator('[data-save]').first().click();
          const copy=await copyWait;
          if(copy.suggestedFilename()!==stem+'-filled.html')throw new Error('Editable copy filename: '+stem);
          const fileName=resolve('visual-verification',stem+'-filled.html');
          await copy.saveAs(fileName);
          const saved=await context.newPage();
          try {
            await saved.goto('file://'+fileName);
            if(!await saved.locator('html.ready').count() || await saved.locator('textarea').first().inputValue()!=='January target review'|| !await saved.locator('input').first().isChecked())throw new Error('Saved copy state: '+stem);
            if(stem==='monthly-report-planner'&&await saved.locator('.measure').nth(1).locator('textarea').first().inputValue()!=='Second measure')throw new Error('Missing saved measure');
          } finally {await saved.close();await fs.unlink(fileName);}
          await page.goBack();
        }
      }
      if(file==='resources/quick-data-tools.html'){
        const theme=await page.evaluate(()=>getComputedStyle(document.body).backgroundImage);
        if(!theme.includes('rgb(7, 24, 39)'))throw new Error('Free tool is not branded');
        await page.getByRole('button',{name:'Load fictional example'}).click();
        if(!await page.getByText('Exact duplicate rows (beyond first)',{exact:true}).isVisible()) throw new Error('CSV sample did not calculate');
        await page.locator('#mode').selectOption('rate');
        await page.getByRole('button',{name:'Load fictional example'}).click();
        if(!await page.locator('#result .mobile-results:visible, #result .table-wrap:visible').getByText('90%',{exact:true}).isVisible()) throw new Error('Rate sample did not calculate');
        const downloadPromise=page.waitForEvent('download');
        await page.getByRole('button',{name:'Download summary text'}).click();
        const download=await downloadPromise;
        await page.emulateMedia({media:'print'});
        if(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor)!=='rgb(255, 255, 255)')throw new Error('Quick tool print background');
        await page.emulateMedia({media:'screen'});
        if(download.suggestedFilename()!=='programmetrics-rate-summary.txt') throw new Error('Incorrect download filename');
      }
      await page.close();
    }
    await context.close();
  }
} finally { await browser.close(); await new Promise(r=>server.close(r)); }
writeFileSync('visual-verification/results.json',JSON.stringify(results,null,2));
for (const r of results) console.log(JSON.stringify(r));
console.log('PASS '+results.filter(r=>r.pass).length+'/'+results.length);
if(results.some(r=>!r.pass)) process.exitCode=1;

