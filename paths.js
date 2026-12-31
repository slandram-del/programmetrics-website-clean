(() => {
  const choices = document.getElementById("filters");
  const buttons = [...choices.querySelectorAll("button")];
  const announcements = document.getElementById("result-count");
  const sets = [...document.querySelectorAll(".result-set")];
  function choose(name, save=false) {
    const current = buttons.find(b=>b.dataset.topic===name) || buttons[0];
    for (const button of buttons) button.setAttribute('aria-pressed',String(button===current));
    for (const set of sets) set.hidden=set.id!==current.getAttribute("aria-controls");
    for (const link of document.querySelectorAll('a[href*="preview-"]')) link.search="?topic="+current.dataset.topic;
    const count = sets.find(set=>!set.hidden).children.length;
    announcements.textContent = current.textContent+' · '+count+(PMLang.lang==='es'?' ejemplos':' examples');
    if (save) {
      const url=new URL(location.href);
      url.searchParams.set("topic",current.dataset.topic);
      url.hash="examples";
      history.replaceState(null,"",url);
    }
  }
  function restore(){choose(new URL(location.href).searchParams.get("topic"))}
  restore();
  choices.hidden=false;
  for(const button of buttons)button.addEventListener("click",()=>choose(button.dataset.topic,true));
  window.addEventListener('pageshow',restore);
  window.addEventListener('pm-language-change',restore);
  document.querySelectorAll('.reveal').forEach(item=>item.addEventListener('toggle',()=>{
    const button = document.querySelector('.ask-open');
    const opened = [...document.querySelectorAll('.reveal')].some(d=>d.open && d.offsetWidth);
    button.classList.toggle('is-visible',opened);
    if(item.open && item.offsetWidth && button.getBoundingClientRect().bottom>window.innerHeight)
      button.scrollIntoView({block:'nearest'});
  }));
  for (const radio of document.querySelectorAll('input[name=snapshot]')) radio.addEventListener('change',()=>{
    document.querySelectorAll('.reveal').forEach(el=>el.open=false);
  });
  const menu=document.querySelector('.pm-mobile-menu');
  document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false});
})();
