'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const money = cents => usd.format(cents / 100);
  const inputs = Array.from(document.querySelectorAll('.inputs input'));
  const fields = document.querySelectorAll('.inputs fieldset');

  // Parse currency as integer cents. Bounds keep all products within safe integers.
  function parse(input) {
    const value = input.value.trim();
    const currency = input.inputMode === 'decimal';
    const valid = currency
      ? /^(?:\d{1,7}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)
      : /^\d{1,4}$/.test(value);
    input.setAttribute('aria-invalid', String(!valid));
    byId(input.id + '-error').textContent = valid ? '' : currency
      ? 'Enter 0 to 9999999.99 with up to two decimal places.'
      : 'Enter a whole number from 0 to 9999.';
    if (!valid) return null;
    if (!currency) return Number(value);
    const [whole, fraction = ''] = value.split('.');
    return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  }

  function update() {
    const values = Object.fromEntries(inputs.map(el => [el.id, parse(el)]));
    const { quantity, price, people, minutes, rate } = values;
    byId('inputs-title').textContent = inputs.every(el => el.value === el.defaultValue)
      ? 'One missing drill battery' : 'Your figures';
    if (quantity === null || price === null) {
      byId('cash').textContent = '—';
      byId('purchase').textContent = 'Check the replacement figures.';
    } else {
      byId('cash').textContent = money(quantity * price);
      byId('purchase').textContent = quantity + (quantity === 1 ? ' item' : ' items') + ' × ' + money(price);
    }
    if (people === null || minutes === null || rate === null) {
      byId('labor').textContent = '—';
      byId('search').textContent = 'Check the search figures.';
    } else {
      const totalMinutes = people * minutes;
      // Split the hours before multiplying so even the largest input stays exact.
      const hours = Math.floor(totalMinutes / 60);
      const cents = hours * rate + Math.round((totalMinutes % 60) * rate / 60);
      byId('labor').textContent = money(cents);
      byId('search').textContent = totalMinutes.toLocaleString('en-US') +
        (totalMinutes === 1 ? ' person-minute' : ' person-minutes') + ' × ' + money(rate) + ' per hour ÷ 60';
    }
  }

  function reset() {
    inputs.forEach(el => { el.value = el.defaultValue; });
    update();
  }
  inputs.forEach(el => el.addEventListener('input', update));
  fields.forEach(group => { group.disabled = false; });
  byId('reset').addEventListener('click', reset);
  byId('reset').hidden = false;
  reset();
})();
