(() => {
  'use strict';
  const demo=document.getElementById('template-demo');
  if(!demo)return;
  let model,expanded=false;
  const t=(en,es)=>model.lang==='es'?es:en;
  function el(tag,cls,text){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:6});
  const rate=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const num=n=>fmt.format(n);
  const strip=el('div','td-output'), trigger=el('button'), hint=el('span','td-output-note');
  trigger.id='td-print-preview';
  trigger.type='button';
  trigger.setAttribute('aria-controls','td-paper');
  const panel=el('section','td-paper-frame');
  panel.id='td-paper';
  panel.hidden=true;
  panel.tabIndex=-1;
  const label=el('div','td-print-label'), paper=el('div','td-sheet'), foot=el('p','td-disclaimer');
  panel.append(label,paper,foot);
  strip.append(trigger,hint);
// The sample preview and the offline edition use the same paper layout.
function paintReport(root,{mode,lang,title,metrics,headers,details,warning='',team='',period='',action=''}){
 const t=(en,es)=>lang==='es'?es:en;
 const node=(tag,css,value)=>{
   const x=document.createElement(tag);
   if(css)x.className='pr-'+css;
   if(value!==undefined)x.textContent=String(value);
   return x;
 };
 const block=(css,value)=>node('div',css,value);
 const span=(css,value)=>node('span',css,value);
 const svg=(name,attrs)=>{
   
   // Use the document's built-in SVG namespace without requesting any resources.
   const s=document.createElementNS(document.getElementById('pr-mark').content.querySelector('svg').namespaceURI,name);
   for(const [key,value] of Object.entries(attrs))s.setAttribute(key,String(value));
   return s;
 };
 const fmt=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
 const num=n=>fmt.format(n), pct=(a,b)=>b>0?num(100*a/b)+'%':t('N/A','N/D');
 const val=n=>Number(String(n).replaceAll(',',''));
 const metric=i=>val(metrics[i][1]);
 const short=(name,len=33)=>Array.from(name).length>len?Array.from(name).slice(0,len-1).join('')+'…':name;
 const business=mode==='business',project=mode==='project',goal=mode==='grant'||mode==='kpi',csv=mode==='csv';
 const n=details.length,shown=details.slice(0,5);
 const paper=node('article','paper');paper.lang=lang;
 paper.setAttribute('aria-label',title);
 const brand=block('brand'),logo=block('lock');
 const word=span('word','Program');word.append(span('accent','Metrics'));
 logo.append(document.getElementById('pr-mark').content.cloneNode(true),word);
 const category=csv?t('Data quality','Calidad de datos'):project?t('Project status','Estado del proyecto'):business?t('Business overview','Resumen del negocio'):goal?t('Progress report','Informe de avance'):t('Performance report','Informe de resultados');
 brand.append(logo,span('kind',category));paper.append(brand);
 if(team||period)paper.append(block('by',[team,period].filter(Boolean).join('   /   ')));
 paper.append(block('title',title));
 const summary=block('summary'),bars=block('bars'),chart=block('chart');
 let lead='',heading='',key1='',key2='',pie=null,headline=[],hint='';
 const nv='#153d59',teal='#008779',amber='#b45309',light='#d8e8ea';
 const peak=(i,rows=details)=>Math.max(0,...rows.map(row=>val(row[i])||0));
 const cell=(label,value,aux)=>[label,String(value),aux];
 function bar(name,items){
   const line=block('line'),lines=block('tracks');line.append(block('rowname',csv?name:short(name,28)),lines);
   for(const [v,max,text,color,series] of items){
     const track=block('track');
     const length=max>0?Math.min(1,Math.max(0,v/max)):0;
     const g=svg('svg',{viewBox:'0 0 500 10',preserveAspectRatio:'none','aria-hidden':'true'});
     g.append(svg('rect',{width:500,height:10,rx:3,fill:'#e9f0f3'}));
     if(length>0)g.append(svg('rect',{width:500*length,height:10,rx:3,fill:color}));
     const amount=span('amount',text);if(String(text).length>9)track.classList.add('pr-digits');
     track.append(g,amount);if(series)track.setAttribute('aria-label',series+' '+text);
     lines.append(track);
   }
   bars.append(line);
 }
 if(business&&n){
   const revenue=metric(2),balance=metric(3);
   const cents=s=>{const [w,f='']=String(s).replaceAll(',','').split('.');return BigInt(w)*100n+BigInt(f.padEnd(2,'0'))};
   const dollars=i=>{const d=(i/100n).toLocaleString('en-US'),f=(i%100n).toString().padStart(2,'0').replace(/0+$/,'');return d+(f?'.'+f:'')};
   const costs=details.reduce((sum,row)=>sum+cents(row[2]),0n);
   const surplus=balance>=0;
   headline=[cell(t('Revenue less costs','Ingresos menos costos'),metrics[3][1]),cell(t('Total revenue','Ingresos totales'),metrics[2][1]),cell(t('Total costs','Costos totales'),dollars(costs))];
   heading=t('Revenue and costs by period','Ingresos y costos por periodo');key1=headers[1];key2=headers[2];
   const scale=Math.max(peak(1,shown),peak(2,shown));
   for(const r of shown)bar(r[0],[[val(r[1]),scale,r[1],nv,key1],[val(r[2]),scale,r[2],teal,key2]]);
   pie=surplus?[balance,revenue,t('of revenue left','de ingresos restantes')]:[revenue,Number(costs)/100,t('of costs covered','de costos cubiertos')];
   const best=details.reduce((a,b)=>val(a[3])>=val(b[3])?a:b),ties=details.filter(r=>val(r[3])===val(best[3])).length;
   if(!surplus)lead=t('Costs exceeded revenue by ','Los costos superaron los ingresos en ')+metrics[3][1].replace(/^-/,'')+'.';
   else if(revenue===0)lead=t('No revenue or costs were recorded for the periods shown.','No se registraron ingresos ni costos en estos periodos.');
   else if(n>1&&ties===1)lead=t(short(best[0],55)+' had the most left after costs ('+best[3]+').','El mayor saldo después de los costos fue de '+best[3]+' en '+short(best[0],55)+'.');
   else lead=t('Costs accounted for '+pct(Number(costs)/100,revenue)+' of revenue.','Los costos representaron el '+pct(Number(costs)/100,revenue)+' de los ingresos.');
   if(n===2&&ties===1&&surplus){
     const x=cents(details[0][1])-cents(details[0][2]),y=cents(details[1][1])-cents(details[1][2]);
     const more=dollars(x>y?x-y:y-x),other=details[best===details[0]?1:0][0];
     lead=t(short(best[0])+' had '+more+' more left after costs than '+short(other)+'.', 'En '+short(best[0]).replace(/^(Enero|Febrero)$/,m=>m.toLowerCase())+' quedaron '+more+' más después de los costos que en '+short(other).replace(/^(Enero|Febrero)$/,m=>m.toLowerCase())+'.');
   }
   hint=t('All amounts use the same currency. Revenue less costs is a planning measure.','Los importes usan la misma moneda. La diferencia sirve para planificar.');
 }else if(goal&&n){
   const met=metric(2),missed=n-met;
   headline=[cell(t('Goals met','Metas cumplidas'),met+' / '+n),cell(t('Below target','Por debajo de la meta'),missed),cell(t('Above target','Por encima de la meta'),details.filter(r=>val(r[3])>0).length)];
   pie=[met,n,t('of goals met','de metas cumplidas')];
   heading=t('Progress toward each goal','Avance hacia cada meta');
   const first=details.find(r=>val(r[3])<0);
   lead=first?t(short(first[0],55)+' needs '+first[3].slice(1)+' more to reach its target of '+first[2]+'.','A «'+short(first[0],55)+'» le faltan '+first[3].slice(1)+' para alcanzar la meta de '+first[2]+'.'):t('Every result met or exceeded its target.','Todos los resultados alcanzaron o superaron la meta.');
   for(const r of shown)bar(r[0],[[val(r[1]),val(r[2]),val(r[2])?pct(val(r[1]),val(r[2])):t('Zero goal','Meta cero'),val(r[3])<0?amber:teal]]);
   hint=t('Bars stop at 100%. A zero target has no percentage. Each result uses its own unit.','Las barras llegan al 100 %. Las metas de cero no tienen porcentaje. Cada indicador usa su propia unidad.');
 }else if(project&&n){
   const done=metric(2),late=metric(3),pending=n-done-late;
   headline=[cell(t('Completed','Completadas'),done+' / '+n),cell(t('Overdue','Vencidas'),late),cell(t('Open, within deadline','Pendientes en plazo'),pending)];
   pie=[done,n,t('complete','completado')];heading=t('Task status','Estado de las tareas');
   const soon=details.filter(r=>r[2]!==t('Done','Terminada')).sort((a,b)=>a[1].localeCompare(b[1]))[0];
   lead=soon?t((late?'Earliest overdue task':'Next deadline')+' · '+short(soon[0],54)+' ('+soon[1]+').',(late?'Primera tarea vencida':'Próximo vencimiento')+' · '+short(soon[0],54)+' ('+soon[1]+').'):t('Every listed task is complete.','Todas las tareas están terminadas.');
   for(const [a,b,c] of [[t('Completed','Completadas'),done,teal],[t('Within deadline','En plazo'),pending,nv],[t('Overdue','Vencidas'),late,amber]])bar(a,[[b,n,String(b),c]]);
   hint=metrics[3][0]+': '+metrics[3][1]+'.';
 }else if(csv){
   const count=metric(0),[blank,total]=metrics[6][1].split('/').map(Number),filled=total-blank;
   headline=[cell(metrics[0][0],count),cell(metrics[1][0],metrics[1][1]),cell(t('Missing cells','Celdas faltantes'),blank)];
   pie=[filled,total,t('of cells filled','de celdas llenas')];heading=t('Rows and headers to review','Filas y encabezados por revisar');
   for(const i of [2,3,4,5])bar(i===5?t('Duplicate rows','Filas repetidas'):metrics[i][0],[[metric(i),i<4?metric(1):count,metrics[i][1],amber]]);
   lead=(blank||[2,3,4,5].some(i=>metric(i)))?t('Check the flagged fields against the original file before using these records.','Revisa los campos señalados en el archivo original antes de usar estos registros.'):t('No structural issues were found in this sample.','No se detectaron problemas de estructura en esta muestra.');
   hint=t('Checks cover structure only. Rows may appear in more than one count.','Solo se revisa la estructura. Una fila puede figurar en varios conteos.');
   headers=[t('Check','Revisión'),t('Count','Cantidad')];details=metrics.slice(2);
 }else if(n){
   const rates=details.filter(r=>val(r[2])>0),label=mode==='monthly'?t('On-time rates','Entregas a tiempo'):mode==='survey'?t('Responses meeting the criterion','Respuestas que cumplen el criterio'):t('Percentage by measure','Porcentaje por indicador');
   const sorted=rates.slice().sort((a,b)=>val(b[1])/val(b[2])-val(a[1])/val(a[2]));
   const high=sorted[0],low=sorted[sorted.length-1];
   headline=[cell(t('Highest rate','Porcentaje más alto'),high?high[3]:'—'),cell(t('Lowest rate','Porcentaje más bajo'),low?low[3]:'—'),cell(t('Rates available','Porcentajes calculados'),rates.length+' / '+n)];
   if(high){
     pie=[val(high[1]),val(high[2]),t('highest rate','valor más alto')];
     lead=t(short(high[0],55)+' recorded '+high[1]+' of '+high[2]+' ('+high[3]+').',short(high[0],55)+' registró '+high[1]+' de '+high[2]+' ('+high[3]+').');
   }else lead=t('Enter a nonzero total to calculate a percentage.','Ingresa un total mayor que cero para calcular un porcentaje.');
   heading=label;
   for(const r of shown)bar(r[0],[[val(r[1]),val(r[2]),val(r[2])?r[3]:'—',teal]]);
   hint=t('Each row uses its own total. A zero total has no percentage.','Cada fila usa su propio total. No se calcula un porcentaje con un total de cero.');
 }else{
   lead=t('No valid entries yet. Check the required fields and calculate again.','Aún no hay filas válidas. Revisa los campos requeridos y vuelve a calcular.');
 }
 if(warning)paper.append(block('warning',warning));
 if(headline.length){
   for(const [key,value] of headline){
     const box=block('kpi');
     box.append(block('key',key),block(value.length>12?'big compact':value.length>8?'big mid':'big',value));
     summary.append(box);
   }
   paper.append(summary);
 }
 if(lead){
   const key=block('brief');
   key.append(span('caption',t('Key finding','Hallazgo clave')),span('lead',lead));paper.append(key);
 }
 if(heading){
   const group=block('group'),headingRow=block('heading');
   headingRow.append(block('subtitle',heading));
   if(key1){
     const legend=block('legend'); legend.append(span('k1',key1),span('k2',key2));headingRow.append(legend);
   }
   group.append(headingRow);
   if(pie&&pie[1]>0){
     const [a,b,caption]=pie;
     const dial=block('dial'),ring=block('ring'),s=svg('svg',{viewBox:'0 0 120 120','aria-hidden':'true'});
     const base={cx:60,cy:60,r:51,fill:'none','stroke-width':11,pathLength:100};
     s.append(svg('circle',{...base,stroke:light}));
     if(a>0)s.append(svg('circle',{...base,stroke:teal,transform:'rotate(-90 60 60)','stroke-dasharray':String(100*a/b)+' 100'}));
     ring.append(s,span('percent',pct(a,b)));dial.append(ring,block('dialkey',caption));chart.append(dial);
   }else chart.classList.add('pr-nodial');
   if(!project&&!csv&&n>5)bars.append(block('limit',t('First 5 of '+n+' rows','Primeras 5 de '+n+' filas')));
   chart.append(bars);group.append(chart);paper.append(group);
 }
 if(action){const focus=block('brief next');focus.append(span('caption',t('Next step','Próximo paso')),span('lead',action));paper.append(focus)}
 if(details.length){
   const table=node('table','table'),head=table.createTHead().insertRow(),body=table.createTBody();
   const caption=table.createCaption();caption.textContent=csv?t('Structural checks','Revisión de estructura'):t('Detailed results','Resultados detallados');
   headers.forEach(h=>{const th=node('th','col',h);th.scope='col';head.append(th)});
   for(const data of details){
     const row=body.insertRow();
     data.forEach((v,i)=>{
       const td=node(i?'td':'th','value');
       if(!i)td.scope='row';
       const tv=span('text',v===''?'—':v);
       if(i){const label=span('field',headers[i]);label.setAttribute('aria-hidden','true');td.append(label)}
       if((goal&&i===4)||(project&&i===3&&v))tv.classList.add(goal&&val(data[3])>=0?'pr-success':'pr-alert');
       if(business&&i===3)tv.classList.add(val(v)<0?'pr-loss':'pr-gain');
       td.append(tv);row.append(td);
     })
   }
   paper.append(table);
 }
 const footer=block('footer'),checks=node('dl','quality');
 for(const [key,value] of metrics.slice(0,2)){
   const group=block('total');group.append(node('dt','name',key),node('dd','count',value));checks.append(group);
 }
 footer.append(checks);if(hint)footer.append(block('hint',hint));
 paper.append(footer);root.replaceChildren(paper);
}

  function report(){
    const {mode,rows,names,date}=model,n=rows.length;
    const stats=[[t('Valid rows','Filas válidas'),n],[t('Incomplete or invalid rows','Filas incompletas o no válidas'),0]];
    let title,columns,details;
    // This display follows the downloaded report's two-column summary and detail table.
    if(mode==='business'){
      title=t('Small business performance','Resultados del negocio');
      const cents=rows.map(r=>r.map(x=>Math.round(Number(x)*100)));
      const revenue=cents.reduce((a,r)=>a+r[0],0),costs=cents.reduce((a,r)=>a+r[1],0);
      stats.push([t('Revenue (chosen currency)','Ingresos (moneda elegida)'),num(revenue/100)],[t('Revenue less costs','Ingresos menos costos'),num((revenue-costs)/100)]);
      columns=[t('Period','Periodo'),t('Revenue','Ingresos'),t('Costs','Costos'),t('Revenue less costs','Ingresos menos costos')];
      details=cents.map(([r,c],i)=>[names[i],num(r/100),num(c/100),num((r-c)/100)]);
    }else if(mode==='kpi'||mode==='grant'){
      const grant=mode==='grant';
      title=grant?t('Grant outcome tracker','Resultados de la subvención'):t('KPI target dashboard','Indicadores y metas');
      const hit=rows.filter(([a,b])=>Number(a)>=Number(b)).length;
      stats.push([t('At or above target','Meta alcanzada o superada'),hit],[t('Below target','Por debajo de la meta'),n-hit]);
      columns=[grant?t('Outcome / measure','Resultado / indicador'):t('Measure','Indicador'),t('Actual','Resultado'),t('Target','Meta'),t('Difference','Diferencia'),t('Status','Estado')];
      details=rows.map(([a,b],i)=>[names[i],num(+a),num(+b),num((Math.round(+a*1e6)-Math.round(+b*1e6))/1e6),+a>=+b?t('Met','Cumplida'):t('Below target','Por debajo de la meta')]);
    }else if(mode==='project'){
      title=t('Project and deadline tracker','Proyectos y plazos');
      const overdue=([d,s])=>s!=='done'&&d<date;
      stats.push([t('Completed','Completadas'),rows.filter(([,s])=>s==='done').length],[t('Overdue as of ','Vencidas al ')+date,rows.filter(overdue).length]);
      columns=[t('Task','Tarea'),t('Due date','Vencimiento'),t('Status','Estado'),t('Deadline check','Control del plazo')];
      const state={open:t('Open','Pendiente'),progress:t('In progress','En proceso'),done:t('Done','Terminada')};
      details=rows.map((row,i)=>[names[i],row[0],state[row[1]],overdue(row)?t('Overdue','Vencida'):'']);
    }else if(mode==='csv'){
      title=t('CSV structure check','Revisión de estructura CSV');
      const missing=rows.filter(([,x])=>x==='missing').length;
      const blanks=missing+rows.filter(([,x])=>x==='blank').length;
      stats.length=0;
      stats.push([t('Data rows','Filas de datos'),n],[t('Header columns','Columnas de encabezado'),3],
        [t('Blank header names','Encabezados vacíos'),0],[t('Repeated header names','Encabezados repetidos'),0],
        [t('Rows with wrong column count','Filas con columnas faltantes o de más'),missing],
        [t('Exact duplicate rows (beyond first)','Filas repetidas sin contar la primera'),n-new Set(rows.map(r=>r.join(','))).size],
        [t('Blank or missing expected cells','Celdas vacías o faltantes'),blanks+'/'+(3*n)]);
    }else{
      const zero=rows.filter(([,b])=>+b===0).length;
      stats.push([t('Rows with a defined rate','Filas con porcentaje definido'),n-zero],[t('Rows with zero denominator','Filas con denominador cero'),zero]);
      if(mode==='survey'){
        title=t('Survey response summary','Resultados de encuesta');
        columns=[t('Question / subgroup','Pregunta / grupo'),t('Criterion count','Respuestas que cumplen el criterio'),t('Valid responses','Respuestas válidas'),t('Percent','Porcentaje')];
      }else if(mode==='monthly'){
        title=t('Monthly reporting tracker','Informes mensuales');
        columns=[t('Reporting unit / period','Unidad / periodo'),t('On time','A tiempo'),t('Due','Previstos'),t('On-time rate','Entregas a tiempo')];
      }else{
        title=t('Simple percentage calculator','Calculadora de porcentajes');
        columns=[t('Measure','Indicador'),t('Numerator','Numerador'),t('Denominator','Denominador'),t('Percentage','Porcentaje')];
      }
      details=rows.map(([a,b],i)=>[names[i],num(+a),num(+b),+b===0?t('Not available','Sin tasa'):rate.format(100*Number(a)/Number(b))+'%']);
    }
    paper.classList.add('pr-frame');
    paintReport(paper,{mode,lang:model.lang,title,metrics:stats,headers:columns||[],details:details||[]});
  }
  function refresh(){
    const open=expanded&&!model.invalid;
    trigger.disabled=model.invalid;
    trigger.textContent=open?t('Hide print preview','Ocultar vista de impresión'):t('Preview printed report','Ver informe impreso');
    trigger.setAttribute('aria-expanded',String(open));
    panel.hidden=!open;
    panel.setAttribute('aria-label',t('Print preview with sample data','Vista de impresión con datos de ejemplo'));
    hint.textContent=model.invalid?t('Correct the highlighted fields first.','Corrige los campos marcados primero.'):t('See how your sample would look on paper.','Mira cómo se vería tu ejemplo en papel.');
    if(!open){paper.replaceChildren();return}
    label.replaceChildren(el('span','',t('Print preview','Vista de impresión')),el('strong','',model.metric+' · '+model.summary));
    foot.textContent=t('Sample only. The download lets you print the full report in English or Spanish.','Vista de ejemplo. Con la descarga puedes imprimir el informe completo en español o inglés.');
    report();
  }
  trigger.addEventListener('click',()=>{
    expanded=!expanded;
    refresh();
    if(expanded)strip.scrollIntoView({block:'start',behavior:'instant'});
  });
  document.addEventListener('pm-demo-update',event=>{
    model=event.detail;
    if(!demo.contains(strip))demo.append(strip,panel);
    refresh();
  });
})();
