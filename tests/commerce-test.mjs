import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const products=[['kpi','gvhjlb',15],['monthly','waczcb',29],['survey','srdhon',29],['business','uxtsgr',29],['grant','umjzdn',39],['project','wneth',15],['complete-toolkit','cmrkkn',79]];
const catalog=read('templates-workflow-apps.html');
const translations=read('pm-language.js');
const home=read('index.html');
test('the homepage and pricing page expose the seven-product catalog',()=>{
 for(const html of [home,read('pricing.html')])assert.match(html,/href="templates-workflow-apps.html#offline-catalog">Shop reporting tools/);
});
for(const [id,slug,amount] of products){
 test('English path: catalog -> '+id+' preview -> verified Gumroad listing',()=>{
  const card=catalog.match(new RegExp('href="preview-'+id+'\\.html"[\\s\\S]*?<\\/a>'))?.[0];
  assert.ok(card);
  assert.ok(card.includes('$'+amount+' USD'));
  assert.match(card,/Preview &amp; buy/);
  const preview=read('preview-'+id+'.html');
  assert.ok(preview.includes('href="https://programmetrics.gumroad.com/l/'+slug+'"'));
  assert.ok(preview.includes('$'+amount+' USD'));
  assert.match(preview,/Buy on Gumroad/);
  assert.match(preview,/English-language tool and instructions/);
  assert.doesNotMatch(preview,/<form\b|<input\b|\bdownload=/i);
 });
 test('Spanish path: '+id+' has localized purchase controls and the same destination',()=>{
  const preview=read('preview-'+id+'.html');
  assert.match(preview,/pm-language\.js\?v=2/);
  assert.match(catalog,/pm-language\.js\?v=2/);
  assert.match(translations,/Preview & buy →\|Ver y comprar →/);
  assert.match(translations,/Buy on Gumroad\|Comprar en Gumroad/);
  assert.match(translations,/one-time purchase\|· pago único/);
  assert.match(translations,/Herramienta e instrucciones en inglés/);
  assert.ok(preview.includes('https://programmetrics.gumroad.com/l/'+slug));
  assert.ok(preview.includes('$'+amount+' USD'));
 });
}
test('only the seven reviewed Gumroad links occur and no hosted payment controls are introduced',()=>{
 const root=new URL('../',import.meta.url);
 const links=readdirSync(root).filter(f=>f.endsWith('.html')).flatMap(f=>[...read(f).matchAll(/href="(https:\/\/programmetrics\.gumroad\.com\/l\/[^"]+)"/g)].map(x=>x[1]));
 assert.deepEqual(links.sort(),products.map(p=>'https://programmetrics.gumroad.com/l/'+p[1]).sort());
 assert.match(read('index.html'),/connect-src 'none'; form-action 'none'/);
 assert.match(read('checkout.html'),/Essential Insights and Studio public payment controls remain disabled/);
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
 assert.match(home,/id="kpi-challenge"[\s\S]*href="preview-kpi\.html"/);
 assert.match(translations,/Tres metas\. ¿Cuál alcanzamos\?/);
 assert.match(read('robots.txt'),/Sitemap: https:\/\/programmetrics.io\/sitemap.xml/);
 assert.doesNotMatch(read('sitemap.xml'),/checkout|private|\.zip|beta-testers/);
});
