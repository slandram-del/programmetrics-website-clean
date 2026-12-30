import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';

const pages = ['index.html','pricing.html','one-time-analytics.html','beta-testers.html','contact.html','privacy-policy.html','templates-workflow-apps.html','reporting-quick-start.html','resources/quick-data-tools.html'];
const viewports = [
  {name:'mobile',width:390,height:844},
  {name:'tablet',width:768,height:1024},
  {name:'desktop',width:1440,height:900},
];
const browser = await chromium.launch({headless:true});
mkdirSync('visual-verification',{recursive:true});
const results=[];
try {
  for (const viewport of viewports) {
    const context = await browser.newContext({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1});
    await context.route(/^https?:\/\//,route=>route.abort());
    for (const file of pages) {
      const page = await context.newPage();
      await page.goto('file://'+resolve(file),{waitUntil:'load'});
      const metrics=await page.evaluate(()=>{
        const heading=document.querySelector('h1');
        const visible=heading && !!(heading.getBoundingClientRect().width && heading.getBoundingClientRect().height);
        const images=[...document.querySelectorAll('img')];
        return {title:document.title,headingVisible:Boolean(visible),bodyWidth:document.body.scrollWidth,docWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth,brokenImages:images.filter(i=>!i.complete || i.naturalWidth===0).map(i=>i.getAttribute('src'))};
      });
      const pass=metrics.headingVisible && metrics.docWidth<=metrics.viewportWidth+2 && metrics.brokenImages.length===0;
      results.push({file,viewport:viewport.name,pass,...metrics});
      if(viewport.name!=='tablet') await page.screenshot({path:'visual-verification/'+file.replaceAll('/','-').replace('.html','')+'-'+viewport.name+'.png',fullPage:true});
      if(file==='resources/quick-data-tools.html'){
        await page.getByRole('button',{name:'Load fictional example'}).click();
        if(!await page.getByText('Exact duplicate rows (beyond first)',{exact:true}).isVisible()) throw new Error('CSV sample did not calculate');
        await page.locator('#mode').selectOption('rate');
        await page.getByRole('button',{name:'Load fictional example'}).click();
        if(!await page.getByText('90%',{exact:true}).isVisible()) throw new Error('Rate sample did not calculate');
        const downloadPromise=page.waitForEvent('download');
        await page.getByRole('button',{name:'Download summary text'}).click();
        const download=await downloadPromise;
        if(download.suggestedFilename()!=='programmetrics-rate-summary.txt') throw new Error('Incorrect download filename');
      }
      await page.close();
    }
    await context.close();
  }
} finally { await browser.close(); }
writeFileSync('visual-verification/results.json',JSON.stringify(results,null,2));
for (const r of results) console.log(JSON.stringify(r));
console.log('PASS '+results.filter(r=>r.pass).length+'/'+results.length);
if(results.some(r=>!r.pass)) process.exitCode=1;

