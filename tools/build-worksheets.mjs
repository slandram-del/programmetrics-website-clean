import { offlineHeader, offlineStyle } from './brand.mjs';
// Build two self-contained worksheets from the plain-text alternatives.
// Nothing on the page submits, uploads or automatically stores an answer.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root = fileURLToPath(new URL('../resources/',import.meta.url));
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

function enhance(){
  const doc = document;
  const all = (selector,scope=doc) => [...scope.querySelectorAll(selector)];
  const clearStatus = () => all('.save-status').forEach(el=>el.textContent='');
  const add = doc.getElementById('add');
  const group = doc.getElementById('measures');
  const count = doc.getElementById('count');

  function mirror(field){
    // Print the full value as real text so long notes can flow across pages.
    const out = field.parentNode.querySelector('.value');
    out.textContent = field.value;
    field.parentNode.classList.toggle('long',field.value.length>260 || field.value.split('\n').length>5);
    if(!CSS.supports('field-sizing','content')){
      field.style.height='auto';
      field.style.height=(field.scrollHeight+3)+'px';
    }
  }
  function sync(){
    all('textarea').forEach(mirror);
    const boxes=all('input[type=checkbox]');
    count.textContent=boxes.filter(box=>box.checked).length+' of '+boxes.length+' checked';
  }
  function renumber(){
    all('.measure').forEach((el,i)=>{
      el.querySelector('h3').textContent='Measure '+(i+1);
      const btn=el.querySelector('.remove');
      btn.hidden=i===0;
      btn.setAttribute('aria-label','Remove measure '+(i+1));
    });
  }
  if(add){
    add.addEventListener('click',()=>{
      const block=group.querySelector('.measure').cloneNode(true);
      all('textarea',block).forEach(field=>{field.defaultValue='';field.value='';});
      group.append(block);
      renumber();sync();
      block.querySelector('textarea').focus({preventScroll:true});
      block.scrollIntoView({block:'start'});
    });
    group.addEventListener('click',e=>{
      const button=e.target.closest('.remove');
      if(!button)return;
      const row=button.closest('.measure');
      if(all('textarea',row).some(t=>t.value) && !confirm('Remove this measure and its answers?'))return;
      row.remove();renumber();add.focus();
    });
    renumber();
  }
  doc.addEventListener('input',event=>{
    clearStatus();
    if(event.target.matches('textarea'))mirror(event.target);
    if(event.target.matches('input'))sync();
  });
  addEventListener('resize',sync);addEventListener('pageshow',sync);
  addEventListener('beforeprint',sync);
  all('[data-print]').forEach(btn=>btn.addEventListener('click',()=>{sync();window.print()}));
  all('[data-save]').forEach(btn=>btn.addEventListener('click',()=>{
    sync();
    // Serialize only escaped text and checkbox state. Never interpolate user HTML.
    const copy=doc.documentElement.cloneNode(true);
    const fields=all('textarea');
    all('textarea',copy).forEach((el,i)=>{
      el.removeAttribute('style');
      const value=fields[i].value;
      el.textContent=(value.startsWith('\n')?'\n':'')+value;
    });
    const boxes=all('input');
    all('input',copy).forEach((box,i)=>box.toggleAttribute('checked',boxes[i].checked));
    copy.classList.remove('ready');
    all('.save-status',copy).forEach(el=>el.textContent='');
    const url=URL.createObjectURL(new Blob(['<!doctype html>\n',copy.outerHTML],{type:'text/html;charset=utf-8'}));
    const link=doc.createElement('a');
    link.href=url;link.download=doc.body.dataset.filename+'-filled.html';
    doc.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    clearStatus();
    const status=btn.closest('.actionbar').nextElementSibling;
    status.textContent='Check Downloads for the editable copy. Keep it private. If the download is blocked, use Print / PDF.';
    status.scrollIntoView({block:'nearest'});
  }));
  doc.documentElement.classList.add('ready');sync();
}

