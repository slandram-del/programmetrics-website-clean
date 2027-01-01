import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const products=[['kpi','gvhjlb',15],['monthly','waczcb',19],['survey','srdhon',19],['business','uxtsgr',19],['grant','umjzdn',29],['project','wneth',12],['complete-toolkit','cmrkkn',59]];
const catalog=read('templates-workflow-apps.html');
const translations=read('pm-language.js');
const home=read('index.html');
const reporting=read('reporting.html');
test('home leads to reporting, and reporting and pricing expose the seven-product catalog',()=>{
 assert.match(home,/class="secondary" href="reporting\.html"/);
 for(const html of [reporting,read('pricing.html')])assert.match(html,/href="templates-workflow-apps.html#offline-catalog">Shop reporting tools/);
});
for(const [id,slug,amount] of products){
 const card=catalog.match(new RegExp('href="preview-'+id+'\\.html"[\\s\\S]*?<\\/a>'))?.[0];
 test('English path: catalog -> '+id+' preview -> verified Gumroad listing',()=>{
  assert.ok(card);
  assert.ok(card.includes('$'+amount+' USD'));
  assert.match(card,/<span class="txt-en">Try demo →<\/span>/);
  const preview=read('preview-'+id+'.html');
  assert.ok(preview.includes('href="https://programmetrics.gumroad.com/l/'+slug+'"'));
  assert.ok(preview.includes('$'+amount+' USD'));
  assert.match(preview,/Buy on Gumroad/);
  assert.match(preview,/ZIP download · English and Spanish · No subscription/);
  assert.match(preview,/quick guide in English and Spanish/);
  assert.match(preview,/Choose a language at the top before printing or downloading a text summary/);
  assert.doesNotMatch(preview,/<form\b|<input\b|\bdownload=/i);
 });
 test('Spanish path: '+id+' has localized purchase controls and the same destination',()=>{
  const preview=read('preview-'+id+'.html');
  assert.match(preview,/pm-language\.js\?v=3/);
  assert.match(catalog,/pm-language\.js\?v=3/);
  assert.match(card,/<span class="txt-es" lang="es">Probar demo →<\/span>/);
  assert.match(translations,/Buy on Gumroad\|Comprar en Gumroad/);
  assert.match(translations,/one-time purchase\|· pago único/);
  assert.match(translations,/Descarga ZIP · Español e inglés · Sin suscripción/);
  assert.match(preview,/guía rápida en español e inglés/);
  assert.match(preview,/Elige el idioma en la parte superior antes de imprimir o descargar un resumen de texto/);
  assert.ok(preview.includes('https://programmetrics.gumroad.com/l/'+slug));
  assert.ok(preview.includes('$'+amount+' USD'));
 });
}
test('paid downloads and reports are bilingual from the catalog through the purchase guide',()=>{
 for(const path of ['templates-workflow-apps.html','reporting.html','terms-of-service.html','pricing.html','checkout.html','pm-language.js','template-print.js']){
  const page=read(path);
  assert.match(page,/English (?:or|and) Spanish/i,path);
  if(path!=='checkout.html')assert.match(page,/español (?:o|e) inglés/i,path);
  assert.doesNotMatch(page,/in English\.|English-language tool|English HTML tool|The English download|English tool and instructions|(?:instrucciones|informes|descargas) (?:están )?en inglés\./i,path);
 }
 assert.ok(translations.includes(read('checkout.html').match(/<p class="hero-subtitle">([^<]+)<\/p>/)[1]+'|'));
});
const crewPages=['index','construction','hospital','schools','hotels','fleet','events'].map(name=>'crew-gear/'+name+'.html');
const listing='https://programmetrics.gumroad.com/l/';
const crewURL=listing+'jzeynt', templatesURL=listing+'uxpkvn';
test('only the approved Gumroad listings and published policy links are exposed',()=>{
 const root=new URL('../',import.meta.url);
 const expected=new Map(products.map(([id,slug])=>['preview-'+id+'.html',[listing+slug]]));
 for(const page of crewPages)expected.set(page,[templatesURL,crewURL]);
 for(const page of ['pricing.html','templates-workflow-apps.html'])expected.set(page,[templatesURL,crewURL]);
 // Each language points to the provider's privacy notice, never a checkout.
 expected.set('refund-liability-policy.html',Array(2).fill('https://gumroad.com/help/article/190-how-do-i-get-a-refund'));
 expected.set('privacy-policy.html',['https://gumroad.com/privacy','https://gumroad.com/privacy']);
 const files=['','crew-gear/','resources/'].flatMap(dir=>readdirSync(new URL(dir,root)).filter(f=>f.endsWith('.html')).map(f=>dir+f));
 for(const page of files){
   const html=read(page);
   const destinations=[...html.matchAll(/\b(?:href|action|src)\s*=\s*["']([^"']*gumroad[^"']*)["']/gi)].map(m=>m[1]);
   assert.deepEqual(destinations,expected.get(page)||[],page);
   const links=[...html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']*gumroad[^"']*)["']/gi)].map(m=>m[1]);
   assert.deepEqual(links,destinations,page+' uses plain links only');
   assert.doesNotMatch(html,/<(?:iframe|form|script)\b[^>]*\bgumroad\b/i,page);
   assert.doesNotMatch(html,/(?:src|action|href)\s*=\s*["'](?:https?:)?\/\/(?:checkout\.stripe\.com|buy\.stripe\.com|js\.stripe\.com|(?:www\.)?paypal\.(?:me|com))\b/i,page);
 }
 for(const file of expected.keys())assert.ok(files.includes(file),file);
 assert.match(home,/connect-src 'none'; form-action 'none'/);
 assert.match(read('checkout.html'),/Essential Insights and Studio public payment controls remain disabled/);
});
test('Crew Gear has direct bilingual purchase actions and separate free inventory demos',()=>{
 for(const page of ['index.html',...crewPages,'pricing.html','templates-workflow-apps.html']){
   const html=read(page);
   const links=[...html.matchAll(/<a\b[^>]*href="https:\/\/programmetrics\.gumroad\.com\/l\/jzeynt"[^>]*>[\s\S]*?<\/a>/g)].map(m=>m[0]);
   const basic=[...html.matchAll(/<a\b[^>]*href="https:\/\/programmetrics\.gumroad\.com\/l\/uxpkvn"[^>]*>[\s\S]*?<\/a>/g)].map(m=>m[0]);
   assert.equal(links.length,page==='index.html'?0:1,page);
   assert.equal(basic.length,links.length);
   if(page!=='index.html')assert.ok(basic[0].includes('$19')&&basic[0].includes('19 USD')&&links[0].includes('$39')&&links[0].includes('39 USD'),page);
   if(crewPages.includes(page)||page==='index.html'){
     if(page==='index.html'){
       assert.doesNotMatch(html,/class="market-offer"/);
       assert.ok(html.includes('href="crew-gear/index.html#full"')&&html.includes('$19 or $39')&&html.includes('$19 o $39'));
       assert.match(html,/id="why"[\s\S]*Prices in USD[\s\S]*Precios en USD/);
       const start=Math.min(...products.map(([, ,price])=>price));
       const shop=html.match(/href="templates-workflow-apps\.html#offline-catalog">([\s\S]+?)<\/a>/)?.[1];
       assert.ok(shop?.includes('From $'+start+'</span>') && shop.includes('Desde $'+start+'</span>'));
     }else{
       assert.match(html,/class="buybox"><a class="action" href="https:\/\/programmetrics\.gumroad\.com\/l\/jzeynt"/);
       for(const link of links){
         assert.match(link,/Buy(?: Crew Gear)? · \$39 USD/,page);
         assert.match(link,/Comprar(?: Crew Gear)? · 39 USD/,page);
       }
     }
     assert.match(html,/connect-src 'none'/);
     assert.match(html,/form-action 'none'/);
     assert.doesNotMatch(html,/<input\b[^>]*type=["']file["']|<iframe\b/i);
   }else{
     assert.equal(links.length,1,page);
     assert.match(html,/\$39 USD one-time/);
     assert.match(links[0],/App [^<]*templates[\s\S]*Aplicación y plantillas/);
     assert.match(html,/href="crew-gear\/index.html"><span class="txt-en">Try free demos/);
   }
 }
 for(const page of crewPages.slice(1)){
   const slug=page.slice('crew-gear/'.length);
   assert.ok(read('crew-gear/index.html').includes('href="'+slug+'"'),slug);
   assert.ok(read('crew-gear/index.html').includes('href="'+slug+'?view=checkout"'),slug);
 }
 for(const script of ['language','demo','sectors']){
   assert.doesNotMatch(read('crew-gear/'+script+'.js'),/\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|gtag|dataLayer|fbq)\b|document\.cookie/);
 }
});
test('all campaign destinations stay public, bilingual and out of the payment flow',()=>{
 for(const [id] of products){
   const page='preview-'+id+'.html';
   const html=read(page);
   assert.ok(read('sitemap.xml').includes('<loc>https://programmetrics.io/'+page+'</loc>'));
   assert.match(html,/<details class="pm-cart-guide" lang="es">/);
   assert.match(html,/I want this![\s\S]*No Tip[\s\S]*Remove[\s\S]*Pay<\/strong>/);
   assert.match(html,/commerce\.css\?v=2/);
 }
 assert.ok(read('commerce.css').includes('html[lang="es"] .pm-cart-guide'));
 assert.match(reporting,/id="kpi-challenge"[\s\S]*href="preview-kpi\.html"/);
 assert.match(translations,/Tres metas\. ¿Cuál alcanzamos\?/);
 assert.match(read('robots.txt'),/Sitemap: https:\/\/programmetrics.io\/sitemap.xml/);
 assert.doesNotMatch(read('sitemap.xml'),/checkout|private|\.zip|beta-testers/);
});

test('every preview, sample card and comparison shows the current USD prices',()=>{
 const pricing=read('pricing.html');
 const items=products.slice(0,-1);
 const sum=items.reduce((a,x)=>a+x[2],0);
 const bundle=products.at(-1)[2];
 for(const [id,,price] of products){
   const page=read('preview-'+id+'.html');
   assert.ok(page.includes('itemprop="price" content="'+price+'"'),id);
   const checkLink=a=>a.includes('href="preview-'+id+'.html"')&&a.includes('$'+price+' USD');
   assert.ok(pricing.split('</a>').some(checkLink),id);
   if(id!=='complete-toolkit'){
     const examples=reporting.split('</a>').filter(checkLink);
     assert.ok(examples.length,id);
     for(const example of examples)assert.match(example,/Try demo →[\s\S]*Probar demo →/,id);
   }
 }
 assert.ok(pricing.includes('$'+sum+' individually'));
 assert.ok(pricing.includes('$'+sum+' por separado'));
 assert.ok(pricing.includes('saves $'+(sum-bundle)));
 assert.ok(pricing.includes('ahorras $'+(sum-bundle)));
});

test('custom inquiries carry only the chosen product and interface language',()=>{
 const routes=[
   ...products.map(([id])=>['preview-'+id+'.html',id]),
   ...crewPages.map(page=>[page,'crew-gear']),
   ...['index.html','pricing.html','reporting.html','templates-workflow-apps.html','contact.html'].map(page=>[page,null]),
 ];
 const origin='https://programmetrics.io/';
 for(const [page,tool] of routes){
   const html=read(page);
   const links=[...html.matchAll(/<a\b([^>]*\bhref="([^"]*custom\.html[^"]*)"[^>]*)>([\s\S]*?)<\/a>/g)];
   assert.equal(links.length,2,page);
   if(tool)assert.match(html,/href="(?:\.\.\/)?custom-link\.css\?v=1"/,page);
   for(const lang of ['en','es']){
     const localized=links.filter(([,attrs])=>attrs.includes('lang="'+lang+'"'));
     assert.equal(localized.length,1,page+' '+lang);
     const [,attrs,href,text]=localized[0];
     const dest=new URL(href.replaceAll('&amp;','&'),origin+page);
     assert.equal(dest.origin+dest.pathname,origin+'custom.html',page);
     assert.equal(dest.hash,'',page);
     assert.deepEqual([...dest.searchParams].sort(),tool?[['lang',lang],['tool',tool]]:[['lang',lang]],page);
     assert.doesNotMatch(attrs,/\bonclick=|\bdownload\b/i,page);
     assert.match(text,lang==='es'?/a la medida|personalizad/i:/custom/i,page);
   }
 }
});

test('every paid download discloses the refund exceptions in both languages',()=>{
 for(const page of [...products.map(([key])=>'preview-'+key+'.html'),...crewPages]){
  const s=read(page);
  assert.match(s,/class="sale-terms"[^>]*href="(?:\.\.\/)?refund-liability-policy\.html"/,page);
  assert.match(s,/Final sale · Refund exceptions/,page);
  assert.match(s,/Venta final · Excepciones de reembolso/,page);
 }
 const policy=read('refund-liability-policy.html');
 for(const text of ['changes of mind','cambio de opinión','duplicate charges','cobros duplicados','mandatory rights','derechos irrenunciables','Earlier purchases','compras anteriores'])assert.ok(policy.includes(text),text);
});

test('buyers see the actual files in both languages before checkout',()=>{
 for(const page of [...products.map(([id])=>'preview-'+id+'.html'),...crewPages]){
  const html=read(page);
  const files=html.match(/<ul class="pm-files">([\s\S]*?)<\/ul>/)?.[1];
  assert.ok(files,page);
  for(const term of ['Excel','Word','PDF','CSV'])assert.ok(files.split(term).length>=3,page+' '+term);
  for(const term of ['Save as PDF','Guardar como PDF','.xlsx','.csv','.docx','saved project','proyecto guardado','LibreOffice','Windows, Mac','Linux'])assert.ok(html.includes(term),page+' '+term);
  assert.doesNotMatch(html,/href="[^"]+\.(csv|xlsx|zip|pdf)"/i,page);
 }
 for(const page of ['pricing.html','templates-workflow-apps.html','reporting.html','checkout.html']){
  const html=read(page);
  for(const format of ['Excel','Word','PDF','CSV'])assert.ok(html.includes(format),page+' '+format);
 }
});

test('sample screens cannot deliver a printable order or a paid file',()=>{
 const scripts=['crew-gear/demo.js','template-demo.js','template-print.js'].map(read).join('\n');
 assert.doesNotMatch(scripts,/createObjectURL|new Blob\(|\bwindow\.print\s*\(|\.download\s*=|beforeprint/);
 assert.match(read('crew-gear/demo.js'),/Buy Crew Gear/);
 assert.match(read('crew-gear/demo.js'),/Comprar Crew Gear/);
 assert.match(read('template-demo.css'),/@media print\{#template-demo[^}]+display:none!important/);
 for (const page of [...crewPages,...products.map(([key])=>'preview-'+key+'.html'),'templates-workflow-apps.html']) {
  assert.doesNotMatch(read(page),/<(?:a|button)\b[^>]*\sdownload[ =>]|(?:href|src)="[^"]*\.(?:csv|xlsx|zip|docx|pdf)(?:[?#"][^"]*)?"|resources\/(?:shift-sheets|review-sheet)\.html|download(?:ing)? the sample order CSV/i,page);
 }
});

test('homepage sample values lead to previews or product comparisons before checkout',()=>{
 assert.equal((home.match(/class="pm-mini"/g)||[]).length,2);
 for(const text of ['In stock','En stock','After costs','Saldo','23 / 26','$3,400','crew-gear/index.html#full','templates-workflow-apps.html#offline-catalog'])assert.ok(home.includes(text));
 assert.doesNotMatch(home,/programmetrics\.gumroad\.com/);
});
