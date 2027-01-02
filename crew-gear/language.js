'use strict';
function chooseLanguage(code) {
 const lang=code==='es'?'es':'en';
 document.documentElement.lang=lang;
 try{localStorage.setItem('pm-language',lang)}catch{}
 for(const link of document.querySelectorAll('a[data-local]')){
   const dest=new URL(link.href);dest.searchParams.set('lang',lang);link.href=dest.href;
 }
 for(const button of document.querySelectorAll('button[data-lang]'))button.setAttribute('aria-pressed',String(lang===button.dataset.lang));
 for(const e of document.querySelectorAll('[data-alt-es]'))e.setAttribute('aria-label',e.getAttribute('data-alt-'+lang));
 if(document.body.dataset.pageTitle)document.title=(lang==='es'?document.body.dataset.spanishTitle:document.body.dataset.pageTitle)+' | ProgramMetrics';
 try {const self=new URL(location.href); self.searchParams.set('lang',lang);history.replaceState(null,'',self.href)}catch{}
 window.dispatchEvent(new CustomEvent('pm-language-change'));
}
let crewLang=new URLSearchParams(location.search).get('lang');
if(!['en','es'].includes(crewLang))try{crewLang=localStorage.getItem('pm-language')}catch{}
// The free English guides preserve the visitor's demo and checkout language.
if(document.body.dataset.guide){
 for(const a of document.querySelectorAll('a[data-local]')){
  const url=new URL(a.href);
  url.searchParams.set('lang',crewLang==='es'?'es':'en');
  a.href=url.href;
 }
}else chooseLanguage(crewLang);
if(!document.body.dataset.sector)document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-lang]');if(button)chooseLanguage(button.dataset.lang);
});

const categories=document.querySelector('#categories');
if(categories){
 const allCards=[...document.querySelectorAll('#examples .team')];
 const announce=document.getElementById('announce');
 function filterGroups(group){
   if(!['all','tools','tech','supply'].includes(group))group='all';
   for(const button of categories.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.group===group));
   for(const card of allCards)card.hidden=group!=='all'&&card.dataset.group!==group;
   const shown=allCards.filter(card=>!card.hidden).length;
   announce.textContent=shown+(document.documentElement.lang==='es'?' ejemplos':' examples');
 }
 categories.hidden=false;
 categories.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  filterGroups(button.dataset.group);
  try{
   const dest=new URL(location.href);
   if(button.dataset.group==='all')dest.searchParams.delete('type');else dest.searchParams.set('type',button.dataset.group);
   history.replaceState(null,'',dest.href);
  }catch{}
 });
 filterGroups(new URL(location.href).searchParams.get('type'));
 document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{announce.textContent=''}));
}

// Carry only known public campaign labels through the guides and demos to checkout.
// Never forward visitors' other query parameters, form values or project data.
(function markOrganicLinks(){
 const query=new URL(location.href).searchParams;
 const source=query.get('utm_source');
 if(!['pinterest','linkedin','youtube','reddit','heavyequipmentforums'].includes(source) ||
    query.get('utm_medium')!=='organic_social' ||
    query.get('utm_campaign')!=='crew_gear')return;
 const creative=query.get('utm_content')||'';
 const validCreative=/^(inventory|construction|hospital|schools|hotels|fleet|events|farms|restaurants|warehouses|cleaning|trades)_(en|es)$/.test(creative);
 for(const a of document.querySelectorAll('a[data-local],a[href^="https://programmetrics.gumroad.com/l/"]')){
  const destination=new URL(a.href);
  const checkout=destination.origin==='https://programmetrics.gumroad.com' && ['/l/jzeynt','/l/uxpkvn'].includes(destination.pathname);
  if(!checkout && !(destination.origin===location.origin && destination.pathname.startsWith('/crew-gear/')))continue;
  // Keep the three approved campaign fields alongside the product edition.
  destination.searchParams.set('utm_source',source);
  destination.searchParams.set('utm_medium','organic_social');
  destination.searchParams.set('utm_campaign','crew_gear');
  if(!checkout && validCreative)destination.searchParams.set('utm_content',creative);
  a.href=destination.href;
 }
})();
