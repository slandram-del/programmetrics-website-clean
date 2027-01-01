'use strict';
(() => {
 const byId = id => document.getElementById(id);
 const query = new URL(location.href);
 let language = query.searchParams.get('lang');
 if (!['en','es'].includes(language)) {
   try { language = localStorage.getItem('pm-language'); } catch {}
 }
 if (language !== 'es') language = 'en';
 const copy = {
   skip:['Skip to sheets','Ir a los formatos'],
   crew:['Back to Crew Gear','Volver a Crew Gear'], review:['Review sheet','Hoja de revisión'],
   heading:['Shift sheets','Formatos de turno'],tag:['Free forms · US Letter','Formatos gratis · Tamaño carta'],
   intro:['Choose a sheet. Type in the fields or print a blank copy for your clipboard.','Elige un formato. Llénalo aquí o imprímelo en blanco para escribir a mano.'],
   print:['Print this sheet','Imprimir formato'],blank:['Print blank','Imprimir en blanco'],
   stock:['Inventory','Inventario'],loans:['Equipment','Préstamos'],handoff:['Handoff','Entrega'],
   privacy:['Use anonymous codes only. Leave out names, personal details and patient, student or guest information. Entries stay on this page and disappear on reload.','Usa solo códigos anónimos. No incluyas nombres, datos personales ni información de pacientes, estudiantes o huéspedes. Los datos se borran al recargar la página.'],
   hint:['To make a PDF, choose Save as PDF in your print dialog if available.','Para crear un PDF, elige Guardar como PDF al imprimir si tu dispositivo lo permite.'],
   question:['Clear this sheet?','¿Borrar este formato?'],warning:['This will erase the entries on the selected sheet. The other sheets will keep their entries.','Se borrarán los datos del formato actual. Los demás conservarán sus datos.'],
   erase:['Clear this sheet','Borrar este formato'],cancel:['Cancel','Cancelar'],cleared:['Sheet cleared.','Se borraron los datos de este formato.'],
   day:['Shift date','Fecha del turno'],shift:['Shift code','Código de turno'],site:['Site code','Código de sede'],team:['Team code','Código de grupo'],
   row:['Row','Fila'],item:['Item code','Código de artículo'],unit:['Unit / size','Unidad o talla'],need:['Needed','Se necesitan'],stocked:['On hand','En stock'],order:['Reorder','Por pedir'],supplier:['Supplier code','Cód. de proveedor'],
   asset:['Asset code','Código de equipo'],out:['Checked out','Préstamo'],due:['Due back','Fecha límite'],back:['Returned','Devolución'],
   priority:['Priority','Prioridad'],issue:['Issue / item code','Código del pendiente'],action:['Next action','Siguiente paso'],by:['Due time','Hora límite'],
   p1:['1 · Now','1 · Ahora'],p2:['2 · Next','2 · Sigue'],p3:['3 · Later','3 · Después'],
   inventoryTitle:['Inventory count & reorder','Conteo y pedido de insumos'],
   inventoryHelp:['Use one row per item and size. Enter whole units. Reorder equals needed minus on hand, with a minimum of zero.','Usa una fila por artículo y talla. Anota unidades enteras. Para calcular el pedido, resta el stock a lo solicitado. El mínimo es cero.'],
   equipmentTitle:['Equipment checkout & return','Préstamo y devolución de equipo'],
   equipmentHelp:['Use one row per loan. Record the month, day and time in 24-hour format (MM-DD HH:MM). Leave the return blank until the item is back.','Usa una fila por préstamo. Anota mes, día y hora en formato de 24 horas (MM-DD HH:MM). Deja la devolución en blanco hasta recibir el equipo.'],
   handoffTitle:['Shift handoff','Entrega de turno'],
   handoffHelp:['List open issues in priority order. Use 1 for now, 2 for next and 3 for later. Give each task a team code and a due time.','Ordena los pendientes por prioridad. Usa 1 para ahora, 2 para lo que sigue y 3 para después. Asigna un código de grupo y una hora límite.'],
   inventoryNotes:['Items to verify before ordering','Artículos por verificar antes de pedir'],
   equipmentNotes:['Outstanding returns or equipment issues','Devoluciones pendientes o fallas de equipo'],
   handoffNotes:['Completed this shift','Tareas terminadas en este turno'],
   start:['First task for the next shift','Primera tarea del siguiente turno'],
   foot:['Anonymous codes only. Keep personal information off this sheet.','Usa solo códigos anónimos. No anotes datos personales.'],
   dateFormat:['YYYY-MM-DD','AAAA-MM-DD'],onePage:['1 page · US Letter','1 página · Tamaño carta'],
   qtyError:['Use up to five digits for each whole quantity.','Usa hasta cinco dígitos para cada cantidad entera.']
 };
 const t = key => copy[key][language === 'es' ? 1 : 0];
 const types = {
   inventory:{rows:10,cols:[['item',12],['unit',7],['need',5],['stocked',5],['order',5],['supplier',11]]},
   equipment:{rows:10,cols:[['asset',12],['team',10],['out',11],['due',11],['back',11]]},
   handoff:{rows:6,cols:[['priority',0],['issue',10],['action',48],['team',9],['by',5]]}
 };
 let active = Object.hasOwn(types,query.searchParams.get('sheet')) ? query.searchParams.get('sheet') : 'inventory';
 const text = (tag,key) => '<'+tag+' data-text="'+key+'"></'+tag+'>';
 function field(key,max,n=0) {
   const caption = text('span',key);
   let control;
   if (key==='order') control='<output></output>';
   else if(key==='priority') control='<select><option value=""></option>'+['p1','p2','p3'].map((k,i)=>'<option data-text="'+k+'" value="'+(i+1)+'"></option>').join('')+'</select>';
   else if(key==='action'||key.endsWith('Notes')||key==='start') control='<textarea rows="2" maxlength="'+max+'"></textarea>';
   else control='<input type="text" maxlength="'+max+'"'+(['need','stocked'].includes(key)?' inputmode="numeric" pattern="[0-9]{1,5}"':'')+'>';
   return '<label class="field '+key+'" data-key="'+key+'" data-row="'+n+'">'+caption+control+'<span class="ink" aria-hidden="true"></span></label>';
 }
 function build(kind,spec) {
   const sheet=document.createElement('section');
   sheet.id=kind;sheet.className='sheet';sheet.setAttribute('aria-labelledby',kind+'Heading');
   const rows=Array.from({length:spec.rows},(_,i)=>'<div class="record"><b class="number" aria-hidden="true">'+String(i+1).padStart(2,'0')+'</b>'+spec.cols.map(([key,len])=>field(key,len,i+1)).join('')+'</div>').join('');
   sheet.innerHTML='<div class="sheethead"><h2 id="'+kind+'Heading" data-text="'+kind+'Title"></h2>'+text('b','onePage')+'</div>'+
     '<div class="meta">'+['day','site','shift','team'].map(key=>field(key,12)).join('')+'</div>'+
     '<p class="guide" data-text="'+kind+'Help"></p>'+
     '<div class="ledger"><div class="record headings" aria-hidden="true"><b>#</b>'+spec.cols.map(([key])=>text('b',key)).join('')+'</div>'+rows+'</div>'+
     '<div class="memo">'+field(kind+'Notes',85)+(kind==='handoff'?field('start',85):'')+'</div>'+
     '<div class="stamp"><b>ProgramMetrics.io</b>'+text('span','foot')+'</div>';
   sheet.hidden=true;byId('sheets').append(sheet);
   for(const el of sheet.querySelectorAll('input,textarea,select')){el.autocomplete='off';el.spellcheck=false;}
 }
 for (const [kind,spec] of Object.entries(types)) build(kind,spec);
 function updateField(el){
   const v=el.tagName==='SELECT'?el.selectedOptions[0].textContent:el.value;
   el.nextElementSibling.textContent=el.tagName==='TEXTAREA'?v.replace(/\s+/g,' ').trim():v;
 }
 function updateRow(row){
   const a=row.querySelector('.need input'),b=row.querySelector('.stocked input'),out=row.querySelector('output');
   out.value=a.value&&b.value&&a.validity.valid&&b.validity.valid?String(Math.max(0,Number(a.value)-Number(b.value))):'';
   updateField(out);
 }
 function route(){
   query.searchParams.set('lang',language);query.searchParams.set('sheet',active);
   try {history.replaceState(null,'',query.href)}catch{}
   for(const a of document.querySelectorAll('[data-local]')){
     const target=new URL(a.href);target.searchParams.set('lang',language);a.href=target.href;
   }
 }
 function switchSheet(kind){
   active=kind;
   for(const sheet of document.querySelectorAll('.sheet'))sheet.hidden=sheet.id!==kind;
   for(const b of document.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(b.dataset.kind===kind));
   byId('status').textContent=t(kind+'Title');
   document.title=t(kind+'Title')+' | ProgramMetrics';route();
 }
 function translate(lang){
   language=lang;document.documentElement.lang=lang==='es'?'es-MX':'en';
   for(const b of document.querySelectorAll('[data-lang]'))b.setAttribute('aria-pressed',String(b.dataset.lang===lang));
   for(const el of document.querySelectorAll('[data-text]'))el.textContent=t(el.dataset.text);
   for(const lab of document.querySelectorAll('.field')){
     const key=lab.dataset.key,n=Number(lab.dataset.row);
     const el=lab.querySelector('input,textarea,select,output');
     el.setAttribute('aria-label',(n?t('row')+' '+n+' · ':'')+t(key));
     if(key==='day')el.placeholder=t('dateFormat');
     if(key==='by')el.placeholder='HH:MM';
     if(el.inputMode==='numeric'&&el.validity.patternMismatch)el.setCustomValidity(t('qtyError'));
     if(['out','due','back'].includes(key))el.placeholder='MM-DD HH:MM';
     if(el.tagName==='SELECT')updateField(el);
   }
   switchSheet(active);
 }
 document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>translate(b.dataset.lang)));
 document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>switchSheet(b.dataset.kind)));
 byId('sheets').addEventListener('input',e=>{
   const el=e.target;
   el.setCustomValidity('');
   updateField(el);
   if(el.inputMode==='numeric'){
     if(el.validity.patternMismatch)el.setCustomValidity(t('qtyError'));
     updateRow(el.closest('.record'));
   }
 });
 byId('erase').addEventListener('click',()=>{byId('confirm').showModal();byId('cancel').focus()});
 byId('cancel').addEventListener('click',()=>byId('confirm').close());
 byId('clear').addEventListener('click',()=>{
   for (const el of byId(active).querySelectorAll('input,textarea,select,output')){
     el.value='';if(el.setCustomValidity)el.setCustomValidity('');updateField(el);
   }
   byId('confirm').close();byId('status').textContent=t('cleared');
 });
 function synchronizePrint(){
   const blank=document.body.classList.contains('blank');
   for(const el of byId(active).querySelectorAll('input,textarea,select,output')){
     if(blank)el.nextElementSibling.textContent='';
     else updateField(el);
   }
 }
 function printSheet(blank){
   if(!blank){
     for(const el of byId(active).querySelectorAll('input,textarea,select')){
       if(!el.checkValidity()){el.reportValidity();return}
     }
   }
   document.body.classList.toggle('blank',blank);
   synchronizePrint();
   window.print();
 }
 byId('print').addEventListener('click',()=>printSheet(false));
 byId('blank').addEventListener('click',()=>printSheet(true));
 window.addEventListener('beforeprint',synchronizePrint);
 window.addEventListener('afterprint',()=>{document.body.classList.remove('blank');synchronizePrint()});
 translate(language);
})();
