(() => {
  'use strict';
  // Suggest the current site language. Buyers can change it on the product page.
  function updateEdition() {
    const spanish = /^es(?:-|$)/i.test(document.documentElement.lang);
    for (const link of document.querySelectorAll('a[href^="https://programmetrics.gumroad.com/l/"]')) {
      const url = new URL(link.href);
      url.searchParams.set('variant', spanish ? 'Español' : 'English');
      url.searchParams.delete('wanted', 'true');
      link.href = url.href;
    }
  }
  updateEdition();
  window.addEventListener('pm-language-change', updateEdition);
})();
