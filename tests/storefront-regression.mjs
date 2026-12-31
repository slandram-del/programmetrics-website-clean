import './intent-test.mjs';
import './series-test.mjs';
import './analysis-test.mjs';
import { brandHead, brandLink, offlineHeader } from '../tools/brand.mjs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const root=resolve(import.meta.dirname,'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const pages=['index.html','templates-workflow-apps.html','reporting-quick-start.html'];
const resources=['resources/monthly-report-planner.txt','resources/data-quality-checklist.txt'];
const accessScript='<script src="accessibility.js?v=1" defer></script>';
const digest='sha256-'+createHash('sha256').update(readFileSync(resolve(root,'accessibility.js'))).digest('base64');
const languageDigest='sha256-'+createHash('sha256').update(readFileSync(resolve(root,'pm-language.js'))).digest('base64');
const languageScript='<script src="pm-language.js?v=1" defer></script>';
const sampleLanguageScript='<script src="pm-language.js?v=1" defer integrity="'+languageDigest+'"></script>';
const sampleScript='<script src="accessibility.js?v=1" defer integrity="'+digest+'"></script>';

test('all public pages use the local accessibility panel, with no trackers or new network calls',()=>{
 const panel=read('accessibility.js');
 assert.doesNotMatch(panel,/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|gtag|ga|dataLayer|fbq)\b|document\.cookie|https?:\/\//i);
 assert.ok(existsSync(resolve(root,'accessibility.css')));
 const formScripts={
   'beta-testers.html':'<script src="beta-testers.js?v=20261117-beta-interest" defer></script>',
   'templates-workflow-apps.html':'<script src="template-feedback.js?v=20260810-template-feedback" defer></script>',
 };
 for(const file of readdirSync(root).filter(f=>f.endsWith('.html'))){
   const html=read(file);
   if(html.includes('http-equiv="refresh"'))continue;
   const sample=file.endsWith('-sample.html');
   const script=sample?sampleScript:accessScript;
   assert.equal(html.split('<link rel="stylesheet" href="accessibility.css?v=1">').length,2,file);
   assert.equal(html.split(script).length,2,file);
   if(sample)assert.ok(html.includes("script-src '"+digest+"'"),file);
   const langScript=sample?sampleLanguageScript:languageScript;
   assert.ok(html.includes(langScript),file);
   if(sample)assert.ok(html.includes(languageDigest),file);
   let remaining=html.replace(script,'').replace(langScript,'');
   if(formScripts[file])remaining=remaining.replace(formScripts[file],'');
   if(file==='index.html'){
     assert.ok(html.includes("connect-src 'none'; form-action 'none'"));
     for(const part of ['intent','series','analysis','analysis-es','ask']){
       const name='pm-'+part+'.js';
       const version=part==='ask'?4:part==='analysis'?2:1;
       const tag='<script src="'+name+'?v='+version+'" defer></script>';
       assert.ok(remaining.includes(tag),name);
       remaining=remaining.replace(tag,'');
       assert.doesNotMatch(read(name),/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|gtag|dataLayer|fbq|localStorage|sessionStorage|indexedDB|innerHTML|eval)\b|document\.cookie|https?:\/\//i,name);
     }
   }
   if(file==='index.html'){
     for(const name of ['samples','paths']){
       const tag='<script '+(name==='paths'?'defer src="paths.js?v=1"':'src="samples.js?v=1" defer')+'></script>';
       assert.ok(remaining.includes(tag),name);
       remaining=remaining.replace(tag,'');
       assert.doesNotMatch(read(name+'.js'),/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|gtag|dataLayer|fbq|localStorage|sessionStorage|indexedDB|innerHTML|eval)\b|document\.cookie|https?:\/\//i);
     }
   }
   if(file.startsWith('preview-'))remaining=remaining.replace('<script src="return.js?v=1" defer></script>','');
   assert.doesNotMatch(remaining,/<script\b/i,file);
 }
 for(const file of readdirSync(resolve(root,'resources')).filter(f=>f.endsWith('.html'))){
   assert.doesNotMatch(read('resources/'+file),/accessibility\.(?:js|css)/i,file);
 }
});

