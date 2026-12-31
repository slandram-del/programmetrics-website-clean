// First-party display preferences only. No account or network access required.
(() => {
  'use strict';
  const root = document.documentElement;
  const brand = document.querySelector('header .pm-signature');
  const main = document.querySelector('main');
  if (!brand || !main || document.getElementById('pm-access') ||
      typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;

  const menu = document.querySelector('header .pm-mobile-menu');
  const key = 'programmetrics.display.v1';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sizes = [100, 115, 130];
  const options = [
    ['spacing', 'More line spacing', '<path d="M9 5h12M9 12h12M9 19h12M4 4v16M2 6l2-2 2 2M2 18l2 2 2-2"/>'],
    ['contrast', 'High contrast', '<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 1 0 18Z"/>'],
    ['links', 'Underline links', '<path d="M9 14l6-6m-5-1 2-2a4.25 4.25 0 0 1 6 6l-2 2m-2-2-2 2a4.25 4.25 0 1 1-6-6l2-2M4 21h16"/>'],
    ['motion', 'Reduce motion', '<path d="M2 8h8M5 12h6M3 16h5M13 6l6 6-6 6M19 6l3 3M19 18l3-3"/>']
  ];
  const icon = paths => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + paths + '</svg>';
  const symbol = icon('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="6.7" r="1.45" fill="currentColor" stroke="none"/><path d="M6.8 9.2Q12 11 17.2 9.2M12 10v3.3m-3.2 4.8 3.2-4.8 3.2 4.8"/>');
  const trigger = document.createElement('button');
  trigger.id = 'pm-access-open';
  trigger.type = 'button';
  trigger.title = 'Accessibility';
  trigger.setAttribute('aria-label', 'Accessibility');
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'pm-access');
  trigger.innerHTML = symbol + '<span>Accessibility</span>';
  if (menu) {
    menu.before(trigger);
    menu.addEventListener('click', event => {
      if (event.target.closest('a[href^="#"]')) menu.open = false;
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  } else brand.parentElement.append(trigger);

  main.tabIndex = -1;
  if (!document.querySelector('.skip')) {
    const skip = document.createElement('a');
    skip.className = 'pm-skip';
    if (!main.id) main.id = 'pm-content';
    skip.href = '#' + main.id;
    skip.textContent = 'Skip to content';
    document.body.prepend(skip);
  }

  const dialog = document.createElement('dialog');
  dialog.id = 'pm-access';
  dialog.setAttribute('aria-labelledby', 'pm-access-title');
  // Markup is constant. Never insert stored data into HTML.
  dialog.innerHTML = `
    <div class="pm-title">
      ${symbol}<h2 id="pm-access-title">Accessibility</h2>
      <button type="button" data-action="close" aria-label="Close accessibility panel" autofocus>
        ${icon('<path d="M6 6l12 12M18 6 6 18"/>')}
      </button>
    </div>
    <div class="pm-options">
      <fieldset>
        <legend>Text size</legend>
        <div class="pm-sizes">
          ${sizes.map(size => `<label><input type="radio" name="pm-size" value="${size}"><span>${size}%</span></label>`).join('')}
        </div>
      </fieldset>
      ${options.map(([id,name,paths]) => `
        <button class="pm-setting" type="button" role="switch" data-key="${id}" aria-checked="false">
          ${icon(paths)}<span>${name}</span><i aria-hidden="true"></i>
        </button>`).join('')}
      <p class="pm-save"></p>
      <div class="pm-actions">
        <button type="button" data-action="reset">Reset all</button>
        <button type="button" data-action="close">Done</button>
      </div>
      <p role="status" class="pm-announce"></p>
    </div>`;
  document.body.append(dialog);

  const note = dialog.querySelector('.pm-save');
  const status = dialog.querySelector('[role="status"]');
  const switches = dialog.querySelectorAll('[role="switch"]');
  const radios = dialog.querySelectorAll('[name="pm-size"]');
  let canSave = true;
  let prefs;

  function read() {
    let data;
    try { data = JSON.parse(localStorage.getItem(key)); }
    catch { canSave = false; }
    prefs = { size: sizes.includes(data?.size) ? data.size : 100 };
    for (const [id] of options) prefs[id] = data?.[id] === true;
  }

  function apply() {
    root.dataset.pmSize = prefs.size;
    radios.forEach(radio => { radio.checked = Number(radio.value) === prefs.size; });
    switches.forEach(button => {
      const id = button.dataset.key;
      const device = id === 'motion' && motion.matches;
      const on = device || prefs[id];
      root.toggleAttribute('data-pm-' + id, on);
      button.disabled = device;
      button.setAttribute('aria-checked', String(on));
    });
    note.textContent = (canSave ? 'Preferences are saved in this browser.' : 'Preferences apply to this page only.') +
      (motion.matches ? ' Your device has reduced motion turned on.' : '');
    trigger.classList.toggle('pm-custom', prefs.size !== 100 || options.some(([id]) => prefs[id]));
  }

  function update(reset = false) {
    try {
      if (reset) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(prefs));
      canSave = true;
    } catch { canSave = false; }
    apply();
    status.textContent = reset ? 'Accessibility preferences reset.' : '';
  }

  trigger.addEventListener('click', () => {
    if (menu) menu.open = false;
    status.textContent = '';
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('close', () => trigger.focus({preventScroll:true}));
  dialog.addEventListener('change', event => {
    if (event.target.name !== 'pm-size') return;
    prefs.size = Number(event.target.value);
    update();
  });
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
      }
      return;
    }
    if (button.dataset.action === 'close') return dialog.close();
    if (button.dataset.action === 'reset') {
      prefs = { size:100 };
      for (const [id] of options) prefs[id] = false;
      return update(true);
    }
    const id = button.dataset.key;
    prefs[id] = !prefs[id];
    update();
  });

  read();
  apply();
  motion.addEventListener('change', apply);
  window.addEventListener('pageshow', event => {
    if (event.persisted && canSave) { read(); apply(); }
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { read(); apply(); }
  });
})();
