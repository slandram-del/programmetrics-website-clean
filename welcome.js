(() => {
  // Old bookmarks and campaign links should still open the exact report.
  const followReport = () => {
    const hash = location.hash;
    if (!['#examples','#reports','#ask','#kpi-challenge','#resources','#sample-title','#filters','#gallery-title'].includes(hash)) return;
    const here = new URL(location.href);
    const dest = new URL('reporting.html', here);
    const topic = here.searchParams.get('topic');
    const lang = here.searchParams.get('lang') || window.PMLang?.lang;
    if (['business','surveys','projects','programs'].includes(topic)) dest.searchParams.set('topic', topic);
    if (lang === 'en' || lang === 'es') dest.searchParams.set('lang', lang);
    dest.hash = hash;
    location.replace(dest.href);
  };
  followReport();
  window.addEventListener('hashchange', followReport);
  const menu = document.querySelector('.pm-mobile-menu');
  document.addEventListener('click', event => {if (!menu.contains(event.target)) menu.open = false;});
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
})();
