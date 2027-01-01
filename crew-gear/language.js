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
}
let crewLang=new URLSearchParams(location.search).get('lang');
if(!['en','es'].includes(crewLang))try{crewLang=localStorage.getItem('pm-language')}catch{}
chooseLanguage(crewLang);
if(!document.body.dataset.sector)document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-lang]');if(button)chooseLanguage(button.dataset.lang);
});
