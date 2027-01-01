/* A self-contained practice shift. Only fictional items enter this example. */
(() => {
  const card = document.getElementById('kit-preview');
  if (!card) return;
  const items = [
    ['RD-07','Radio','Radio','<rect x="5" y="6" width="14" height="16" rx="2"/><path d="M8 6V2m4 4V4m-4 6h8M8 14h8m-8 4h1m3 0h1"/>'],
    ['DR-14','Cordless drill','Taladro','<path d="M3 5h11l3 2v5H9l-2 6h3v3H2v-3h1l2-6H3zm14 3h3v3h-3m3-2h3M8 8h4"/>'],
    ['LS-08','Laser level','Nivel láser','<rect x="3" y="4" width="16" height="16" rx="3"/><path d="M3 16h16M8 4v12M12 9h10m-8-3v6M6 20v2m10-2v2"/>']
  ];
  const text = (en,es) => document.documentElement.lang.startsWith('es') ? es : en;
  const svg = content => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+content+'</svg>';
  const reset = svg('<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/>');
  let out, selected, stage, issued;
  function start(){
    out = new Set(); selected = new Set([0,1,2]); stage = 'issue';issued = 0;
  }
  function action(){
    const n=selected.size, b=card.querySelector('.kp-next');
    b.disabled = !n && stage !== 'done';
    b.textContent = stage==='done'?text('Try again','Volver a probar'):
      stage==='issue' ? (!n?text('Select gear','Elige equipo'):text('Lend '+n+(n===1?' item':' items')+' to T-04','Prestar '+n+(n===1?' artículo':' artículos')+' a T-04')) :
      !n?text('Select returned items','Marca lo que volvió'):text('Return '+n+' · '+(out.size-n)+' still out','Devolver '+n+((out.size-n)===1?' · Queda ':' · Quedan ')+(out.size-n));
  }
  function render(){
    const issue = stage==='issue',done=stage==='done';
    const title = issue?text('Check out a kit','Presta un conjunto'):done?text('All items returned','Todo devuelto'):
      stage==='review'?text(out.size+' still out with T-04','T-04 aún tiene '+out.size):text('What came back?','¿Qué se devolvió?');
    const tip = issue?text('Choose what goes out together.','Elige qué artículos se prestan juntos.'):
      done?text('T-04 returned '+issued+' of '+issued+'.','T-04 devolvió '+issued+' de '+issued+'.'):
      text('Due today. Mark only what came back.','Devolución hoy. Marca solo lo que volvió.');
    const rows = items.map(([id,en,es,art],i)=>{
      const locked=!issue&&!out.has(i);
      const name=text(en,es);
      const state=locked?(issuedItems.has(i)?text('Returned','Devuelto'):text('In stock','En stock')):issue?id:id+' · T-04';
      return '<label class="kp-item'+(locked?' kp-locked':'')+'"><span class="kp-icon">'+svg(art)+'</span><span class="kp-name">'+name+'</span>'+
        '<span class="kp-state">'+state+'</span>'+(locked?'<span class="kp-mark" aria-hidden="true">✓</span>':'<input type="checkbox" value="'+i+'"'+(selected.has(i)?' checked':'')+'>')+'</label>';
    }).join('');
    card.innerHTML='<div class="kp-top"><span>'+text('Try it · Team','Demo · Grupo')+' T-04</span><button type="button" class="kp-reset" aria-label="'+text('Reset kit demo','Reiniciar demo del conjunto')+'">'+reset+'</button></div>'+
      '<h2 tabindex="-1" id="kp-title">'+title+'</h2><div class="kp-tip" id="kp-tip">'+tip+'</div><div class="kp-list" role="group" aria-labelledby="kp-title" aria-describedby="kp-tip">'+rows+'</div><button type="button" class="kp-next"></button>';
    action();
  }
  let issuedItems = new Set();
  card.addEventListener('change', e=>{
    if(!e.target.matches('input')) return;
    if(e.target.checked)selected.add(Number(e.target.value));else selected.delete(Number(e.target.value));
    action();
  });
  card.addEventListener('click',e=>{
    const button = e.target.closest('button');if(!button||button.disabled)return;
    if(button.classList.contains('kp-reset')||stage==='done'){start();issuedItems.clear()}
    else if(stage==='issue'){
      out=new Set(selected);issuedItems=new Set(out);issued=out.size;stage='return';selected.clear();
    }else{
      for(const i of selected)out.delete(i);
      selected.clear();stage=out.size?'review':'done';
    }
    render();card.querySelector('h2').focus({preventScroll:true});
  });
  new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']});
  start();render();card.hidden=false;
})();
