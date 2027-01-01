(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const tool = byId('tool'), task = byId('task'), status = byId('status');
  const manual = byId('manual'), requestText = byId('request-text');
  const address = 'hello@programmetrics.io';
  const choice = new URLSearchParams(location.search).get('tool');
  const language = () => document.documentElement.lang === 'es' ? 'es' : 'en';
  const t = (en, es) => language() === 'es' ? es : en;
  if ([...tool.options].some(o => o.value === choice)) tool.value = choice;

  // Only the catalog selection can come from the URL. The visitor writes the task.
  function selected() {
    return tool.selectedOptions[0].textContent;
  }
  let revision = 0;
  function update() {
    revision++;
    byId('selection').textContent = selected();
    byId('count').textContent = task.value.length + ' / ' + task.maxLength;
    task.placeholder = tool.value === 'crew-gear'
      ? t('Example: I need a weekly list of equipment due back at each location.',
          'Ejemplo: Necesito una lista semanal del equipo que se debe devolver en cada sucursal.')
      : t('Example: I want to compare each team’s monthly results with its goals.',
          'Ejemplo: Quiero comparar los resultados mensuales de cada equipo con sus metas.');
    status.textContent = '';
    manual.hidden = true;
    requestText.value = '';
    task.removeAttribute('aria-invalid');
    byId('error').hidden = true;
    byId('error').textContent = '';
  }
  function translate() {
    document.title = t('Request a custom version', 'Solicita una versión a la medida') + ' | ProgramMetrics.io';
    // The site language switch translates the other seven catalog names.
    tool.options[0].textContent = t('New project', 'Proyecto nuevo');
    tool.options[1].textContent = t('Crew Gear · Inventory and equipment', 'Crew Gear · Inventario y equipo');
    byId('draft').title = t('Review this request in your email app', 'Revisa la solicitud en tu aplicación de correo');
    byId('copy').title = t('Copy the tool and task to paste into an email', 'Copia la herramienta y la tarea para pegarlas en un correo');
    update();
  }

  function request() {
    const text = task.value.trim();
    if (!text || task.value.length > task.maxLength) {
      const error = byId('error');
      error.hidden = false;
      error.textContent = !text ? t('Describe your task first.', 'Primero describe la tarea.')
        : t('Keep your request to 450 characters.', 'Usa un máximo de 450 caracteres.');
      task.setAttribute('aria-invalid', 'true');
      task.focus();
      return;
    }
    return {
      subject: t('Custom request', 'Solicitud a la medida') + ' — ' + selected(),
      body: t('Tool or project', 'Herramienta o proyecto') + ': ' + selected() + '\n\n' + text
    };
  }

  function showText(body, message) {
    manual.hidden = false;
    requestText.value = body;
    status.textContent = message;
    requestText.focus();
    requestText.select();
  }

  byId('draft').addEventListener('click', () => {
    const message = request();
    if (!message) return;
    update();
    try {
      const target = 'mailto:' + address + '?subject=' + encodeURIComponent(message.subject)
        + '&body=' + encodeURIComponent(message.body.replace(/\n/g, '\r\n'));
      status.textContent = t('If your email app didn’t open, copy the request and paste it into a new email.',
        'Si no se abrió tu aplicación de correo, copia la solicitud y pégala en un correo nuevo.');
      window.location.href = target;
    } catch {
      showText(message.body, t('Copy the selected text into an email.', 'Copia el texto seleccionado en un correo.'));
    }
  });
  byId('copy').addEventListener('click', async () => {
    const message = request();
    if (!message) return;
    update();
    const current = revision;
    try {
      await navigator.clipboard.writeText(message.body);
      if (current === revision) status.textContent = t('Request copied. Paste it into an email to the address below.',
        'Solicitud copiada. Pégala en un correo para la dirección de abajo.');
    } catch {
      if (current === revision) showText(message.body, t('Copy the selected text and paste it into an email.',
        'Copia el texto seleccionado y pégalo en un correo.'));
    }
  });
  tool.addEventListener('change', update);
  task.addEventListener('input', update);
  window.addEventListener('pm-language-change', translate);
  translate();
  byId('manual-start').hidden = true;
  byId('composer').hidden = false;
})();
