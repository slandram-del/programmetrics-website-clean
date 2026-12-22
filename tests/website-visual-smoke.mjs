import { verifyForms } from './website-form-smoke.mjs';
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';

const pages = ['index.html','pricing.html','one-time-analytics.html','beta-testers.html','templates-workflow-apps.html','contact.html','privacy-policy.html'];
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
      if(viewport.name!=='tablet') await page.screenshot({path:'visual-verification/'+file.replace('.html','')+'-'+viewport.name+'.png',fullPage:true});
      await page.close();
    }
    await context.close();
  }
  await verifyForms(browser);
} finally { await browser.close(); }
writeFileSync('visual-verification/results.json',JSON.stringify(results,null,2));
for (const r of results) console.log(JSON.stringify(r));
console.log('PASS '+results.filter(r=>r.pass).length+'/'+results.length);
if(results.some(r=>!r.pass)) process.exitCode=1;
