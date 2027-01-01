'use strict';
const $=id=>document.getElementById(id);
let es=false, page='gear', gear, assets, training, view='';
const t=(en,mx)=>es?mx:en;
const fmt=n=>new Intl.NumberFormat(es?'es-MX':'en-US',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(n);
const date=n=>new Intl.DateTimeFormat(es?'es-MX':'en-US',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(2027,0,4+n)));
const keyName=document.body.dataset.sector;
const config=sectors[keyName];
const tuple=a=>a[es?1:0];
es=document.documentElement.lang.startsWith('es');
const paths={
 cart:'<path d="M2 3h3l3 13h11l3-9H6M9 12h11"/><circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/>',
 towel:'<rect x="3" y="5" width="18" height="7" rx="2"/><rect x="3" y="12" width="18" height="7" rx="2"/><path d="M8 5v7m8 0v7"/>',
 bottle:'<path d="M7 3h12v3h-6v3l3 4v8H6v-8l3-4V6H7zM15 6l2 3M6 15h10"/>',
 mop:'<path d="M15 2 12 14M7 13l10 2 2 6-16-3zM8 15l-2 3m6-2-1 3m4-2v3"/>',
 laptop:'<rect x="4" y="4" width="16" height="12" rx="1"/><path d="M4 16l-3 4h22l-3-4M10 18h4"/>',
 print:'<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM16 11h1"/>',
 cable:'<path d="M4 3v5m4-5v5m-6-1h8v4l-4 2-4-2zM6 13v3a5 5 0 0 0 10 0v-3M13 8h6v5h-6zM15 8V4h2v4"/>',
 plug:'<path d="M8 3v6m8-6v6M5 9h14v3a7 6 0 0 1-14 0zM12 18v4"/>',
 headphones:'<path d="M3 15v-4a9 9 0 0 1 18 0v4"/><rect x="3" y="11" width="5" height="9" rx="2"/><rect x="16" y="11" width="5" height="9" rx="2"/>',
 wheel:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><path d="M12 6v12M6 12h12"/>',
 filter:'<ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v14c0 4 14 4 14 0V5M9 11v7m6-7v7"/>',
 mic:'<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6"/>',
 speaker:'<rect x="5" y="2" width="14" height="20" rx="2"/><circle cx="12" cy="15" r="4"/><circle cx="12" cy="7" r="1.5"/>',
 reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
 file:'<rect x="4" y="4" width="16" height="18" rx="3"/><rect x="8" y="2" width="8" height="4" rx="1" fill="none"/><path d="M8 11h8M8 16h6"/>',
 hat:'<path d="M3 16v-2a9 9 0 0 1 6-8m6 0a9 9 0 0 1 6 8v2M9 13V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8M2 16h20v3H2z"/>',
 vest:'<path d="m9 3-4 1v4l-2 4v9h18v-9l-2-4V4l-4-1-3 7-3-7Zm3 7v11M3 14h18M3 17h18"/>',
 gloves:'<path d="M6 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v8l2-2c2-2 3 0 2 2l-5 6H8l-5-7q-1-3 1-3zM8 18h10"/>',
 eyes:'<path d="M2 10 4 6h16l2 4M2 10h20l-1 6q-.5 2-3 2h-2q-2 0-3-3l-1-1-1 1q-1 3-3 3H6q-2.5 0-3-2zM6 14l1-1m10 1 1-1"/>',
 tools:'<path d="M14 6a5 5 0 0 0-1 5L4 20a2 2 0 0 1-3-3l9-9a6 6 0 0 1 7-6l-3 4 3 3 4-3a6 6 0 0 1-7 7M5 17l.2.2"/>',
 cert:'<circle cx="12" cy="9" r="7"/><path d="m9 9 2 2 4-4M7 14l-1 8 6-3 6 3-1-8"/>',
 box:'<path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 4l9 5"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',check:'<path d="m4 12 5 5L20 6"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 shield:'<path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-5"/>',
 radio:'<rect x="5" y="6" width="14" height="16" rx="3"/><path d="M7 6V2M14 6V4h2v2M9 10h6v3H9zM9 17h2M14 17h1"/>',
 drill:'<path d="M3 5h10l4 2v4l-4 2h-2l-1 5h2v3H4v-3h1l1-5H3zM17 9h5M13 5v8M3 9h4"/>',
 truck:'<path d="M2 17V6h12v11h-4m4-8h4l4 5v3h-1M14 17h2m-14 0h2"/><circle cx="7" cy="17" r="2.5"/><circle cx="18.5" cy="17" r="2.5"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>'
};
const icon=(name,size=19)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
const items=config.items;
// Keep the kit demo on the same in-memory equipment list as individual loans.
const kitExtras={
 construction:[['tools','Drill bit set','Juego de brocas','BT-12'],['plug','Battery charger','Cargador de batería','BC-03']],
 hospital:[['mop','Mop handle','Mango de trapeador','MH-04'],['cart','Mop bucket','Cubeta con exprimidor','MB-07']],
 schools:[['plug','Laptop charger','Cargador de laptop','AC-21'],['headphones','USB headset','Audífonos USB','HS-11']],
 hotels:[['cart','Housekeeping cart','Carro de limpieza','HC-15'],['plug','Handheld vacuum','Aspiradora de mano','HV-18']],
 fleet:[['tools','Test lead set','Juego de puntas de prueba','TL-10'],['cable','Diagnostic cable','Cable de diagnóstico','DC-02']],
 events:[['mic','Vocal microphone','Micrófono para voz','VM-16'],['cable','Audio cable','Cable de audio','AC-09']]
};
const teamCodes=config.training.map(r=>r.id).sort();
let lastLoan=null;
function start(){
 gear=items.map(([art,en,mx,size,need,stock,unit,vendor])=>({art,en,mx,size,need,stock,unit,vendor}));
 assets=config.assets.map(row=>({...row,code:row.out?teamCodes[row.due<0?1:2]:null}));
 assets.push(...kitExtras[keyName].map(([art,en,mx,id])=>({art,en,mx,id,out:false,code:null})));
 lastLoan=null;
 training=config.training.map(row=>({...row}));
}
const nameOf=r=>t(r.en,r.mx);
const sizeOf=r=>r.size?t('Size ','Talla ')+r.size:(keyName==='construction'?t('One size','Talla única'):t('Unit','Unidad'));
const units=r=>r.art==='gloves'?t('pair','par'):t('each','c/u');
const full=r=>nameOf(r)+(r.size?' ('+r.size+')':'');
const missing=r=>Math.max(0,r.need-r.stock);
function totals(){
 let sum=fn=>gear.reduce((a,r)=>a+fn(r),0);
 let need=sum(r=>r.need),short=sum(missing),total=sum(r=>r.unit*missing(r));
 return {need,short,total,filled:need-short,lines:gear.filter(missing),pct:need?(short?Math.min(99,Math.round((need-short)*100/need)):100):0};
}
const dueTools=()=>assets.filter(r=>r.out&&r.due<0);
const expiring=()=>training.filter(r=>r.expires<=30);
const expired=()=>training.filter(r=>r.expires<0);
const split=(a,b)=>'<div class="split"><span>'+a+'</span><b>'+b+'</b></div>';
const pill=(msg,cls='')=>'<span class="pill '+cls+'">'+msg+'</span>';
const act=(action,caption,cls='',ic='',extra='')=>'<button class="'+cls+'" data-action="'+action+'" '+extra+'>'+(ic?icon(ic):'')+caption+'</button>';
const label=(r,sub)=>'<div class="label"><span class="tile '+r.art+'">'+icon(r.art,25)+'</span><div><b>'+nameOf(r)+'</b><span class="sub">'+sub+'</span></div></div>';
const hdr=(a,b)=>'<div class="head"><div><h2 id="sectionTitle">'+a+'</h2><p>'+b+'</p></div></div>';
const request=()=>t('Requested','Solicitud');
const shelf=()=>t('In stock','En stock');
const draftTitle=()=>t('Draft order','Borrador de pedido');
const briefTitle=()=>t('Shift summary','Resumen del turno');
const job=()=>tuple(config.job);
const noOrder=()=>t('No order needed','No hace falta pedir');
const gapText=n=>t(n+' short',(n===1?'Falta ':'Faltan ')+n);
function fields(i,k){
 const r=gear[i],caption=k==='need'?request():shelf(),inputId=k+i;
 const title=full(r)+', '+caption;
 return '<div><label class="mobilelabel" for="'+inputId+'">'+caption+'</label><div class="control">'+
 [-1,1].map(dir=>act('step', '', '',dir<0?'minus':'plus','id="'+inputId+(dir<0?'down':'up')+'" aria-label="'+(dir<0?t('Decrease ','Reducir '):t('Increase ','Aumentar '))+title+'" data-delta="'+dir+'" data-key="'+k+'" data-i="'+i+'"')).join(
 '<input id="'+inputId+'" type="number" min="0" max="99" step="1" inputmode="numeric" data-i="'+i+'" data-key="'+k+'" value="'+r[k]+'" aria-label="'+title+'">')+'</div></div>';
}
function gearScreen(){
 $('work').innerHTML=hdr(t('Supply check','Revisión de insumos'),tuple(config.pitch))+
 '<div class="grid hdr"><div>'+(keyName==='construction'?t('Item & size','Artículo y talla'):t('Item','Artículo'))+'</div><div>'+request()+'</div><div>'+shelf()+'</div><div>'+t('Status','Estado')+'</div></div>'+
 gear.map((r,i)=>'<div class="grid">'+label(r,(r.size?sizeOf(r)+' · ':'')+fmt(r.unit)+' / '+units(r))+fields(i,'need')+fields(i,'stock')+'<div id="status'+i+'" class="pill"></div></div>').join('');
 updateGear();
}
function updateGear(){
 gear.forEach((r,i)=>{
 const gap=missing(r),s=$('status'+i);
 s.className='pill'+(gap?' warn':!r.need?' neutral':'');
 s.innerHTML=gap?gapText(gap):r.need?icon('check',15)+t('In stock','En stock'):t('Unused','Sin pedido');
 for(const k of ['need','stock']){
 $(k+i+'down').disabled=r[k]===0;
 $(k+i+'up').disabled=r[k]===99;
 }});
 const {need,short,total,filled,lines,pct}=totals();
 const count=t(filled+' of '+need+' items',filled+' de '+need+' artículos');
 $('panel').innerHTML='<div class="dark order"><div class="summary"><div class="wheel" style="--frac:'+pct+'%"><b>'+(need?pct+'%':'∅')+'</b></div><div><span class="kicker">'+t('Stock coverage','Disponibilidad')+'</span><h2>'+count+'</h2><p>'+(short?t(short+(short===1?' item':' items')+' to order',short+(short===1?' artículo por pedir':' artículos por pedir')):need?t('All requested items in stock','Hay existencias suficientes'):t('No items requested','Sin solicitudes'))+'</p></div></div>'+
 (short?'<div class="lines"><h3>'+t('What to order','Qué pedir')+'</h3>'+lines.map(r=>split(missing(r)+' × '+full(r),fmt(missing(r)*r.unit))).join('')+'</div>':'')+
 '<div class="split total"><span>'+t('Order estimate','Costo estimado')+'</span><b>'+fmt(total)+'</b></div>'+
 (short?act('order',t('Review order','Ver pedido'),'primary block','file'):act('brief',briefTitle(),'primary block','file'))+'</div>'+
 '<div class="note"><h3>'+icon('info')+t('Try it','Haz la prueba')+'</h3><p>'+t('Change the first stock count from '+gear[0].stock+' to '+gear[0].need+'. Your draft drops by '+fmt(missing(gear[0])*gear[0].unit)+'.','Cambia la primera cantidad en stock de '+gear[0].stock+' a '+gear[0].need+'. El pedido baja '+fmt(missing(gear[0])*gear[0].unit)+' USD.')+'</p></div>';
 const changed=gear.some((r,i)=>r.need!==items[i][4]||r.stock!==items[i][5]);
 if(changed)$('panel').querySelector('.note').innerHTML='<h3>'+icon('info')+t('How this works','Cómo se calcula')+'</h3><p>'+t('Subtract what’s in stock from the quantity requested on each line. Only shortages go on the order.','Resta las existencias de la cantidad solicitada en cada renglón. Solo se pide lo que falta.')+'</p>';
 $('alert').textContent=count+'. '+t('Order estimate ','Costo estimado ')+fmt(total);
}
function overview(kicker,title,copy,stats,help){
 return '<div class="dark overview"><div class="kicker">'+kicker+'</div><h2>'+title+'</h2><p>'+copy+'</p><div class="row">'+stats+'</div>'+act('brief',briefTitle(),'primary block','file')+'</div><div class="note"><h3>'+icon('info')+t('How this works','Cómo funciona')+'</h3><p>'+help+'</p></div>';
}
const available=r=>!r.out&&!r.repair;
const heldBy=code=>assets.filter(r=>r.out&&r.code===code);
const kitTitle=returning=>returning?t('Return by code','Devolver por código'):t('Check out a kit','Prestar un conjunto');
const holder=code=>t('Team code ','Código de equipo ')+code;
function loanNotice(){
 if(!lastLoan)return '';
 const {code,returning,qty}=lastLoan;
 const who=holder(code),left=heldBy(code).map(r=>nameOf(r)+' ('+r.id+')').join(', ');
 const action=returning?t('Returned','Devueltos'):t('Checked out','Prestados');
 const status=left?t('Still out','Pendientes'):t('All returned','Todo devuelto');
 return '<b>'+who+' · '+action+' ('+qty+')</b> '+(returning?status+(left?' · ':''):t('On loan','En préstamo')+' · ')+left;
}
function setLoans(rows,returning,code){
 for(const r of rows){
  r.out=!returning;r.code=returning?null:code;r.due=returning?null:0;
 }
 lastLoan={code,returning,qty:rows.length};
 toolScreen();
 $('alert').textContent=$('kitNotice').textContent;
}
function kitOptions(returning,code){
 const rows=returning?heldBy(code):assets.filter(available);
 return rows.map((r,i)=>'<label class="kit-choice"><input type="checkbox" value="'+r.id+'"'+(!returning&&i<2?' checked':'')+'>'+
 '<span><b>'+nameOf(r)+'</b><small>'+r.id+(returning?' · '+(r.due<0?t('Overdue','Con retraso'):t('Due today','Para hoy'))+' · '+date(r.due):'')+'</small></span></label>').join('');
}
function updateKit(){
 const returned=view==='return-code',boxes=$('kitItems').querySelectorAll('input');
 const count=[...boxes].filter(box=>box.checked).length;
 $('kitSubmit').disabled=!count;
 $('kitCount').textContent=t('Selected','Selección')+' · '+count+(returned?'  /  '+t('Still out','Pendientes')+' · '+(boxes.length-count):'');
}
function applyKit(){
 const returning=view==='return-code',code=$('kitCode').value;
 if(!teamCodes.includes(code))return;
 const ids=[...$('kitItems').querySelectorAll('input:checked')].map(box=>box.value);
 const rows=(returning?heldBy(code):assets.filter(available)).filter(r=>ids.includes(r.id));
 if(!rows.length)return;
 $('modal').close();
 setLoans(rows,returning,code);
 const next=heldBy(code).length?'return-code':'kit';
 $('work').querySelector('[data-action="'+next+'"]').focus({preventScroll:true});
}
function toolScreen(){
 const loaned=assets.filter(r=>r.out).length,repair=assets.filter(r=>r.repair).length,late=dueTools();
 const overdue=t('Overdue','Con retraso');
 const overdueLine=late.length?act('overdue','<span>'+overdue+' ('+late.length+')</span> '+t('Review','Revisar'),'kit-late','','aria-label="'+t('Review overdue loans','Revisar préstamos con retraso')+'"'):split(overdue,0);
 $('work').innerHTML=hdr(t('Tools & equipment','Herramientas y maquinaria'),t('Lend several items together. Return just the ones that came back.','Presta varios artículos a la vez. Registra solo los que se devolvieron.'))+
 '<div class="kit-actions">'+act('kit',kitTitle(false),'primary','box',assets.some(available)?'':'disabled')+
 act('return-code',kitTitle(true),'secondary','reset',loaned?'':'disabled')+'</div>'+
 (lastLoan?'<p id="kitNotice">'+loanNotice()+'</p>':'')+
 '<div class="items">'+assets.map((r,i)=>'<div class="line">'+label(r,r.id+' · '+(r.repair?t('Service','Servicio'):r.out?holder(r.code)+' · '+t('Due ','Devolver el ')+date(r.due):t('In storage','En almacén')))+
 (r.repair?pill(t('In repair','En reparación'),'neutral'):r.out?(r.due<0?pill(t('Overdue','Con retraso'),'late'):pill(t('Due today','Para hoy'),'warn')):pill(t('Available','Disponible')))+
 (r.repair?'':act('loan',r.out?t('Return','Devolver'):t('Check out','Asignar'),'secondary','','data-i="'+i+'" aria-label="'+(r.out?t('Return ','Devolver '):t('Check out ','Asignar '))+nameOf(r)+'"'))+'</div>').join('')+'</div>';
 $('panel').innerHTML=overview(t('Equipment log','Registro de equipo'),t(loaned+' of '+assets.length+' checked out',loaned+' de '+assets.length+' en uso'),late.length?nameOf(late[0])+' · '+holder(late[0].code)+' · '+t('Due yesterday','Se debía devolver ayer'):t('No overdue returns.','No hay devoluciones atrasadas.'),
 split(t('Available','Disponible'),assets.length-loaned-repair)+overdueLine+split(t('In repair','En reparación'),repair),
 t('New checkouts are due at the end of the sample shift. Items in repair stay unavailable.','Los nuevos préstamos vencen al terminar el turno de ejemplo. El equipo en reparación queda fuera de servicio.'));
}
const worker=r=>t('Team code ','Código ')+r.id;
function trainingScreen(){
 const flagged=training.filter(r=>r.flag);
 $('work').innerHTML=hdr(t('Training records','Registros de capacitación'),t('Review example dates and flag records for follow-up.','Revisa las fechas de ejemplo y marca los registros que requieren seguimiento.'))+
 '<div class="items">'+training.map((r,i)=>'<div class="line">'+label({...r,art:'cert'},worker(r)+' · '+date(r.expires))+
 (r.expires<0?pill(t('Expired','Vencido'),'late'):r.expires<=30?pill(t('In '+r.expires+' days','En '+r.expires+' días'),'warn'):pill(t('Current','Vigente')))+
 act('flag',r.flag?t('Flagged','Marcado'):t('Flag','Marcar'),r.flag?'primary':'secondary',r.flag?'check':'','data-i="'+i+'" aria-pressed="'+!!r.flag+'" aria-label="'+t('Follow up on ','Dar seguimiento a ')+nameOf(r)+'"')+'</div>').join('')+'</div>';
 $('panel').innerHTML=overview(t('Date check','Revisión de fechas'),t('Next 30 days','Próximos 30 días'),t('As of ','Al ')+date(0),split(t('Expired','Vencidos'),expired().length)+split(t('Expiring soon','Por vencer'),expiring().length-expired().length)+split(t('Flagged','Marcados'),flagged.length),t('Flags appear in the shift summary. Dates are reminders only. A supervisor must verify actual qualifications.','Las marcas aparecen en el resumen. Las fechas son recordatorios. Un supervisor debe verificar las competencias reales.'));
}
function render(){
 document.documentElement.lang=es?'es-MX':'en';
 document.querySelectorAll('[data-lang]').forEach(e=>e.setAttribute('aria-pressed',String((e.dataset.lang==='es')===es)));
 const reset=t('Reset demo','Reiniciar demo');
 $('reset').setAttribute('aria-label',reset);$('reset').title=reset;
 $('reset').innerHTML=icon('reset',18)+'<span class="buttonText">'+reset+'</span>';
 $('tagline').textContent=tuple(config.title)+t(' · Free demo',' · Demo gratis');
 $('job').textContent=job()+' · '+date(0);
 $('brief').innerHTML=icon('file',17)+briefTitle();
 $('tabs').setAttribute('aria-label',t('Sections','Secciones'));
 $('tabs').innerHTML=[['gear',keyName==='construction'?'hat':'box',(keyName==='construction'?t('Gear & PPE','Equipo y EPP'):t('Inventory','Inventario'))],['tools','tools',t('Checkouts','Préstamos')],['training','cert',t('Training','Capacitación')]].map(([key,ic,txt])=>act('section',txt+'<span class="badge">'+({gear:gear.length,tools:assets.length,training:training.length})[key]+'</span>','',ic,'id="tab'+key+'" data-page="'+key+'" aria-pressed="'+(key===page)+'"')).join('');
 ({gear:gearScreen,tools:toolScreen,training:trainingScreen})[page]();
 $('foot').innerHTML=icon('shield',18)+'<span>'+t('Fictional data · Prices in USD · Reloading resets changes · No orders are sent.','Datos ficticios · Precios en USD · Al recargar se reinician los datos · No se envían pedidos.')+'</span>';
}
const detail=(title,str)=>'<section class="detail"><h3>'+title+'</h3>'+str+'</section>';
const sampleLine=()=>'<p class="muted">'+job()+' · '+date(0)+'</p>';
// Use the app offer itself so the price, language and campaign URL stay in sync.
function buyButton(){
 const app=document.querySelector('#full a[data-crew-app]');
 if(!app)return act('close',t('Close','Cerrar'),'secondary');
 const link=app.cloneNode(true);
 link.removeAttribute('data-crew-app');
 link.className='action app-checkout';
 return link.outerHTML;
}
const previewOnly=()=>'<p class="preview-only">'+t('Sample preview. Buy the app to export files and print your reports.','Vista de ejemplo. Compra la aplicación para exportar archivos e imprimir tus informes.')+'</p>';
function orderBody(){
 const {total,lines}=totals();
 return sampleLine()+[...new Set(lines.map(r=>r.vendor))].map(v=>{
 const group=lines.filter(r=>r.vendor===v);
 return detail(v,group.map(r=>split(full(r)+' · '+missing(r)+' × '+fmt(r.unit),fmt(missing(r)*r.unit))).join('')+
 split(t('Subtotal','Subtotal'),fmt(group.reduce((a,r)=>a+missing(r)*r.unit,0))));
 }).join('')+'<div class="total">'+split(t('Estimated total','Total estimado'),fmt(total)+' USD')+'</div><p class="muted">'+t('Fictional suppliers and unit prices. The estimate excludes tax and shipping. Nothing is sent.','Proveedores y precios ficticios. El cálculo no incluye impuestos ni envío. No se envía nada.')+'</p>';
}
function briefBody(){
 const {filled,need,lines,short,total}=totals();
 const shortage=lines.map(r=>missing(r)+' × '+full(r)).join(', ');
 const trainingLines=training.filter(r=>r.flag||r.expires<=30).map(r=>'<p>'+worker(r)+' · '+nameOf(r)+' · '+(r.expires<0?t('Expired ','Venció el '):t('Expires ','Vence el '))+date(r.expires)+(r.flag?t(' · Flagged',' · Marcado'):'')+'</p>').join('');
 const tools=assets.filter(r=>r.out||r.repair).map(r=>'<p>'+nameOf(r)+' ('+r.id+') · '+(r.repair?t('In repair','En reparación'):holder(r.code)+' · '+(r.due<0?t('Overdue since ','Con retraso desde el ')+date(r.due):t('Due today','Devolver hoy')))+'</p>').join('');
 return sampleLine()+
 detail((keyName==='construction'?t('Gear & PPE','Equipo y EPP'):t('Inventory','Inventario')),'<p>'+t(filled+' of '+need+' items available. ',filled+' de '+need+' artículos disponibles. ')+(short?t('Order ','Pedir ')+shortage+'.':noOrder()+'.')+'</p>'+split(t('Estimated order','Pedido estimado'),fmt(total)+' USD'))+
 detail(t('Equipment follow-up','Seguimiento de equipo'),tools)+
 detail(t('Training follow-up','Seguimiento de capacitación'),trainingLines)+
 '<p class="muted">'+t('For planning with sample data only. Verify training records and job requirements separately. Prices exclude tax and delivery.','Solo para planeación con datos ficticios. Verifica por separado la capacitación y los requisitos del trabajo. Los precios no incluyen impuestos ni envío.')+'</p>';
}
function show(which,preferredCode){
 view=which;
 let title,body,buttons;
 if(which==='order'){
 title=draftTitle();body=orderBody();
 body+=previewOnly();buttons=buyButton();
 }else if(which==='brief'){
 title=briefTitle();body=briefBody();
 body+=previewOnly();buttons=(totals().short?act('order',t('Review order','Ver pedido'),'secondary','file'):'')+buyButton();
 }else if(which==='kit'||which==='return-code'){
 const returning=which==='return-code';
 const choices=teamCodes.filter(code=>!returning||heldBy(code).length);
 const preferred=preferredCode||(returning&&lastLoan?lastLoan.code:teamCodes[0]);
 const code=choices.includes(preferred)?preferred:choices[0];
 title=kitTitle(returning);
 body='<label class="kit-code">'+t('Sample team code','Código de equipo ficticio')+
 '<select id="kitCode">'+choices.map(c=>'<option value="'+c+'"'+(c===code?' selected':'')+'>'+c+'</option>').join('')+'</select></label>'+
 '<p class="muted">'+(returning?t('Select only the items returned. The rest stay on loan.','Marca solo lo que se devolvió. Los demás artículos seguirán en préstamo.'):
 t('Choose items due at the end of this shift','Elige los artículos que se devolverán al final del turno')+' · '+date(0))+'</p>'+
 '<div id="kitItems">'+kitOptions(returning,code)+'</div><p id="kitCount" aria-live="polite"></p>';
 buttons=act('close',t('Cancel','Cancelar'),'secondary')+
 act('apply-kit',returning?t('Return selected','Devolver selección'):t('Check out selected','Prestar selección'),'primary','','id="kitSubmit"');
 }else{
 title=t('Reset the demo?','¿Reiniciar la demo?');
 body='<p>'+t('Restore the original gear counts, tool loans and training flags for this sample shift.','Se restauran las cantidades, los préstamos y las marcas de capacitación del turno de ejemplo.')+'</p>';
 buttons=act('close',t('Cancel','Cancelar'),'secondary')+act('confirm',t('Reset demo','Reiniciar demo'),'primary');
 }
 $('inside').innerHTML='<div class="dialoghead"><h2 id="dialogTitle">'+title+'</h2>'+act('close','','','x','aria-label="'+t('Close','Cerrar')+'"')+'</div><div class="dialogbody">'+body+'<div class="dialogbuttons">'+buttons+'</div></div>';
 if($('kitItems'))updateKit();
 if(!$('modal').open)$('modal').showModal();
 $('modal').scrollTop=0;
 $('inside').querySelector('button').focus({preventScroll:true});
}
function changeField(el,val,done){
 const row=gear[Number(el.dataset.i)],k=el.dataset.key;
 if(val===''&&!done)return;
 const number=val===''?row[k]:Math.min(99,Math.max(0,Math.floor(Number(val))));
 if(!Number.isFinite(number))return;
 if(done||Number(val)!==number)el.value=number;
 row[k]=number;updateGear();
}
$('work').addEventListener('input',e=>{if(e.target.matches('input')) changeField(e.target,e.target.value,false)});
$('work').addEventListener('focusout',e=>{if(e.target.matches('input'))changeField(e.target,e.target.value,true)});
$('work').addEventListener('keydown',e=>{if(e.target.matches('input')&&e.key==='Enter')e.target.blur()});
$('inside').addEventListener('change',e=>{
 if(e.target.id==='kitCode'&&view==='return-code')$('kitItems').innerHTML=kitOptions(true,e.target.value);
 if($('kitItems'))updateKit();
});
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const {action,lang,i,key,delta}=btn.dataset;
 if(lang){es=lang==='es';chooseLanguage(lang);render();return}
 switch(action){
 case 'step':changeField($(key+i),gear[i][key]+Number(delta),true);break;
 case 'section':page=btn.dataset.page;render();$('tab'+page).focus({preventScroll:true});break;
 case 'order':case 'brief':case 'reset':case 'kit':case 'return-code':show(action);break;
 case 'overdue':show('return-code',dueTools()[0].code);break;
 case 'apply-kit':applyKit();break;
 case 'confirm':$('modal').close();start();page='gear';render();$('reset').focus();break;
 case 'close':$('modal').close();break;

 case 'loan':case 'flag':{
 let msg;
 if(action==='loan'){
 const a=assets[i];if(a.repair)break;
 setLoans([a],a.out,a.out?a.code:teamCodes[0]);
 msg=nameOf(a)+' '+$('kitNotice').textContent;
 }else{
 const a=training[i];a.flag=!a.flag;msg=nameOf(a)+' '+(a.flag?t('flagged','marcado'):t('unflagged','sin marca'));trainingScreen();
 }
 $('work').querySelector('[data-action="'+action+'"][data-i="'+i+'"]').focus({preventScroll:true});
 $('alert').textContent=msg;break;
 }
 }
});
$('modal').addEventListener('close',()=>{if(!$('modal').open)view=''});
start();if(new URLSearchParams(location.search).get('view')==='checkout')page='tools';render();
