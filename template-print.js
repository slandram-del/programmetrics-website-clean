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
  const sideNote=el('p','td-scroll-note');
  function showScrollNote(){
    const wrap=paper.querySelector('.td-table-wrap');
    sideNote.hidden=!wrap||wrap.scrollWidth<=wrap.clientWidth;
  }
  if('ResizeObserver' in window)new ResizeObserver(showScrollNote).observe(paper);
  else window.addEventListener('resize',showScrollNote);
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
        columns=[t('Question / subgroup','Pregunta / grupo'),t('Criterion count','Respuestas favorables'),t('Valid responses','Respuestas válidas'),t('Percent','Porcentaje')];
      }else if(mode==='monthly'){
        title=t('Monthly reporting tracker','Informes mensuales');
        columns=[t('Reporting unit / period','Unidad / periodo'),t('On time','A tiempo'),t('Due','Previstos'),t('On-time rate','Entregas a tiempo')];
      }else{
        title=t('Simple percentage calculator','Calculadora de porcentajes');
        columns=[t('Measure','Indicador'),t('Numerator','Numerador'),t('Denominator','Denominador'),t('Percentage','Porcentaje')];
      }
      details=rows.map(([a,b],i)=>[names[i],num(+a),num(+b),+b===0?t('Not available','Sin tasa'):rate.format(100*Number(a)/Number(b))+'%']);
    }
    const grid=el('dl','td-paper-metrics');
    for(const [key,val] of stats){const item=el('div');item.append(el('dt','',key),el('dd','',val));grid.append(item)}
    paper.replaceChildren(el('h3','', 'ProgramMetrics · '+title),el('h4','',t('Results','Resultados')),grid);
    if(columns){
      const wrap=el('div','td-table-wrap'), table=el('table'), head=table.createTHead().insertRow();
      for(const txt of columns){const th=el('th','',txt);th.scope='col';head.append(th)}
      const body=table.createTBody();
      for(const row of details){
        const tr=body.insertRow();
        row.forEach((cell,i)=>{const td=el(i?'td':'th','',cell);if(!i)td.scope='row';tr.append(td)});
      }
      wrap.append(table);
      wrap.tabIndex=0;
      wrap.setAttribute('role','region');
      wrap.setAttribute('aria-label',t('Report details. Scroll sideways for all columns.','Detalles del informe. Desliza para ver todas las columnas.'));
      sideNote.textContent=t('Scroll sideways to see all columns.','Desliza la tabla para ver todas las columnas.');
      paper.append(sideNote,wrap);
      showScrollNote();
    }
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
    foot.textContent=t('Sample only. The English download lets you print the full report.','Vista de ejemplo traducida. La herramienta descargada imprime el informe completo en inglés.');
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
