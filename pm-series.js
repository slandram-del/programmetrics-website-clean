// Local, ordered series. Percentages are expressed as points (75 means 75%).
(() => {
  'use strict';
  const missing = /^(?:n\/?a)?$/i;
  const axis = /^(?:period|time|date|day|week|month|quarter|year|label|category|group|program|site|phase|region|location)$/i;
  const measure = /^(?:(?:total|average|monthly|new|unique|program|net|gross|survey) )?(?:values?|amounts?|totals?|counts?|people|participants?|patients?|clients?|students?|members?|visits?|served|sessions?|completions?|referrals?|attendance|responses?|revenue|income|sales|costs?|expenses?|profit|scores?|rates?|percentage|percent|reach|enrollment|units?|metric|measure|results?|actual|usd)(?: served| reached| rate| count)?$/i;
  const fail = message => { throw new Error(message); };

  // Read a single spreadsheet line. Quoted cells can contain commas or doubled quotes.
  function cells(line, separator, lineNo) {
    const fields = [];
    let quoted = false, closed = false, cell = '';
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quoted) {
        if (ch !== '"') cell += ch;
        else if (line[i + 1] === '"') { cell += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (ch === separator) {
        fields.push(cell.trim());
        closed = false;
        cell = '';
      } else if (ch === '"' && !cell.trim() && !closed) quoted = true;
      else if (ch === '"' || (closed && ch.trim())) fail('Check the quotation marks on line ' + lineNo + '.');
      else cell += ch;
    }
    if (quoted) fail('Close the quotation marks on line ' + lineNo + '.');
    fields.push(cell.trim());
    return fields;
  }

  function numeric(raw, where) {
    const match = /^([+-]?)(\$?)([+-]?)((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,4})?|\.\d{1,4})(%?)$/.exec(raw);
    if (!match || (match[1] && match[3]) || (match[2] && match[5])) {
      fail(where + ' needs a number with up to four decimal places. Use a period for decimals.');
    }
    const value = Number((match[1] || match[3]) + match[4].replaceAll(',', ''));
    if (!Number.isFinite(value) || Math.abs(value) >= 1e9) fail(where + ' must be smaller than one billion in magnitude.');
    return {value, mark:match[2] ? 'usd' : match[5] ? 'percent' : ''};
  }

  function parse(text, unit = 'number', targetText = '') {
    if (!['number','usd','percent'].includes(unit)) fail('Choose numbers, dollars or percentages.');
    if (typeof text !== 'string' || !text.trim()) fail('Paste at least two numbers, one per line.');
    if (text.length > 20000) fail('Please limit the pasted data to 20,000 characters.');
    const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
    while (lines.length && !lines.at(-1).trim()) lines.pop();
    while (lines.length && !lines[0].trim()) lines.shift();
    if (lines.length > 121) fail('Use up to 120 data rows at a time.');
    const separator = text.includes('\t') ? '\t' : ',';
    const records = lines.map((line,i) => cells(line, separator, i + 1));
    const width = records[0].length;
    const seen = new Set(), marks = new Set(), rows = [];
    let count = 0;
    for (const [i, fields] of records.entries()) {
      const where = 'Line ' + (i + 1);
      if (fields.length !== width || width > 2) {
        fail(where + ' needs the same format as the rest. Paste one value per line or a label and one value. Use tabs for numbers with thousands separators.');
      }
      const raw = fields.at(-1);
      // Never skip a row just because the first value failed number conversion.
      if (!i && measure.test(raw) && (width === 1 || axis.test(fields[0]))) continue;
      const label = width === 1 ? 'Row ' + (rows.length + 1) : fields[0].normalize('NFC');
      if (missing.test(label) || label.length > 64 || /^[=+\-]|[<>@\x00-\x1F\x7F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/.test(label)) {
        fail(where + ' needs a short, non-identifying label (up to 64 characters).');
      }
      if (/^[\d.,\s$%]+$/.test(label) && !/^[1-9]\d{3}$/.test(label)) {
        fail(where + ' has a numeric label. Use a four-digit year or text such as Q1. Remove thousands separators from single-column values.');
      }
      const key = label.toLowerCase().replace(/\s+/g,' ');
      if (seen.has(key)) fail(where + ' repeats a label. Give each row a unique label.');
      seen.add(key);
      if (missing.test(raw)) {
        if (!raw && width === 1) fail(where + ' is blank. Use NA to keep a missing observation.');
        rows.push({label,value:null});
      } else {
        const {value,mark} = numeric(raw,where);
        count++;
        marks.add(mark);
        rows.push({label,value});
      }
    }
    if (rows.length > 120) fail('Use up to 120 data rows at a time.');
    if (count < 2) fail('Include at least two numeric values. Missing values do not count.');
    if (unit === 'number' && marks.size === 1) unit = [...marks][0] || unit;
    if ([...marks].some(mark => mark && mark !== unit)) fail('Use one unit throughout. Mark all amounts consistently or select the matching unit.');
    const rawTarget = String(targetText ?? '').trim();
    const target = rawTarget ? numeric(rawTarget,'The target') : null;
    if (target?.mark && target.mark !== unit) fail('The target must use the same unit as the data.');
    if (unit === 'usd' && [...rows,target].some(row => row?.value != null && Number(row.value.toFixed(2)) !== row.value)) {
      fail('Use no more than two decimal places for dollars.');
    }
    return {rows,unit,target:target?.value ?? null};
  }

  globalThis.PMSeries = Object.freeze({parse});
})();