const css=`
:root{--navy:#071827;--turquoise:#5eead4;--muted:#c7d8e7;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(ellipse at 93% 4%,#0a4a4f,transparent 580px),linear-gradient(130deg,#071827,#0d2942) fixed;color:white;font:16px/1.52 system-ui,sans-serif}
.wrap{width:min(100% - 32px,890px);margin:auto}
header{background:var(--navy);border-bottom:1px solid #31536b;padding:15px 0;font-weight:800;letter-spacing:-.3px}
header span{color:var(--turquoise)}
main{padding:28px 0 36px}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(1.85rem,5vw,3.15rem);line-height:1.09;letter-spacing:-.036em}
.lead{font-weight:700;color:var(--turquoise);margin:10px 0 5px}
.note,small,.save-status{font-size:.89rem;color:var(--muted)}
.card{background:#11283c;border:1px solid #34536c;border-radius:14px;padding:clamp(14px,3vw,26px);margin:17px 0}
h2{font-size:1.24rem;line-height:1.3;color:var(--turquoise);margin-bottom:16px}
h3{font-size:1.05rem}
.card,.measure,textarea{scroll-margin-top:16px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px}
.field{display:flex;flex-direction:column;gap:6px;font-size:.94rem;font-weight:620;min-width:0}
.full,.long{grid-column:1/-1}
textarea{background:#081b2c;color:white;line-height:1.45;padding:10px 12px;width:100%;font-family:inherit;font-size:16px;min-height:46px;resize:vertical;border:1px solid #64809a;border-radius:7px;field-sizing:content}
textarea[rows="2"]{min-height:78px}
textarea::placeholder{color:#99b1c7;opacity:1}
:focus-visible{outline:3px solid var(--turquoise);outline-offset:3px}
.actionbar,.row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.actionbar{margin:16px 0 8px}
.row{justify-content:space-between;margin-bottom:12px}
button{background:#162f46;color:#fff;border:1px solid #81a5bf;border-radius:8px;min-height:46px;padding:9px 16px;font:700 .93rem/1.3 system-ui,sans-serif;cursor:pointer}
.primary{background:var(--turquoise);border-color:transparent;color:#06221e}
button:hover{border-color:white}
.measure+.measure{border-top:1px solid #42617a;padding-top:18px;margin-top:18px}
.remove{font-size:.85rem;padding:6px 12px}
#add{width:100%;margin-top:18px;color:var(--turquoise);border-color:#39b7ab}
.tick{cursor:pointer;display:flex;align-items:flex-start;gap:12px;padding:12px 0;min-height:46px;border-bottom:1px solid #34536c}
.tick:last-child{border-bottom:0}
.tick input{flex:none;margin:1px 0 0;width:22px;height:22px;accent-color:var(--turquoise)}
.tick:has(:checked){color:#a8f5e6}
.value,.ink,html:not(.ready) .js{display:none}
#count{margin-left:auto;color:var(--turquoise);font-size:.875rem;font-weight:700}
footer{padding-top:12px}
@media(max-width:590px){.grid{grid-template-columns:1fr}.actionbar button{flex:1;padding:9px 6px}.actionbar{gap:8px}#count{margin-left:0;width:100%}.card{padding:15px}.tick{font-size:.95rem}}
@page{size:auto;margin:14mm}
@media print{
  :root{color-scheme:light}
  body{background:#fff!important;color:#111827!important;font:10pt/1.3 Arial,sans-serif}
  .wrap{width:100%;max-width:none}main{padding:0}
  .actionbar,button,.lead,.note,.save-status,small,noscript,footer{display:none!important}
  header{padding:0 0 6pt;border-bottom:1pt solid #0f766e;background:white;font-size:10pt}
  header span,h2,h3,.tick:has(:checked){color:#111827}
  h1{font-size:19pt;margin:10pt 0}h2{font-size:13pt;margin-bottom:6pt}
  h3{font-size:10.5pt}.row{margin-bottom:4pt}
  h1,h2,h3,.row{break-after:avoid}
  .card,.measure+.measure{background:white;border:0;border-top:1px solid #a0adb6;border-radius:0;padding:7pt 0 0;margin:9pt 0 0}
  .grid{display:block}.field{display:block;font-size:9pt;margin:4pt 0 0;break-inside:avoid}
  .field.long{break-inside:auto}
  .ready textarea{display:none!important}
  .ready .value{display:block;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.32;font-weight:400;font-size:10pt;min-height:15pt;border-bottom:1px solid #abb7c3;padding:2pt 0}
  .ready .full .value:empty{min-height:27pt}
  textarea{color:#111;background:#fff;border:1px solid #aab6c0}
  .tick{gap:7pt;min-height:0;padding:4pt 0;border:0;break-inside:avoid}
  .tick input{display:none}.ink{display:inline-block;flex:none;text-align:center;border:1pt solid black;width:10pt;height:10pt;font:bold 9pt/9pt Arial;color:#000}
  .tick input:checked+.ink::before{content:"X"}
}
`;
const script='('+enhance.toString()+')();';
const hash=createHash('sha256').update(script).digest('base64');
const actions=`<div class="actionbar js"><button class="primary" type="button" data-print>Print / PDF</button><button type="button" data-save>Save editable copy</button></div><p class="save-status" role="status"></p>`;
const field=(text,full=false,hint='')=>`<label class="field${full?' full':''}"><span>${escape(text)}</span><textarea rows="${full?2:1}" autocomplete="off" spellcheck="false"${hint?' placeholder="'+escape(hint)+'"':''}></textarea><span class="value" aria-hidden="true"></span></label>`;
const checks=lines=>lines.map(text=>`<label class="tick"><input type="checkbox" autocomplete="off"><i class="ink" aria-hidden="true"></i><span>${escape(text.slice(4))}</span></label>`).join('\n');
const section=(title,inner)=>`<section class="card"><h2>${title}</h2>${inner}</section>`;
const grid=inner=>`<div class="grid">${inner}</div>`;

