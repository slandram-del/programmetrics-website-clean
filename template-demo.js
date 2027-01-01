(() => {
  'use strict';
  const root = document.getElementById('template-demo');
  const fallback = document.getElementById('demo-fallback');
  if (!root || !fallback) return;

  // Only fictional demo rows are editable. Each mode keeps its own changes while the page is open.
  const months = [['January','Enero'], ['February','Febrero']];
  const targets = [['Actual','Resultado'], ['Target','Meta']];
  const samples = {
    kpi: {
      title:['KPI target dashboard','Indicadores y metas'],
      hint:['Change an actual or a target. Each measure meets its goal at or above its target.','Cambia un resultado o una meta. Cada indicador cumple si alcanza o supera su meta.'],
      names:[['Reports received','Informes recibidos'], ['Sessions delivered','Sesiones impartidas'], ['Tasks completed','Tareas completadas']],
      fields:targets, digits:6, rows:[[18,20],[24,20],[36,40]],
      action:['Try 20 reports','Probar con 20 informes'], change:[[0,0,20]]
    },
    monthly: {
      title:['Monthly reporting tracker','Informes mensuales'],
      hint:['Change the counts to compare on-time rates for each month.','Cambia las cantidades para comparar el porcentaje de entregas a tiempo de cada mes.'],
      names:months, fields:[['On time','A tiempo'],['Reports due','Informes previstos']],
      rows:[[18,20],[21,24]], focus:1,
      action:['Try 23 on time in February','Probar con 23 a tiempo en febrero'], change:[[1,0,23]]
    },
    survey: {
      title:['Survey response summary','Resultados de encuesta'],
      hint:['Change the positive and valid responses for each question. The two groups may overlap.','Cambia las respuestas positivas y las válidas de cada pregunta. Una persona puede estar en ambos grupos.'],
      names:[['Service satisfaction','Satisfacción con el servicio'],['Would recommend','Recomendarían el servicio']],
      fields:[['Positive','Positivas'],['Valid responses','Respuestas válidas']],
      rows:[[42,50],[38,48]], focus:0,
      action:['Try 45 satisfied','Probar con 45 personas satisfechas'], change:[[0,0,45]]
    },
    business: {
      title:['Small business performance','Resultados del negocio'],
      hint:['Change revenue or costs. Use one currency for both months.','Cambia los ingresos o los costos. Usa la misma moneda para ambos meses.'],
      names:months, fields:[['Revenue','Ingresos'],['Costs','Costos']], digits:2,
      rows:[[4200,2600],[4600,2800]],
      action:['Try February costs of 2,200','Probar costos de 2,200 en febrero'], change:[[1,1,2200]]
    },
    grant: {
      title:['Grant outcome tracker','Resultados de la subvención'],
      hint:['Adjust the results or targets. Participants and workshops are checked separately.','Ajusta los resultados o las metas. Los participantes y los talleres se evalúan por separado.'],
      names:[['Participants served','Participantes atendidos'],['Workshops delivered','Talleres impartidos']],
      fields:targets, digits:6, rows:[[72,80],[12,10]],
      action:['Try 80 participants','Probar con 80 participantes'], change:[[0,0,80]]
    },
    project: {
      title:['Project and deadline tracker','Proyectos y plazos'],
      hint:['Change a date or status. An unfinished task is overdue only after its due date.','Cambia una fecha o un estado. Una tarea sin terminar se vence al pasar la fecha límite.'],
      names:[['Review draft','Revisar borrador'],['Submit summary','Entregar resumen'],['Confirm next period','Confirmar el siguiente periodo']],
      fields:[['Due date','Fecha límite'],['Status','Estado']],
      rows:[['2026-12-15','done'],['2026-12-29','progress'],['2027-01-15','open']],
      action:['Mark summary done','Marcar resumen como terminado'], change:[[1,1,'done']]
    },
    csv: {
      title:['CSV structure check','Revisión de estructura CSV'],
      hint:['Each January row has three columns. Change the unit or count to spot gaps or duplicates.','Cada fila de enero tiene tres columnas. Cambia la unidad o la cantidad para detectar faltantes o duplicados.'],
      names:[1,2,3,4].map(n=>['Row '+n+' · Jan','Fila '+n+' · Ene']),
      fields:[['Unit','Unidad'],['Count','Cantidad']],
      rows:[['A','12'],['B','blank'],['A','12'],['C','missing']],
      action:['Fix the sample rows','Corregir las filas de ejemplo'], change:[[1,1,'18'],[2,0,'D'],[3,1,'24']]
    },
    rate: {
      title:['Simple percentage calculator','Calculadora de porcentajes'],
      hint:['Change the counts. Each part is divided by its own total.','Cambia las cantidades. Cada parte se divide entre su propio total.'],
      names:[['Reports on time','Informes a tiempo'],['Complete records','Registros completos']],
      fields:[['Part','Parte'],['Total','Total']],
      rows:[[18,20],[42,50]], focus:0,
      action:['Try 19 on time','Probar con 19 a tiempo'], change:[[0,0,19]]
    }
  };
  const toolkit = root.dataset.tool === 'complete-toolkit';
  let mode = toolkit ? 'kpi' : root.dataset.tool;
  if (!Object.hasOwn(samples,mode)) return;
  const fresh = id => ({rows:samples[id].rows.map(row=>row.map(String)), date:'2026-12-30'});
  const states = new Map();
  let state, inputs, asof;
  const es = () => window.PMLang?.lang === 'es';
  const t = (en,mx) => es() ? mx : en;
  const local = pair => pair[es() ? 1 : 0];
  const numbers = new Intl.NumberFormat('en-US',{maximumFractionDigits:6});
  const percent = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const fmt = n => numbers.format(n);
  const of = (a,b) => a+t(' of ',' de ')+b;

  function node(tag,cls,text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  const head=node('div','td-head'), title=node('h2'), intro=node('p','td-intro');
  const body=node('div','td-body'), editor=node('div','td-editor'), rows=node('div','td-rows');
  const actions=node('div','td-actions'), scenario=node('button'), reset=node('button');
  const result=node('div','td-result'), modeLabel=node('span'), picker=node('select');
  title.id='td-title';
  root.setAttribute('aria-labelledby',title.id);
  head.append(title);
  if (toolkit) {
    picker.id='td-mode';
    picker.autocomplete='off';
    const label=node('label','td-mode');
    label.append(modeLabel,picker);
    head.append(label);
    picker.addEventListener('change',()=>{mode=picker.value; render()});
  }
  scenario.id='td-try';
  reset.id='td-reset';
  scenario.type=reset.type='button';
  actions.append(scenario,reset);
  result.setAttribute('role','status');
  result.setAttribute('aria-atomic','true');
  body.append(editor,result);
  root.replaceChildren(head,intro,body);

  function field(i,j) {
    const s=samples[mode];
    const date=i<0 || (mode==='project' && j===0);
    const choice=mode==='csv' || (!date && mode==='project');
    const label=node('label',i<0?'td-asof':'td-field');
    const control=node(choice?'select':'input');
    control.id=i<0?'td-asof':'td-'+i+'-'+j;
    control.autocomplete='off';
    const caption=node('span','',i<0?t('As of','Fecha de corte'):local(s.fields[j]));
    caption.id=control.id+'-label';
    control.setAttribute('aria-labelledby',(i<0?'':'td-row-'+i+' ')+caption.id);
    if (choice) {
      const choices = mode==='project'
        ? [['open',t('Open','Pendiente')],['progress',t('In progress','En proceso')],['done',t('Done','Terminada')]]
        : j===0 ? ['A','B','C','D'].map(x=>[x,x])
        : [['12','12'],['18','18'],['24','24'],['blank',t('Blank','En blanco')],['missing',t('No column','Sin columna')]];
      for (const [val,name] of choices) control.add(new Option(name,val));
    } else if (date) {
      control.type='date';
      control.min='0001-01-01';
      control.max='9999-12-31';
    } else {
      control.type='text';
      control.inputMode=s.digits?'decimal':'numeric';
      control.spellcheck=false;
    }
    control.value=i<0?state.date:state.rows[i][j];
    control.addEventListener(choice?'change':'input',()=>{
      if(i<0) state.date=control.value;
      else state.rows[i][j]=control.value;
      update();
    });
    label.append(caption,control);
    return {label,control};
  }

  function render() {
    const s=samples[mode];
    if(!states.has(mode)) states.set(mode,fresh(mode));
    state=states.get(mode);
    title.textContent=t('Try the demo','Prueba la demo');
    if(toolkit) {
      modeLabel.textContent=t('Tool','Herramienta');
      picker.replaceChildren(...Object.entries(samples).map(([id,x])=>new Option(local(x.title),id)));
      picker.value=mode;
    }
    intro.textContent=local(s.hint);
    scenario.textContent=local(s.action);
    reset.textContent=t('Reset','Restablecer');
    asof=mode==='project'?field(-1,0):null;
    rows.replaceChildren();
    inputs=s.names.map((name,i)=>{
      const row=node('div','td-row'), heading=node('strong','td-name',local(name));
      heading.id='td-row-'+i;
      const pair=[field(i,0),field(i,1)];
      row.append(heading,pair[0].label,pair[1].label);
      rows.append(row);
      return pair.map(x=>x.control);
    });
    editor.replaceChildren(...(asof?[asof.label]:[]),rows,actions);
    update();
  }

  function show(label,main,metrics,note,invalid=false) {
    const value=node('strong','',main), bars=node('div','td-bars');
    value.id='td-main';
    for (const [name,reading,ratio] of metrics) {
      const bar=node('div','td-bar'), line=node('div','td-line');
      line.append(node('span','',name),node('strong','',reading));
      bar.append(line);
      if(ratio!==null) {
        const track=node('progress');
        track.max=100;
        track.value=Math.max(0,Math.min(100,100*ratio));
        track.setAttribute('aria-hidden','true');
        bar.append(track);
      }
      bars.append(bar);
    }
    const tip=node('p',invalid?'td-note td-error':'td-note',note);
    tip.id='td-note';
    result.replaceChildren(node('div','td-label',label),value,bars,tip);
  }

  // Compare fixed-point integers, so cent differences and target ties are exact.
  // The demo cap also keeps every intermediate integer within the safe range.
  function parseValue(raw,places) {
    const text=raw.trim();
    if(!/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(text)) return null;
    const [whole,fraction='']=text.split('.');
    const unit=10**places;
    if(/[1-9]/.test(fraction.slice(places))) return null;
    const scaled=Number(whole)*unit+Number(fraction.slice(0,places).padEnd(places,'0'));
    return scaled<=1000000*unit?scaled:null;
  }
  function update() {
    const s=samples[mode], places=s.digits||0, scale=10**places;
    const names=s.names.map(local);
    let error='';
    function mark(control,message) {
      control.setAttribute('aria-invalid','true');
      control.setAttribute('aria-describedby','td-note');
      if(!error)error=message;
    }
    for(const input of editor.querySelectorAll('input,select')) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
    if(mode==='project') {
      for(const date of [asof.control,...inputs.map(row=>row[0])]){
        if(!date.value || !date.validity.valid || !/^\d{4}-\d{2}-\d{2}$/.test(date.value))
          mark(date,t('Enter a valid date in each highlighted field.','Escribe una fecha válida en cada campo marcado.'));
      }
    }
    const numerical = mode!=='csv' && mode!=='project';
    const values=state.rows.map((row,i)=>{
      if(!numerical)return row;
      const pair=row.map((v,j)=>{
        const n=parseValue(v,places);
        if(n===null)mark(inputs[i][j],places
          ? t('Use 0 to 1000000, with a decimal point and up to '+places+' decimals.','Usa de 0 a 1000000, con punto y hasta '+places+' decimales.')
          : t('Enter whole numbers from 0 to 1000000, without commas.','Escribe números enteros de 0 a 1000000, sin comas.'));
        return n;
      });
      if(!places && !pair.includes(null) && pair[0]>pair[1]){
        mark(inputs[i][0],t('The first count cannot exceed the total in that row.','La primera cantidad no puede superar el total de esa fila.'));
      }
      return pair;
    });
    if(error) return show(t('Check the marked fields','Revisa los campos marcados'),'—',[],error,true);

    const n=values.length;
    if(mode==='business') {
      const revenue=values[0][0]+values[1][0], costs=values[0][1]+values[1][1];
      const top=Math.max(revenue,costs,1);
      const byMonth=values.map(([a,b],i)=>names[i]+' '+fmt((a-b)/scale));
      return show(t('Revenue less costs','Ingresos menos costos'),fmt((revenue-costs)/scale),[
        [t('Revenue','Ingresos'),fmt(revenue/scale),revenue/top],
        [t('Costs','Costos'),fmt(costs/scale),costs/top]
      ],t('After costs · ','Después de costos · ')+byMonth.join(' · '));
    }
    if(mode==='kpi' || mode==='grant') {
      const hit=values.filter(([actual,target])=>actual>=target).length;
      const bars=values.map(([actual,target],i)=>{
        const gap=actual-target;
        const text=gap===0?t('Met','Cumplida'):gap>0?'+'+fmt(gap/scale):'−'+fmt(-gap/scale);
        return [names[i],text,target?actual/target:1];
      });
      const first=values.findIndex(([a,b])=>a<b);
      const gap=first<0?0:(values[first][1]-values[first][0])/scale;
      const note=first<0?t('Every measure meets or exceeds its target.','Todos los indicadores alcanzan o superan su meta.'):
        t('To meet the target for “'+names[first]+'”, add ','Para alcanzar la meta de «'+names[first]+'», '+(gap===1?'falta ':'faltan '))+fmt(gap)+'.';
      return show(t('Targets met','Metas cumplidas'),of(hit,n),bars,note);
    }
    if(mode==='project') {
      const done=values.filter(([,status])=>status==='done').length;
      const late=values.map(([due,status],i)=>status!=='done'&&due<state.date?names[i]:null).filter(Boolean);
      const upcoming=n-done-late.length;
      return show(t('Overdue tasks','Tareas vencidas'),of(late.length,n),[
        [t('Completed','Terminadas'),String(done),done/n],
        [t('Open, within deadline','Pendientes en plazo'),String(upcoming),upcoming/n],
        [t('Overdue','Vencidas'),String(late.length),late.length/n]
      ],late.length?t('Past due · ','Fuera de plazo · ')+late.join(' · '):t('No unfinished task is past its deadline.','Ninguna tarea pendiente está fuera de plazo.'));
    }
    if(mode==='csv') {
      const missing=values.filter(([,v])=>v==='missing').length;
      const blanks=missing+values.filter(([,v])=>v==='blank').length;
      const duplicates=n-new Set(values.map(row=>row.join(','))).size;
      return show(t('Blank cells','Celdas en blanco'),of(blanks,n*3),[
        [t('Filled cells','Celdas con datos'),of(n*3-blanks,n*3),1-blanks/(n*3)],
        [t('Short rows','Filas incompletas'),of(missing,n),missing/n],
        [t('Duplicate rows','Filas duplicadas'),of(duplicates,n),duplicates/n]
      ],t('A missing column counts as blank. The first copy of a row is excluded from the duplicate count.','Una columna faltante cuenta como celda vacía. Solo las repeticiones de una fila cuentan como duplicados.'));
    }
    const rates=values.map(([part,total])=>total===0?null:100*part/total);
    const reading=v=>v===null?t('Not available','Sin tasa'):percent.format(v)+'%';
    const bars=rates.map((v,i)=>[names[i],reading(v),v===null?null:v/100]);
    const i=s.focus, other=1-i;
    let note;
    if(rates.includes(null))note=t('A total of zero has no defined percentage.','No se puede calcular un porcentaje cuando el total es cero.');
    else {
      const delta=rates[i]-rates[other];
      const gap=percent.format(Math.abs(delta));
      if(delta===0)note=t('Both percentages are equal.','Ambos porcentajes son iguales.');
      else if(gap==='0')note=t('The difference is less than 0.01 percentage point.','La diferencia es menor a 0.01 puntos porcentuales.');
      else note=t(gap+(gap==='1'?' percentage point ':' percentage points ')+(delta>0?'above':'below')+' “'+names[other]+'”.',
        gap+(gap==='1'?' punto porcentual ':' puntos porcentuales ')+(delta>0?'por encima':'por debajo')+' de «'+names[other]+'».');
    }
    const metric=mode==='monthly'?t('February on-time rate','Entregas a tiempo en febrero'):names[i];
    return show(metric,reading(rates[i]),bars,note);
  }

  scenario.addEventListener('click',()=>{
    const edits=samples[mode].change;
    if(mode==='csv')state=fresh(mode);
    for(const [i,j,value] of edits) state.rows[i][j]=String(value);
    states.set(mode,state);
    render();
    scenario.focus({preventScroll:true});
  });
  reset.addEventListener('click',()=>{
    states.set(mode,fresh(mode));
    render();
    reset.focus({preventScroll:true});
  });
  window.addEventListener('pm-language-change',render);
  render();
  fallback.hidden=true;
  root.hidden=false;
})();
