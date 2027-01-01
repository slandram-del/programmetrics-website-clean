(() => {
  'use strict';
  const root = document.getElementById('compare');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const list = find('.rows');
  const links = Array.from(list.children);
  // The existing preview links and displayed prices are the single price list.
  const amount = link => {
    const match = link.children[2]?.textContent.trim().match(/^\$(\d+) USD$/);
    return match ? Number(match[1]) : NaN;
  };
  if (links.length !== 7 || links.some(link => !Number.isFinite(amount(link)))) return;
  const toolkit = links.pop();
  const bundle = amount(toolkit);
  const toolbar = find('.pc-toolbar');
  const result = find('.pc-result');
  const chooseAll = find('#pc-all');
  const clear = find('#pc-none');
  const controls = links.map((link, i) => {
    const price = amount(link);
    const row = document.createElement('div');
    row.className = 'pc-choice';
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = true;
    input.autocomplete = 'off';
    input.id = 'pc-tool-' + i;
    label.htmlFor = input.id;
    const title = link.querySelector('strong');
    const priceTag = link.children[2];
    label.append(input, title, priceTag);
    link.replaceChildren();
    link.className = 'pc-link';
    row.append(label, link);
    list.append(row);
    return { input, price, title, link };
  });
  find('#pc-preview').append(toolkit);
  toolkit.className = 'cta';
  list.setAttribute('role', 'group');
  list.setAttribute('aria-labelledby', 'pc-prompt');
  root.classList.add('pc-active');
  toolbar.hidden = result.hidden = false;
  const usd = n => '$' + n;
  function update() {
    const es = window.PMLang?.lang === 'es';
    const t = (en, mx) => es ? mx : en;
    const chosen = controls.filter(c => c.input.checked);
    const total = chosen.reduce((sum, c) => sum + c.price, 0);
    const count = chosen.length;
    const delta = total - bundle;
    find('#pc-count').textContent = t(count + ' of 6 individually', count + ' de 6 por separado');
    find('#pc-total').textContent = usd(total);
    find('#pc-bundle').textContent = usd(bundle);
    let headline, advice;
    if (!count) {
      headline = t('Choose a tool', 'Elige una herramienta');
      advice = t('Check a box to compare prices.', 'Marca una casilla para comparar precios.');
    } else if (!delta) {
      headline = t('Same price', 'Mismo precio');
      advice = t('The toolkit includes all six for the same price.', 'El paquete incluye las seis por el mismo precio.');
    } else {
      headline = t('Save ', 'Ahorra ') + usd(Math.abs(delta));
      advice = delta > 0
        ? t('The complete toolkit costs less.', 'El paquete completo cuesta menos.')
        : count === 1
          ? t('Buying this tool alone costs less.', 'Comprar esta herramienta por separado cuesta menos.')
          : t('Buying these tools individually costs less.', 'Comprar estas herramientas por separado cuesta menos.');
    }
    find('#pc-saving').textContent = headline;
    find('#pc-decision').textContent = advice;
    toolkit.textContent = t('Try the ' + usd(bundle) + ' toolkit →', 'Probar el paquete de ' + usd(bundle) + ' →');
    for (const { link, title } of controls) {
      link.textContent = t('Try demo', 'Probar demo');
      link.setAttribute('aria-label', t('Try demo for ', 'Probar demo de ') + title.textContent);
    }
  }
  list.addEventListener('change', update);
  for (const button of [chooseAll, clear]) {
    button.addEventListener('click', () => {
      controls.forEach(c => { c.input.checked = button === chooseAll; });
      update();
    });
  }
  window.addEventListener('pm-language-change', update);
  update();
})();
