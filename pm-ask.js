// All visitor input stays in page memory. Render user content as text only.
(() => {
  'use strict';
  const el = key => document.getElementById('ask-'+key);
  const panel = document.getElementById('ask');
  const launcher = document.querySelector('.snapshot .ask-open');
  const links = [...document.querySelectorAll('a[href="#ask"]')];
  if (!panel?.showModal || !globalThis.PMSeries || !globalThis.PMAnalysis || !globalThis.PMIntent) return;
  const node = (tag,text,cls) => {
    const element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const source=el('source'), chat=el('chat'), editor=el('editor'), log=el('log');
  const scroll=el('scroll'), question=el('question'), rows=el('rows');
  let data, opener, activeSample, previous, raw='';
  const sampleIndex = () => Number(document.querySelector('input[name="snapshot"]:checked').value);
  const t=s=>PMLang.t(s), es=()=>PMLang.lang==='es';
  const label = () => (data.example ? t('Fictional example')+' · ' : '') + data.name;
  const format = value => (es()?PMAnalysisEs:PMAnalysis).fmt(value,data.unit);

  function draw() {
    const chart=el('plot'), body=rows.querySelector('tbody');
    chart.replaceChildren();
    body.replaceChildren();
    rows.open=false;
    rows.querySelector('summary').textContent = (es()?'Ver ':'View ')+data.rows.length+(es()?' filas':' rows')+(data.target===null?'':' · '+t('Target')+' '+(data.lower?'≤ ':'≥ ')+format(data.target));
    const values=data.rows.map(r=>r.value).filter(v=>v!==null);
    const min=Math.min(...values,0),max=Math.max(...values,0);
    const range=max-min || 1;
    const small=data.rows.length<=6 && data.rows.every(r=>r.label.length<=5 && format(r.value).length<=6);
    chart.classList.toggle('compact',!small);
    chart.style.setProperty('--baseline',(-min/range*100)+'%');
    for(const row of data.rows){
      const tr=node('tr'), heading=node('th',row.label);
      heading.scope='row';
      tr.append(heading,node('td',format(row.value)));
      body.append(tr);
      const bar=node('div'), area=node('span'), block=node('i');
      if(row.value!==null) {
        block.style.bottom=((Math.min(row.value,0)-min)/range*100)+'%';
        block.style.height=(Math.abs(row.value)/range*100)+'%';
        if(row.value<0) block.className='negative';
        area.append(block);
      } else area.className='gap';
      bar.append(area);
      if(small) {
        bar.prepend(node('b',format(row.value)));
        bar.append(node('small',row.label));
      }
      chart.append(bar);
    }
  }

  function suggestions(intent) {
    const all = [
      ['change','What changed?'], ['unusual','What stands out?'],
      [data.target===null?'average':'target',data.target===null?'Average?':'Met target?'],
      ['overview','Board update'],['trend','Trend?'],['quality','Any gaps?'],['highest','Highest?'],['median','Median?']
    ];
    const choices=all.filter(([id])=>intent==='overview' ? id!=='change' : id!==intent);
    const prompts=el('chips');
    prompts.replaceChildren();
    for (const [id,text] of choices.slice(0,3)) {
      const chip=node('button',t(text));
      chip.type='button';
      chip.addEventListener('click',()=>respond(t(id==='target'?'Did we meet the target?':text)));
      prompts.append(chip);
    }
  }

  function report(result, prompt, box) {
    const lines=[label(),prompt,result.title,result.detail,result.note,result.math].filter(Boolean);
    const tools=node('div',undefined,'ask-tools');
    const copy=node('button',t('Copy')), print=node('button',t('Print'));
    copy.addEventListener('click',async()=>{
      try{
        await navigator.clipboard.writeText(lines.join('\n'));
        if(copy.isConnected) copy.textContent=t('Copied');
      } catch {
        const area=node('textarea');
        area.value=lines.join('\n');
        area.readOnly=true;
        area.setAttribute('aria-label','Select and copy this answer');
        box.append(area);
        area.focus();
        area.select();
        copy.textContent='Select text to copy';
        copy.disabled=true;
      }
    });
    print.addEventListener('click',()=>{
      const sheet=el('print');
      sheet.replaceChildren(node('h2','ProgramMetrics.io'),node('h3',lines[0]),...lines.slice(1).map(line=>node('p',line)));
      document.body.classList.add('printing-answer');
      window.print();
    });
    tools.append(copy,print);
    box.append(tools);
  }
  function clearPrint(){
    document.body.classList.remove('printing-answer');
    el('print').replaceChildren();
  }
  window.addEventListener('afterprint',clearPrint);

  function respond(text,initial=false) {
    const prompt=text.trim();
    if(!prompt){question.focus();return;}
    const explain = previous?.math && (es()? /^(?:explícame eso|explicame eso|explica eso|ver el cálculo|cómo lo calculaste)[?!.]*$/i.test(prompt): /^(?:explain (?:it|that|this)|what does (?:it|that|this) mean|show (?:me )?(?:the )?math|how did you (?:calculate|get) (?:it|that|this))[?!.]*$/i.test(prompt));
    const result=explain ? {title:previous.title, detail:previous.math, note:previous.note,intent:previous.intent} : es()?PMAnalysisEs.answer(data,prompt):PMAnalysis.answer(data,data.example && /^what changed (in )?(june|jun|this month)\??$/i.test(prompt)?'Compare May and June':prompt);
    if(!explain) previous=result;
    const turn=node('div',undefined,'ask-turn');
    if(!initial) turn.append(node('p',prompt,'ask-prompt'));
    const box=node('div',undefined,'ask-answer');
    box.append(node('span',initial?t('At a glance'):label(),'ask-eyebrow'),node('h3',result.title),node('p',result.detail));
    if(result.note) box.append(node('p',result.note,'ask-note'));
    if(result.math){
      const calc=node('details');
      calc.append(node('summary',t('Show the math')),node('p',result.math));
      box.append(calc);
      report(result,initial?t('Overview'):prompt,box);
    }
    turn.append(box);
    log.append(turn);
    while(log.children.length>20) log.firstElementChild.remove();
    question.value='';
    suggestions(result.intent);
    if(initial){scroll.scrollTop=0;return;}
    if(matchMedia('(pointer:coarse)').matches) question.blur();
    else question.focus({preventScroll:true});
    turn.scrollIntoView({block:'start',behavior:'instant'});
  }
  function resetChat(){
    clearPrint();
    log.replaceChildren();
    respond(t('Overview'),true);
  }
  function display(next) {
    data=next;
    launcher.querySelector('span').textContent=t(data.example?'Ask a follow-up':'Resume my data chat');
    document.querySelector('.start').textContent=t(data.example?'Try AI insights':'Resume my chat');
    source.hidden=el('sample-label').hidden=!data.example;
    el('clear').hidden=el('own').hidden=el('name').hidden=!!data.example;
    el('name').textContent=data.example?'':data.name;
    el('edit').textContent=t(data.example?'Use my data':'Edit data');
    editor.hidden=true;
    chat.hidden=false;
    draw();
    resetChat();
  }
  function clearEditor(){
    for(const id of ['values','measure','target']) el(id).value='';
    el('unit').value='number';
    el('rule').value='higher';
    el('rate-tip').hidden=true;
    el('error').hidden=true;
    el('error').textContent='';
  }
  function sample(index){
    activeSample=index;
    source.selectedIndex=index;
    raw='';
    clearEditor();
    const base=pmExamples[index];
    display({...base,name:t(base.name),rows:base.rows.map(r=>({...r,label:t(r.label)}))});
  }
  function edit(){
    clearEditor();
    if(!data.example) {
      el('values').value=raw;
      el('measure').value=data.name;
      el('unit').value=data.unit;
      el('target').value=data.target ?? '';
      el('rule').value=data.lower?'lower':'higher';
      el('rate-tip').hidden=data.unit!=='percent';
    }
    chat.hidden=true;
    editor.hidden=false;
    editor.scrollTop=0;
    editor.querySelector('h3').focus({preventScroll:true});
  }
  function cancel(){
    clearEditor();
    editor.hidden=true;
    chat.hidden=false;
    el('edit').focus();
  }
  el('edit').addEventListener('click',edit);
  el('cancel').addEventListener('click',cancel);
  el('clear').addEventListener('click',()=>{sample(sampleIndex());el('edit').focus();});
  el('unit').addEventListener('change',()=>{el('rate-tip').hidden=el('unit').value!=='percent';});
  el('apply').addEventListener('click',()=>{
    let next;
    try {
      next=PMSeries.parse(el('values').value,el('unit').value,el('target').value);
    } catch(error){
      el('error').textContent=es()?'Revisa el formato: incluye al menos dos valores numéricos, etiquetas únicas, una unidad consistente y punto decimal. Usa hasta 120 filas y NA para faltantes. ('+error.message+')':error.message;
      el('error').hidden=false;
      el('error').focus();
      return;
    }
    raw=el('values').value;
    next.name=el('measure').value.trim() || t('My measure');
    next.lower=el('rule').value==='lower';
    clearEditor();
    display(next);
    scroll.focus({preventScroll:true});
  });
  el('send').addEventListener('click',()=>respond(question.value));
  question.addEventListener('keydown',event=>{
    if(event.key==='Enter' && !event.isComposing){event.preventDefault();respond(question.value);}
  });
  el('reset').addEventListener('click',resetChat);
  el('summary').addEventListener('click',()=>respond(t('Executive summary')));
  source.addEventListener('change',()=>{
    const radio=document.getElementById('metric-'+source.selectedIndex);
    if(radio) {
      radio.checked=true;
      radio.dispatchEvent(new Event('change'));
    }
    sample(source.selectedIndex);
  });

  for(const radio of document.querySelectorAll('input[name="snapshot"]')){
    radio.addEventListener('change',()=>{if(!panel.open && data?.example) sample(sampleIndex());});
  }
  function show(trigger) {
    if(panel.open) return;
    opener=trigger;
    if(!data || (trigger===launcher && data.example && activeSample!==sampleIndex())) sample(sampleIndex());
    panel.showModal();
    if(trigger===launcher && data.example && log.childElementCount===1) respond(t('Compare May and June'));
    el('close').focus({preventScroll:true});
  }
  function close(){
    if(!editor.hidden) cancel();
    panel.close();
  }
  panel.addEventListener('cancel',event=>{
    if(!editor.hidden){event.preventDefault();cancel();}
  });
  panel.addEventListener('close',()=>{
    clearPrint();
    opener?.focus({preventScroll:true});
  });
  el('close').addEventListener('click',close);
  launcher.hidden=false;
  for (const link of links) link.hidden=false;
  launcher.addEventListener('click',()=>show(launcher));
  for (const link of links) link.addEventListener('click',event=>{
    event.preventDefault();
    show(link.closest('.pm-mobile-menu') ? document.querySelector('.pm-mobile-menu summary') : link);
  });
  function handleLink(){
    if(location.hash!=='#ask')return;
    const requested=new URLSearchParams(location.search).get('metric');
    const index=['sales','costs','satisfaction'].indexOf(requested);
    if(index<0){show(document.querySelector('.start'));return;}
    const radio=document.getElementById('metric-'+(3+index));
    radio.checked=true;
    const detail=document.querySelector('#view-'+radio.value+' .reveal');
    if(detail)detail.open=true;
    show(launcher);
  }
  window.addEventListener('hashchange',handleLink);
  window.addEventListener('pagehide',()=>{
    if(panel.open) panel.close();
    sample(sampleIndex());
  });
  window.addEventListener('pm-language-change',()=>{if(!data)return;if(!editor.hidden){if(data.example){const base=pmExamples[activeSample];data={...base,name:t(base.name),rows:base.rows.map(r=>({...r,label:t(r.label)}))};}return;}if(data.example)sample(activeSample);else display(data);});
  handleLink();
})();