test('insights-first navigation and existing product boundaries',()=>{
 const h=read('index.html');assert.match(h,/Try AI insights/);assert.match(h,/Browse examples/);
 assert.match(h,/Essential Insights/);assert.match(h,/\$49 per analysis order/);assert.match(h,/unrestricted public checkout is not yet available/);
 const g=read('templates-workflow-apps.html');assert.match(g,/Starter workbook catalog/);assert.match(g,/Downloads are not yet available/);assert.match(g,/preparing free delivery by verified email/);assert.match(g,/will not include an Essential Insights analysis/);
 for(const path of ['program-evaluation-dashboard-sample.html','monthly-reporting-automation-sample.html','survey-reporting-sample.html','referral-service-tracker-sample.html'])assert.ok(g.includes(path));
});
test('download destinations are local, actual, distinct text aids',()=>{
 const h=read('reporting-quick-start.html');for(const p of resources){assert.ok(existsSync(resolve(root,p)));assert.ok(h.includes('href="'+p+'" download='));const body=read(p);assert.ok(body.length>500);assert.match(body,/PROGRAMMETRICS/);assert.match(body,/not (?:a formula-driven workbook|automated checking)/);}
 assert.equal([...h.matchAll(/\bdownload=/g)].length,5);
 assert.doesNotMatch(h.replace(accessScript,'').replace(languageScript,''),/<(?:form|input|script)\b/i);
 assert.match(h,/not formula-driven workbooks, automated analysis or compliance certification/);
});
test('no active checkout, uploads, or workbook links on storefront pages',()=>{
 for(const p of pages){const h=read(p);assert.doesNotMatch(h,/<input\b[^>]*type="file"/i);assert.doesNotMatch(h,/href="[^"]+\.xlsx(?:[?#][^"]*)?"/i);assert.doesNotMatch(h,/(?:src|href|action)="https?:\/\/(?:checkout\.stripe\.com|buy\.stripe\.com|js\.stripe\.com|paypal\.com)/i);}
});
test('template feedback route and required safety agreements retained',()=>{
 const g=read('templates-workflow-apps.html');assert.ok(g.includes('action="https://formspree.io/f/xlgqqdok" method="post"'));
 for(const field of ['templateUsed','experienceRating','starterFeedback','feedbackUseAgreement','templateSafetyAgreement'])assert.match(g,new RegExp('name="'+field+'"[^>]*\\brequired\\b'));
 assert.match(g,/Do not paste spreadsheet data/);assert.match(g,/does not provide a download, purchase, analysis, or customer account/);
});
test('free offline tool is available without exposing paid modes or network access',()=>{
 const h=read('reporting-quick-start.html'),tool=read('resources/quick-data-tools.html');
 assert.match(h,/href="resources\/quick-data-tools.html" download="quick-data-tools.html"/);
 assert.match(tool,/connect-src 'none'/);assert.match(tool,/form-action 'none'/);
 assert.deepEqual([...tool.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]),['csv','rate']);
 assert.doesNotMatch(tool,/const schemas=\{kpi|Revenue less costs|Grant outcome tracker|Project and deadline tracker/);
 assert.doesNotMatch(tool,/\b(?:fetch\(|XMLHttpRequest|localStorage|sessionStorage|sendBeacon)\b/);
 const scripts=[...tool.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 const engine=scripts[0][1].split('const el=id=>')[0];
 const {parseCSV,summarize}=new Function(engine+';return {parseCSV,summarize}')();
 assert.equal(parseCSV('a,b\n1,2\n1,2\n3').duplicateRows,1);
 const result=summarize('rate',[['A','18','20'],['B','0','0'],['C','5','3'],['D','','2']]);
 assert.equal(result.invalid,2);assert.equal(result.details[0][3],'90%');assert.equal(result.details[1][3],'Not available');
});

test('storefront uses the classic shared site header, footer and brand stylesheet',()=>{
 for(const p of pages){const h=read(p);assert.match(h,/href="styles-20260610\.css\?v=20260804-visible-content"/);assert.match(h,/<header class="site-header">/);assert.ok(h.includes(brandLink) && h.includes(brandHead),p);assert.match(h,/<nav class="footer-legal"/);assert.match(h,/storefront\.css\?v=20261230-mobile/);}
 const css=read('storefront.css');assert.match(css,/linear-gradient\(135deg,var\(--navy\),var\(--navy-2\)\)/);
 assert.match(css,/\.sf-hero h1 em\{color:#5eead4\}/);
});

test('catalog grouping and classic-themed bundle emphasis preserve all seven planned products',()=>{
 const h=read('templates-workflow-apps.html');for(const anchor of ['free-resources','offline-catalog','catalog']){assert.ok(h.includes('href="#'+anchor+'"'));assert.ok(h.includes('id="'+anchor+'"'))}
 const section=h.slice(h.indexOf('id="offline-catalog"'),h.indexOf('id="catalog"'));
 assert.equal([...section.matchAll(/Planned offline download/g)].length,7);
 assert.match(section,/not available for purchase yet/);
 const css=read('storefront.css');assert.match(css,/#offline-catalog \.sf-card:last-child\{grid-column:1\/-1/);
});
test('compact navigation keeps every public destination and no-script controls',()=>{
 const paths=["index.html","templates-workflow-apps.html","reporting-quick-start.html","beta-testers.html","checkout.html","contact.html","monthly-reporting-automation-template.html","one-time-analytics.html","pricing.html","privacy-policy.html","program-evaluation-dashboard-template.html","program-evaluation-demo.html","referral-service-tracker-template.html","refund-liability-policy.html","security-data-use.html","studio-subscriptions.html","studio.html","survey-reporting-template.html","terms-of-service.html"];
 for(const p of paths){const h=read(p);assert.match(h,/<details class="pm-mobile-menu">/);assert.match(h,/<summary><span>Menu<\/span>/);assert.match(h,/site-navigation\.css\?v=20261231-pm/);assert.match(h,/<nav class="pm-desktop-nav" aria-label="Primary navigation">/);for(const href of ['index.html#top','templates-workflow-apps.html','reporting-quick-start.html','pricing.html','one-time-analytics.html','studio-subscriptions.html','security-data-use.html','contact.html'])assert.ok(h.includes('href="'+href+'"'),p+' '+href);}
 assert.match(read('index.html'),/href="templates-workflow-apps.html#offline-catalog">Templates/);
});

test('all seven offline catalog cards link to safe, distinctive sample previews',()=>{
 const h=read('templates-workflow-apps.html');
 const ids=['kpi','monthly','survey','business','grant','project','complete-toolkit'];
 const cards=[...h.matchAll(/class="sf-card sf-product-link" href="preview-([^"]+)\.html"/g)].map(m=>m[1]);
 assert.deepEqual(cards,ids);
 for(const id of ids){const p=read('preview-'+id+'.html');assert.match(p,/Preview · fictional data/);assert.match(p,/Sample results/);assert.match(p,/not available for purchase yet/i);assert.match(p,/templates-workflow-apps\.html#offline-catalog/);assert.match(p,/#5eead4/);assert.doesNotMatch(p.replace(accessScript,'').replace(languageScript,'').replace('<script src="return.js?v=1" defer></script>',''),/<(?:script|form|input|button)\b|function summarize|\bdownload=/i);}
 assert.match(read('preview-business.html'),/8,800/);
 assert.match(read('preview-business.html'),/3,400/);
});

test('every free HTML download uses the classic brand with white print output',()=>{
 const page=read('reporting-quick-start.html');
 for(const stem of ['monthly-report-planner','data-quality-checklist','quick-data-tools']){
   const file='resources/'+stem+'.html',h=read(file);assert.match(h,/--navy:#071827/);assert.match(h,/--turquoise:#5eead4/);assert.match(h,/@media print/);assert.match(h,/body\{background:#fff!important/);assert.match(h,/default-src 'none'/);assert.ok(page.includes('href="'+file+'" download='));
   if(stem!=='quick-data-tools'){assert.doesNotMatch(h,/<form\b|<script[^>]+src=|\b(?:sendBeacon|XMLHttpRequest|localStorage|sessionStorage|indexedDB|fetch\()|\beval\(/i);
     assert.match(h,/connect-src 'none'/);assert.match(h,/form-action 'none'/);
     const scripts=[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)];
     assert.equal(scripts.length,1);
     assert.ok(h.includes("script-src 'sha256-"+createHash('sha256').update(scripts[0][1]).digest('base64')+"'"));
     assert.equal([...h.matchAll(/<input type="checkbox"/g)].length,stem==='monthly-report-planner'?8:19);
     assert.equal([...h.matchAll(/<textarea /g)].length,stem==='monthly-report-planner'?18:6);
     assert.ok(h.includes('data-print')&&h.includes('data-save'));
     for(const line of read('resources/'+stem+'.txt').split(/\r?\n/).filter(x=>x.startsWith('[ ] ')))assert.ok(h.includes(line.slice(4)),line);}
 }
});

test('both workbook galleries lead to four read-only, fictional samples',()=>{
 const names=['program-evaluation-dashboard','monthly-reporting-automation','referral-service-tracker','survey-reporting'];
 for(const name of names){
   const path=name+'-template.html', detail=read(path);
   const target=name+'-sample.html',sample=read(target);
   assert.ok(read('templates-workflow-apps.html').includes('<a class="sf-card sf-workbook" href="'+target+'?v=3">'));
   assert.ok(read('index.html').includes('<a class="example" href="'+target+'">'));
   assert.match(sample,/href="index.html\?topic=(?:business|programs|surveys)#examples">Back to examples/);
   assert.ok(detail.includes('href="'+target+'?v=3">Open interactive dashboard'));
   assert.doesNotMatch(detail,/href="#sample"/);
   assert.ok(sample.includes('href="'+path+'?v=3"'));
   assert.match(sample,/Sample dashboard · Fictional data/);
   assert.equal((sample.match(/type="radio"/g)||[]).length,3);
   assert.doesNotMatch(sample.replace(sampleScript,'').replace(sampleLanguageScript,''),/<(?:script|form|iframe)\b|\.xlsx|\bdownload\s*=/i);
   assert.match(detail,/fictional/i);
   assert.match(detail,/Email-verified downloads are not available yet/);
   assert.doesNotMatch(detail.replace(accessScript,'').replace(languageScript,''),/<(?:form|input|button|script)\b|\.xlsx|\bdownload\s*=/i);
 }
});

test('the arrow, wordmark and motto follow visitors across the site and offline',()=>{
  for(const asset of ['brand.css','images/pm-icon.svg','images/pm-arrow.svg','images/programmetrics.webp']){
    assert.ok(existsSync(resolve(root,asset)),asset);
  }
  assert.ok(brandLink.includes('href="index.html#top"') && brandLink.includes('alt="ProgramMetrics.io"') && brandLink.includes('Measure what matters'));
  for(const file of readdirSync(root).filter(f=>f.endsWith('.html'))){
    const html=read(file).replaceAll('\r','');
    if(html.includes('http-equiv="refresh"'))continue;
    assert.ok(html.includes(brandHead) && html.includes(brandLink),file);
    if(html.includes('<header class="site-header">'))assert.ok(html.includes('class="pm-home" href="index.html#top"'),file);
  }
  for(const name of ['monthly-report-planner','data-quality-checklist','quick-data-tools']){
    const html=read('resources/'+name+'.html').replaceAll('\r','');
    assert.ok(html.includes(offlineHeader(name==='quick-data-tools'?'Free offline edition':'Free resource')),name);
    assert.doesNotMatch(html,/<img\b|<link\b/i);
  }
});

test('approved homepage gallery contains every public example and distinct topic filters',()=>{
 const h=read('index.html');
 assert.doesNotMatch(h,/noindex|reporting tools for nonprofits/i);
 for(const topic of ['business','projects','surveys','programs']){
   assert.ok(h.includes('data-topic="'+topic+'"'));
   assert.ok(h.includes('id="set-'+topic+'"'));
 }
 for(const file of readdirSync(root).filter(f=>/^preview-.*\.html$|.*-sample\.html$/.test(f))){
   assert.ok(h.includes('href="'+file+'"'),file);
   assert.doesNotMatch(read(file),/noindex/i,file);
 }
 assert.ok(h.includes('id="why"'));
 assert.ok(h.includes('id="ask-summary"'));
 assert.match(h,/id="metric-3"[^>]*checked/);
 assert.match(read('paths.js'),/history.replaceState/);
 assert.match(read('return.js'),/index.html\?topic=/);
});
