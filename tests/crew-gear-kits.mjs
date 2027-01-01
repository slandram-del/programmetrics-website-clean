// Run from the project root: node --test tests/crew-gear-kits.mjs
// Uses Playwright's Chromium unless PM_CHROMIUM points to a local executable.
import assert from 'node:assert/strict';
import {after,before,test} from 'node:test';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';

const root=resolve('.');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.woff':'font/woff','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};
const server=createServer(async(req,res)=>{
  try{
    const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!path.startsWith(root+sep)||!types[extname(path)])return res.writeHead(403).end();
    const bytes=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]}).end(bytes);
  }catch{res.writeHead(404).end()}
});
let browser,origin;
before(async()=>{
  browser=await chromium.launch({headless:true,executablePath:process.env.PM_CHROMIUM||undefined});
  await new Promise(ready=>server.listen(0,'127.0.0.1',ready));
  origin='http://127.0.0.1:'+server.address().port;
});
after(async()=>{await browser?.close();server.close()});

for(const sector of ['construction','hospital','schools','hotels','fleet','events']){
  for(const lang of ['en','es'])test(sector+' / '+lang+' · kit checkout and partial return',async t=>{
    const es=lang==='es',unexpected=[];
    const page=await browser.newPage({viewport:{width:es?320:1280,height:800},reducedMotion:'reduce'});
    t.after(()=>page.close());
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>unexpected.push(e.message));
    page.on('download',d=>unexpected.push(d.suggestedFilename()));
    await page.route(/^https?:/,route=>{
      const r=route.request();
      if(r.url().startsWith(origin+'/')&&r.method()==='GET'&&
        ['document','script','stylesheet','font','image'].includes(r.resourceType()))return route.continue();
      unexpected.push(r.url());return route.abort();
    });
    const $=s=>page.locator(s),action=name=>$('[data-action="'+name+'"]');
    const picker=$('#kitCode'),items=$('#kitItems input'),submit=$('#kitSubmit');
    const ids=()=>items.evaluateAll(list=>list.map(box=>box.value));
    await page.goto(origin+'/crew-gear/'+sector+'.html?view=checkout&lang='+lang);
    const initial=await $('#work').innerText();
    assert.equal(await action('kit').innerText(),es?'Prestar un conjunto':'Check out a kit');
    await action('kit').click();
    assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('#modal')]
      .every(e=>e.scrollWidth<=e.clientWidth+1)),'Checkout fits the viewport');
    const available=await ids();
    assert.ok(available.length>=3);
    const code=await picker.locator('option').last().getAttribute('value');
    await picker.selectOption(code);
    await items.nth(1).uncheck();
    await items.first().uncheck();
    assert.ok(await submit.isDisabled());
    await items.first().check();
    await items.last().check();
    await submit.click();
    const returned=available[0],out=available.at(-1);
    assert.match(await $('#panel h2').innerText(),/^4 /);
    assert.equal(await action('return-code').innerText(),es?'Devolver por código':'Return by code');
    await action('return-code').click();
    assert.equal(await picker.inputValue(),code);
    assert.deepEqual(await ids(),[returned,out]);
    await items.first().check();
    await picker.selectOption({index:0});
    assert.ok(await submit.isDisabled(),'Selections must not carry across team codes');
    assert.ok(!(await ids()).includes(out));
    await picker.selectOption(code);
    await items.first().check();
    await submit.click();
    assert.match(await $('#panel h2').innerText(),/^3 /);
    const notice=await $('#kitNotice').innerText();
    assert.ok(notice.includes(code)&&notice.includes(out)&&!notice.includes(returned));
    await $('#brief').click();
    const summary=await $('#inside').innerText();
    assert.ok(!summary.includes(returned)&&summary.split('\n').some(line=>line.includes(out)&&line.includes(code)));
    await action('close').click();
    await action('overdue').click();
    assert.ok((await $('#kitItems').innerText()).includes(es?'Con retraso':'Overdue'));
    await items.first().check();
    await submit.click();
    assert.equal(await action('overdue').count(),0);
    await $('#reset').click();
    await action('confirm').click();
    await $('#tabtools').click();
    assert.equal(await $('#work').innerText(),initial);
    assert.deepEqual(unexpected,[]);
  });
}