for (const [slug,title,planner] of [['monthly-report-planner','Monthly report planner',true],['data-quality-checklist','Data quality checklist',false]]){
  const blocks=readFileSync(resolve(root,slug+'.txt'),'utf8').trim().split(/\r?\n\r?\n/).map(block=>block.split(/\r?\n/));
  const content=[];
  if(planner){
    const setup=blocks[1].slice(1).map((text,i)=>field(text,i===4,['e.g. Monthly outcomes','e.g. January 1–31, 2027','e.g. Leadership team','e.g. February 5, 2027'][i])).join('\n');
    content.push(section('Report setup',grid(setup)));
    const inputs=blocks[2].slice(1).map((text,i)=>field(text,i>=8)).join('\n');
    content.push(section('Measure register',`<div id="measures"><div class="measure"><div class="row"><h3>Measure 1</h3><button type="button" class="remove js" hidden>Remove</button></div>${grid(inputs)}</div></div><button type="button" id="add" class="js">+ Add measure</button>`));
    content.push(section('Before sharing',checks(blocks[3].slice(1))));
    content.push(section('Final summary',grid(blocks[4].slice(1).map(text=>field(text,true)).join('\n'))));
  }else{
    content.push(section('Review details',grid(field('Report or source label')+field('Reporting period')+field('Review date')+field('Review status'))));
    for(const [heading,...lines] of blocks.slice(1,-1))content.push(section(heading.slice(0,4)+heading.slice(4).toLowerCase(),checks(lines)));
    content.push(section('Review notes',grid(field('Changes and limitations',true)+field('Items to follow up',true))));
  }
  const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'">
<title>${title} | ProgramMetrics.io</title><style>${css}${offlineStyle}</style></head>
<body data-filename="${slug}">${offlineHeader('Free resource')}
<main class="wrap"><h1>${title}</h1>
<p class="lead">${planner?'Fill in your report and add a block for each measure.':'Check off each step and note what needs attention.'}</p>
<p class="note">Use only non-identifying information. Nothing saves automatically. Save a private copy to edit later or print your answers on white paper.</p>
${actions.replace('</div>','<span id="count" role="status"></span></div>')}
<noscript>Open in a browser with JavaScript enabled to save your answers and print them in full.</noscript>
${content.join('\n')}
${actions}
<footer class="note">The saved HTML file includes your answers in plain text. Keep it in a private location. ${planner?'Check your figures before sharing a report.':'This checklist does not check files automatically.'}</footer></main>
<script>${script}</script></body></html>\n`;
  if(process.argv.includes('--check')){
    if(html!==readFileSync(resolve(root,slug+'.html'),'utf8'))throw new Error('Rebuild '+slug);
  }else writeFileSync(resolve(root,slug+'.html'),html);
}
