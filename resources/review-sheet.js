(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const all = s => [...document.querySelectorAll(s)];
 const query = new URLSearchParams(location.search).get('lang');
 let lang = query === 'es' || query === 'en' ? query : 'en';
 if (!query) {
  try { if(localStorage.getItem('pm-language')==='es')lang='es'; } catch {}
 }
 const t = (en,es) => lang==='es'?es:en;
 const texts = all('[data-es]').map(node => [node,node.textContent]);
 const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const ids=[0,1,2];
 const field=(i,k)=>$(k+i);
 const value=(i,k)=>field(i,k).value.trim();
 const example=[
  [['On-time deliveries','Entregas a tiempo'],'percent','up','89','94','92',['Keep the morning dispatch check.','Mantener la revisión de envíos por la mañana.'],'OPS-1',7],
  [['Time to resolve','Tiempo de resolución'],'days','down','7','5.5','4',['Test a daily review of cases older than four days.','Probar una revisión diaria de casos con más de cuatro días.'],'QA-2',2],
  [['Unassigned cases','Casos sin asignar'],'count','down','2','0','0',['Check the unassigned queue each Friday.','Revisar los casos sin asignar cada viernes.'],'OPS-3',5]
 ];
 const exampleDecision=['Approve a two-week trial of the daily case review.','Aprobar una prueba de dos semanas de la revisión diaria de casos.'];
 const titles=()=>({
  name:t('Metric','Indicador'),unit:t('Unit','Unidad'),direction:t('Goal type','Tipo de meta'),prior:t('Prior','Anterior'),actual:t('Actual','Actual'),goal:t('Goal','Meta'),gap:t('Gap','Brecha'),change:t('Change','Cambio'),
  priority:t('Priority','Prioridad'),action:t('Next step','Siguiente paso'),owner:t('Owner code','Código de área'),due:t('Due date','Fecha límite')
 });
 const choices=()=>({unit:{count:t('Count','Conteo'),percent:'%',days:t('Days','Días'),hours:t('Hours','Horas'),minutes:t('Minutes','Minutos'),points:t('Points','Puntos'),units:t('Units','Unidades')},direction:{up:t('At least','Mínimo'),down:t('At most','Máximo')}});
 const day=(offset=0)=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 const date=v=>v&&/^\d{4}-\d{2}-\d{2}$/.test(v)?new Date(v+'T12:00:00Z').toLocaleDateString(t('en-US','es-MX'),{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'—';
 const rowName=i=>value(i,'name')||t('Metric ','Indicador ')+(i+1);
 const results=['name','unit','direction','prior','actual','goal','gap','change'];
 const actions=['priority','action','owner','due'];
 let mode='example',dirty=false,blankPrint=false,confirmMode='';
 function drawRows(keys){
  const task=keys===actions;
  const rowClass='grid'+(task?' task':'');
  const headings='<div class="'+rowClass+' headings" aria-hidden="true">'+keys.map(k=>'<span data-label="'+k+'"></span>').join('')+'</div>';
  return headings+ids.map(i=>'<div class="'+rowClass+'" role="group" id="'+(task?'task':'row')+i+'">'+keys.map(k=>{
   const id=k+i,caption='<span class="mobile" data-label="'+k+'"></span>';
   if(k==='gap'||k==='change')return '<div class="result" id="'+id+'">'+caption+'<b></b><small></small></div>';
   if(k==='priority')return '<label class="priority"><input name="priority" id="'+id+'" type="radio">'+caption+'<b id="metric'+i+'"></b></label>';
   let ctrl;
   if(k==='unit'||k==='direction'){
    ctrl='<select id="'+id+'">'+ Object.keys(choices()[k]).map(o=>'<option value="'+o+'"></option>').join('')+'</select>';
   }else{
    const numeric=['prior','actual','goal'].includes(k);
    const attr=k==='due'?'type="date" min="1000-01-01" max="9999-12-31"':numeric?'type="text" inputmode="decimal" class="measure" maxlength="13" placeholder="—" aria-describedby="formula validation"':'type="text" maxlength="'+({name:34,action:94,owner:12})[k]+'"';
    ctrl='<input id="'+id+'" '+attr+' autocomplete="off" spellcheck="false">';
   }
   return '<label class="'+(k==='name'?'metric-name':k)+'">'+caption+ctrl+'</label>';
  }).join('')+'</div>').join('')
 }
 $('metrics').innerHTML=drawRows(results);
 $('tasks').innerHTML=drawRows(actions);
 function localize(){
  document.documentElement.lang=t('en','es-MX');
  texts.forEach(([node,en])=>node.textContent=t(en,node.dataset.es));
  document.title=$('heading').textContent+' | ProgramMetrics';
  all('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
  $('examples').href='/?lang='+lang+'#examples';
  $('home').href='/?lang='+lang;
  $('sheets').href='/resources/shift-sheets.html?lang='+lang;
  const labels=titles(),options=choices();
  all('[data-label]').forEach(node=>node.textContent=labels[node.dataset.label]);
  ids.forEach(i=>{
   $('row'+i).setAttribute('aria-label',labels.name+' '+(i+1));
   $('task'+i).setAttribute('aria-label',labels.action+' '+(i+1));
   for(const k of ['unit','direction'])for(const option of field(i,k).options)option.textContent=options[k][option.value];
   field(i,'name').placeholder=labels.name+' '+(i+1);
   field(i,'action').placeholder=t('What will change?','¿Qué va a cambiar?');
   field(i,'owner').placeholder='OPS-1';
  });
  $('decision').placeholder=t('What did the team agree to do?','¿Qué acordó hacer el equipo?');
 }
 function setLanguage(next){
  if(lang===next)return;
  const edits=[];
  if(mode!=='blank'){
   ids.forEach(i=>{for(const [key,j] of [['name',0],['action',6]])if(value(i,key)===t(...example[i][j]))edits.push([field(i,key),example[i][j]])});
   if($('decision').value===t(...exampleDecision))edits.push([$('decision'),exampleDecision])
  }
  lang=next;localize();edits.forEach(([node,pair])=>node.value=t(...pair));update()
 }
 function populate(sample){
  mode=sample?'example':'blank';dirty=false;
  ids.forEach(i=>{
   const [name,unit,direction,prior,actual,goal,action,owner,days]=example[i];
   const values=sample?{name:t(...name),unit,direction,prior,actual,goal,action:t(...action),owner,due:day(days)}:{unit:'count',direction:'up'};
   for(const k of ['name','unit','direction','prior','actual','goal','action','owner','due'])field(i,k).value=values[k]||'';
   field(i,'priority').checked=sample&&i===1
  });
  $('decision').value=sample?t(...exampleDecision):'';
  $('meeting').value=day();
  update()
 }
 // Work in integer thousandths to keep signs exact for decimal differences.
 function readNumber(i,k){
  const raw=value(i,k).replace(',','.').replace('−','-');
  const bad=!!raw&&!/^[+-]?(?:\d{1,8}(?:\.\d{0,3})?|\.\d{1,3})$/.test(raw);
  field(i,k).setAttribute('aria-invalid',String(bad));
  return !raw||bad?null:Math.round(Number(raw)*1000)
 }
 const num=n=>n===null?'—':(n===0?0:n/1000).toLocaleString(t('en-US','es-MX'),{maximumFractionDigits:3});
 const signed=(n,u)=>n===null?'—':(n>0?'+':'')+num(n)+(u==='percent'?' pp':'');
 function readRow(i){
  const prior=readNumber(i,'prior'),actual=readNumber(i,'actual'),goal=readNumber(i,'goal');
  const up=value(i,'direction')==='up',dir=up?1:-1,unit=value(i,'unit');
  const gap=actual===null||goal===null?null:actual-goal;
  const change=actual===null||prior===null?null:actual-prior;
  const met=gap===null?null:gap*dir>=0;
  const trend=change===null?'':change===0?t('No change','Sin cambio'):change*dir>0?t('Improved','Mejoró'):t('Worsened','Empeoró');
  const owner=value(i,'owner'),due=value(i,'due');
  field(i,'owner').setAttribute('aria-invalid',String(!!owner&&!/^[a-zA-Z0-9_-]{1,12}$/.test(owner)));
  field(i,'due').setAttribute('aria-invalid',String(!field(i,'due').validity.valid));
  return {name:rowName(i),unit,up,dir,prior,actual,goal,gap,change,met,trend,owner,due,priority:field(i,'priority').checked,action:value(i,'action')}
 }
 function status(m){
  return m.met===null?t('Incomplete','Incompleto'):m.met?t('Met','Cumplida'):t('Missed','Pendiente')
 }
 function result(i,k,n,u,caption,favorable){
  const out=field(i,k);
  out.className='result '+(n===null||k==='change'&&n===0?'plain':favorable?'good':'miss');
  out.querySelector('b').textContent=signed(n,u);
  out.querySelector('small').textContent=n===null?t('No comparison','Sin comparar'):caption
 }
 function focusCopy(m){
  if(!m)return [t('Pick a priority below','Elige una prioridad abajo'),t('Use the circles next to your actions to choose one result for discussion.','Usa los círculos junto a tus acciones para elegir el resultado que quieres revisar.')];
  const unit=m.unit==='percent'?'':m.unit==='count'?'':' '+choices().unit[m.unit].toLowerCase();
  const gap=m.gap===null?t('Enter the actual and goal to compare.','Captura el resultado actual y la meta para comparar.'):t(m.met?'Goal met':'Goal missed',m.met?'Meta cumplida':'Meta pendiente')+' · '+signed(m.gap,m.unit)+unit+t(' vs. goal',' frente a la meta')+'.';
  const change=m.change===null?'':' '+m.trend+' ('+signed(m.change,m.unit)+unit+t(' vs. prior).',' frente al periodo anterior).');
  return [m.name,gap+change]
 }
 function update(){
  const rows=ids.map(readRow);
  rows.forEach((r,i)=>{
   result(i,'gap',r.gap,r.unit,status(r),r.met);
   result(i,'change',r.change,r.unit,r.trend,r.change*r.dir>0);
   $('metric'+i).textContent=r.name;
  });
  $('meeting').setAttribute('aria-invalid',String(!$('meeting').validity.valid));
  const bad=all('[aria-invalid="true"]');
  $('validation').hidden=!bad.length;
  $('validation').textContent=bad.length?t('Check the highlighted fields. Use up to 8 digits and 3 decimal places, without thousands separators. Codes can use letters A–Z, digits, underscores and hyphens. Enter valid dates.','Revisa los campos marcados. Usa hasta 8 dígitos y 3 decimales sin separador de miles. Los códigos admiten letras A–Z, números, guiones bajos y guiones. Verifica las fechas.'):'';
  const total=rows.filter(r=>r.met!==null).length,hits=rows.filter(r=>r.met).length;
  $('score').textContent=total?hits+'/'+total:'—';
  $('progress').setAttribute('stroke-dasharray',(total?100*hits/total:0)+' 100');
  $('assessed').textContent=t(total+' of 3 results assessed',total+' de 3 resultados evaluados');
  const [title,brief]=focusCopy(rows.find(r=>r.priority));
  $('focus-title').textContent=title;$('brief').textContent=brief;
  $('mode').className=mode==='blank'?'':'example';
  $('mode').textContent=mode==='blank'?t('Your sheet','Tu hoja'):dirty?t('Edited example','Ejemplo editado'):t('Example data','Datos de ejemplo');
  return {rows,total,hits,title,brief,bad}
 }
 function paper(empty){
  const {rows,hits,total,title,brief}=update(),labels=titles();
  const keys=['name','direction','prior','actual','goal','gap','change'],steps=['priority','action','owner','due'];
  const table=(k,values,cls)=>'<table class="'+cls+'"><thead><tr>'+k.map(key=>'<th>'+esc(labels[key])+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr>'+values(r,i).map((v,j)=>'<td>'+(empty?(j===0?i+1+'.':''):esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const unitName=r=>choices().unit[r.unit];
  const data=(r,i)=>[(i+1)+'. '+r.name+' ('+unitName(r)+')',choices().direction[r.up?'up':'down'],num(r.prior),num(r.actual),num(r.goal),signed(r.gap,r.unit)+(r.gap===null?'':' · '+status(r)),signed(r.change,r.unit)+(r.trend?' · '+r.trend:'')];
  const task=(r,i)=>[(r.priority?'★ ':'')+(i+1)+'. '+r.name,r.action,r.owner,r.due?date(r.due):''];
  const length=rows.reduce((sum,r)=>sum+r.name.length+r.action.length+r.owner.length,0)+$('decision').value.length;
  $('paper').className=empty?'blank':(length>325?'filled compact':'filled');
  $('paper').innerHTML='<div class="paperhead"><b>ProgramMetrics.io</b><span>'+(empty?'':esc($('mode').textContent))+'</span></div><h1>'+esc($('heading').textContent)+'</h1><p>'+t('Meeting date','Fecha de la reunión')+' · '+(empty||!$('meeting').value?'___________________':date($('meeting').value))+'</p>'+
   '<div class="recap"><b>'+esc($('summary-title').textContent)+' · '+(empty?'___ / ___':total?hits+' / '+total:'—')+'</b><p><b>'+t('Priority','Prioridad')+' · </b>'+(empty?'__________________________________':esc(title))+'</p>'+(empty?'':('<p>'+esc(brief)+'</p>'))+'</div>'+
   '<h2>1. '+esc($('result-title').textContent)+'</h2>'+table(keys,data,'values')+'<p class="legend">'+esc($('formula').textContent)+'</p>'+
   '<h2>2. '+esc($('action-title').textContent)+'</h2>'+table(steps,task,'actionsTable')+
   '<h2>3. '+t('Decision or open question','Decisión o pregunta pendiente')+'</h2><div class="writing">'+(empty?'':esc($('decision').value.trim()))+'</div>'+
   '<p class="legend">'+t('Use team codes only. Keep identifying information off this sheet.','Usa solo códigos de equipo. Evita datos personales en esta hoja.')+'</p>'
 }
 function print(empty){
  if(!empty){
   const {bad}=update();
   if(bad.length){bad[0].focus();return}
  }
  blankPrint=empty;paper(empty);window.print()
 }
 function replace(sample){
  if(dirty){
   confirmMode=sample?'example':'blank';
   $('confirm-title').textContent=sample?t('Replace entries with the example?','¿Cambiar los datos por el ejemplo?'):t('Clear all entries?','¿Borrar todos los datos?');
   $('continue').textContent=$(sample?'sample':'reset').textContent;
   $('confirm').showModal();$('cancel').focus()
  }else populate(sample)
 }
 $('cancel').addEventListener('click',()=>$('confirm').close());
 $('continue').addEventListener('click',()=>{$('confirm').close();populate(confirmMode==='example');field(0,'name').focus()});
 $('sample').addEventListener('click',()=>replace(true));
 $('reset').addEventListener('click',()=>replace(false));
 $('blank').addEventListener('click',()=>print(true));
 for(const id of ['print','final-print'])$(id).addEventListener('click',()=>print(false));
 $('main').addEventListener('input',()=>{dirty=true;update()});
 $('main').addEventListener('change',()=>{dirty=true;update()});
 all('[data-lang]').forEach(button=>button.addEventListener('click',()=>setLanguage(button.dataset.lang)));
 window.addEventListener('beforeprint',()=>paper(blankPrint));
 window.addEventListener('afterprint',()=>{blankPrint=false;$('paper').textContent=''});
 localize();populate(true)
})();
