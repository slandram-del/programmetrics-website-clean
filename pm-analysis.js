// Exact source values come only from the active series. The language model
// selects the operation. It never generates numbers or writes executable code.
(() => {
  'use strict';
  const decimal = new Intl.NumberFormat('en-US',{maximumFractionDigits:4});
  const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const relative = new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
  const fmt = (value,unit) => value === null ? 'Missing' : unit === 'usd' ? money.format(value) :
    decimal.format(value) + (unit === 'percent' ? '%' : '');
  const months = 'january february march april may june july august september october november december'.split(' ');
  const normalize = text => text.trim().toLowerCase().normalize('NFC').replace(/\s+/g,' ');
  const escaped = text => text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

  // The parser limits values to four decimal places. Keep that precision
  // through addition and subtraction, rounding only when displaying results.
  const scaled = v => Math.round(v*1e4);
  const difference = (a,b) => (scaled(a)-scaled(b))/1e4;

  // Match whole labels, resolving long names and month abbreviations only
  // when unambiguous. Match the longest label first, e.g. Jan 2026 before Jan.
  function references(rows, q) {
    const names = new Map();
    for (const row of rows) {
      const key = normalize(row.label);
      const month = months.find(m => m === key || m.slice(0,3) === key);
      for (const name of month && month.length>3 ? [month,month.slice(0,3)] : [key]) {
        names.set(name, names.has(name) ? null : row);
      }
    }
    const labels = [...names.keys()].sort((a,b) => b.length-a.length).map(escaped);
    const match = new RegExp('(?<![\\p{L}\\d])(?:'+labels.join('|')+')(?![\\p{L}\\d])','gu');
    const refs = [];
    const remainder = q.replace(match, name => {
      refs.push(names.get(name));
      return ' ';
    });
    return {refs, remainder:normalize(remainder)};
  }

  function answer(data, text) {
    const {rows,unit,target,lower=false} = data;
    const q = normalize(text).replace(/\b50th percentile\b/g,'median');
    if (/^(?:(?:generate|write|create|draft) (?:an? |the )?)?executive summary[?!.]*$/.test(q)) return executiveSummary(data);
    const {refs,remainder} = references(rows,q);
    const rate = unit === 'percent';
    const f = v => fmt(v,unit);
    const gap = v => rate ? decimal.format(v)+' percentage point'+(Math.abs(v)===1?'':'s') : f(v);
    const values = rows.filter(r => r.value !== null);
    const n = values.length, skipped = rows.length - n;
    const first = values[0], last = values.at(-1);
    const numbers = values.map(r => r.value);
    const max = Math.max(...numbers), min = Math.min(...numbers);
    const names = group => group.slice(0,5).map(r=>r.label).join(', ') + (group.length>5 ? ' and '+(group.length-5)+' more' : '');
    const result = (title, detail, math='', note='') => ({title,detail,math,
      note:[note, skipped && intent !== 'quality' && math ? `Skipped ${skipped} missing ${skipped===1?'value':'values'}. ${n} of ${rows.length} rows have numbers.` : ''].filter(Boolean).join(' '),intent});
    const limit = () => result('Can you ask that another way?', 'Try one question in English about the selected measure. Ask “Which value was highest?” or “What changed?”');
    let {intent} = PMIntent.classify(refs.length ? remainder : q);
    if (!q || q.length>300 || /[<>@]|\b(?:ignore|prompt|password|ssn)\b/.test(q)) return limit();
    if (/\b(why|caused?|causes|reasons?|drove)\b/.test(q)) intent = 'cause';
    if (/\b(predict\w*|forecast\w*|next (?:month|year|quarter|week)|will we)\b/.test(q)) intent = 'forecast';
    if (intent === 'cause') return result('The numbers alone can’t explain why.', 'Check whether eligibility, staffing or the way you counted changed. Compare the same periods again using a consistent definition.');
    if (intent === 'forecast') return result('These observations describe the past.', 'I can show the pattern so far. A forecast would need assumptions about future conditions. Try “What’s the trend?”');
    if (intent === 'help') return result('Ask about one measure at a time.', 'I can compare two labels, check a goal, find highs and lows, calculate the average or median, and flag missing values. Use “What stands out?” to check for large shifts.');

    function change(a,b,headline='') {
      const d = difference(b.value,a.value);
      const up = d>0, ad = Math.abs(d);
      const direction = d===0?'No net change':`${up?'Up':'Down'} ${gap(ad)}`;
      const compare = `From ${f(a.value)} (${a.label}) to ${f(b.value)} (${b.label}).`;
      let math = `${f(b.value)} − (${f(a.value)}) = ${gap(d)}.`;
      let explanation = '';
      if (a.value > 0 && d!==0) {
        const pct = ad / a.value * 100;
        const delta = pct < 0.01 ? 'less than 0.01%' : relative.format(pct)+'%';
        explanation = ` That’s a ${rate?'relative ':''}${up?'rise':'drop'} of ${delta}.`;
        math += ` Relative change uses the starting value. ${gap(ad)} ÷ ${rate?decimal.format(a.value)+' points':f(a.value)} × 100 ≈ ${delta}.`;
      } else if(a.value<=0) explanation = ' A percentage comparison is not meaningful with this starting value.';
      return result(headline+direction,compare+explanation,math,rate?'A percentage point is the difference between two rates.':'');
    }

    // Never silently substitute endpoints for unknown labels, unsupported
    // time windows, or a numeric threshold supplied in free text.
    if (/\b(?:yesterday|today|(?:last|this|previous|current) (?:quarter|month|week|year))\b/.test(remainder)) {
      return result('Which period do you mean?', 'I can’t assume a calendar date from the row order. Use a label from the data or name two labels to compare.');
    }
    if (['reach','sessions','completions'].includes(data.example) && /\b(?:money|financial|sales|costs?|profit|revenue|dollars?|expenses?|income|surveys?|referrals?|donations?|earnings?|cash|grants? raised|budget)\b/.test(q)) {
      return result('That measure isn’t in this example.', 'Select “Use my data” to enter one set of totals for this question.');
    }
    if (['reach','sessions','completions'].includes(data.example)) {
      // “Reach our goal” is a target question, independent of the measure.
      const topic = remainder.replace(/\breach(?:ed)? (?:(?:our|the|a|my) )?(?:target|goal|benchmark)\b/g,'');
      const metrics = [['reach',/\b(?:reach|people|serve|served)\b/],['sessions',/\bsessions?\b/],['completions',/\bcompletions?\b/]];
      if (metrics.some(([key,re])=>key!==data.example && re.test(topic))) {
        return result('Choose the matching example first.', 'I use only the measure selected above. Pick another example to explore its values.');
      }
    }
    const since = refs.length===1 && /^what (?:has )?changed since [^\s]/.test(q)
      && /^what (?:has )?changed since[\s?.!]*$/.test(remainder);
    if (refs.includes(null) || (!since && /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|q[1-4]|since|before|after)\b|\d/.test(remainder))) {
      return result('Check the labels or target.', 'Use labels exactly as shown in the data. To compare with a goal, set the target in the data editor and ask “Did we meet our target?”');
    }
    if (refs.length) {
      if (refs.some(r => r.value===null)) return result('A value is missing.', 'I can’t compare a missing observation. Check the source before filling the gap.');
      if (since) {
        if (refs[0]===last) return result('No later value to compare.', 'That label is the last recorded value. Choose an earlier label.');
        intent = 'change';
        return change(refs[0],last);
      }
      const plain = remainder.replace(/\b(?:what|happened|which|how|much|many|did|we|do|does|us|is|was|were|the|number|value|count|show|give|tell|me|in|at|of|for|on|during|and|to|with|from|vs|versus|between|compared?|against|difference|change|changed|growth|increase|decrease|rise|drop|fell|go|up|down|by|people|participants|served?|sessions|held|reach|program|completions|reached|percentage|percent|rate|it|our|please|attendance|revenue|sales|costs?|expenses?|satisfaction|results?)\b|[\s?.!,%]/g,'');
      if (refs.length===2 && !plain && refs[0]!==refs[1]) {
        intent = 'change';
        return change(...refs);
      }
      if (refs.length===1 && !plain && !/\b(change\w*|difference|compared?|vs|versus|growth|increase|decrease|rise|drop|between)\b/.test(q)) {
        return result(`${refs[0].label} · ${f(refs[0].value)}`, 'This is the recorded value for that label.');
      }
      return result('Try a direct comparison.', 'Name two labels in starting and ending order, or leave labels out to analyze the whole series.');
    }
    if (intent==='change') return change(first,last);
    if (intent==='overview' && /\b(board|funder\w*|donor\w*|leadership|report)\b/.test(q)) {
      const delta = difference(last.value,first.value);
      const subject = data.name && data.name!=='My measure' ? data.name : 'The recorded value';
      const shift = delta>0?'rose':'fell';
      const opening = delta===0 ? `${subject} started and ended at ${f(first.value)} (${first.label} and ${last.label}).` :
        `${subject} ${shift} from ${f(first.value)} in ${first.label} to ${f(last.value)} in ${last.label}, a ${delta>0?'gain':'decrease'} of ${gap(Math.abs(delta))}.`;
      const matches = values.filter(r=>lower?r.value<=target:r.value>=target);
      const comparisons = rows.slice(1).flatMap((row,i)=>row.value===null || rows[i].value===null ? [] : [row.value-rows[i].value]);
      const up = comparisons.filter(d=>d>0).length;
      const down = comparisons.filter(d=>d<0).length;
      const focus = lower ? min : max;
      const context = target!==null ?
        ` ${matches.length} of ${n} reported values met the target of ${f(target)} or ${lower?'less':'more'}.` :
        max!==min && focus!==last.value ? ` The ${lower?'lowest':'highest'} value was ${f(focus)} (${names(values.filter(r=>r.value===focus))}).` :
        comparisons.length>1 && (up || down) ? ` Of ${comparisons.length} consecutive comparisons, ${up} showed an increase and ${down} showed a decrease.` : '';
      const explanation = change(first,last).math+(target===null?' Compared the extremes and adjacent recorded values in the order shown.':` Counted values at or ${lower?'below':'above'} ${f(target)}.`);
      return result('Board update',opening+context,explanation);
    }
    if (intent==='overview') {
      const peak = names(values.filter(r=>r.value===max));
      const summary = change(first,last);
      return {...summary,detail:summary.detail+(max===min?' Every observed value was the same.':` The highest value was ${f(max)} (${peak}).`)};
    }
    if (intent==='average' || intent==='total') {
      if(rate && intent==='total') return result('Rates can’t be added into an overall rate.', 'Use the combined numerator divided by the combined denominator for comparable, non-overlapping groups. I can also calculate the unweighted average of these rates.');
      // Integer scaled sum stays below MAX_SAFE_INTEGER under parser limits.
      const total = numbers.reduce((sum,v) => sum + scaled(v),0);
      const sum = total/1e4, mean = total/(n*1e4);
      const formula = n<=8 ? numbers.map(f).join(' + ')+' = '+f(sum)+'. ' : '';
      if(intent==='total') return result('Total · '+f(sum),`Sum of ${n} recorded values.`,formula || `Added all ${n} recorded values.`,'Only add comparable counts. The same person can appear in more than one period.');
      return result('Average · '+f(mean),`Each of the ${n} values has equal weight.`,formula+`${f(sum)} ÷ ${n} ≈ ${f(mean)}.`,rate?'This is an unweighted average. A combined rate needs the underlying counts.':'An unusually large or small value can pull the average away from the middle. Try the median too.');
    }
    if (intent==='median') {
      const ordered = numbers.slice().sort((a,b)=>a-b), a=ordered[Math.floor((n-1)/2)], b=ordered[Math.floor(n/2)];
      const middle = (scaled(a)+scaled(b))/2e4;
      return result('Median · '+f(middle),'The middle of the sorted values is less affected by extremes than the average.',n%2 ? `Position ${(n+1)/2} of ${n} in ascending order is ${f(a)}.` : `Two middle values. (${f(a)} + ${f(b)}) ÷ 2 ≈ ${f(middle)}.`);
    }
    if (intent==='highest' || intent==='lowest') {
      const best = /\b(best|worst|strongest|weakest)\b/.test(q);
      const high = (intent==='highest') !== (lower && best);
      const v = high ? max : min;
      const tied = values.filter(r=>r.value===v);
      return result(`${high?'Highest':'Lowest'} value · ${f(v)}`,names(tied)+(tied.length>1?` (${tied.length} tied)`:'')+'.',`Compared ${n} values ranging from ${f(min)} to ${f(max)}.`,best?`Assuming ${lower?'lower':'higher'} is better.`:'');
    }
    if (intent==='spread') return result('Range · '+gap(difference(max,min)),`The lowest value was ${f(min)} and the highest was ${f(max)}.`,`${f(max)} − (${f(min)}) = ${gap(difference(max,min))}.`);
    if (intent==='quality') {
      const zeros = values.filter(r=>r.value===0).length;
      return result(`${n} of ${rows.length} rows have numbers`,`${skipped} missing and ${zeros} zero. ${skipped ? 'Missing at '+names(rows.filter(r=>r.value===null))+'. ' : ''}A recorded zero counts toward the average. A blank does not.`,'','Labels are unique. Check definitions, repeated people and source accuracy separately.');
    }
    if (intent==='target') {
      if (target===null) return result('Set a target first.', 'Open the data editor and add a target. Choose whether a higher or lower result is better, then ask again.');
      // “Above” is strictly greater even for lower-is-better measures.
      // “Beat” and “miss” instead depend on the selected goal direction.
      const missed = /\b(?:miss(?:ed)?|fell short|fall short|(?:did not|didn['’]t) (?:meet|reach|hit))\b/.test(q);
      const beat = /\bbeat\b/.test(q);
      const above = /\b(?:above|over|higher than|exceed(?:ed|s)?)\b/.test(q);
      const below = /\b(?:below|under|lower than)\b/.test(q);
      if ([above,below,missed,beat].filter(Boolean).length>1 || (!missed && /\b(?:not|didn['’]t|exactly)\b/.test(q))) return limit();
      const explicit = above || below;
      const at = /\b(?:at|met|meet) or (?:above|below|exceed(?:ed)?)\b/.test(q);
      const inclusive = explicit ? at : !beat && !missed;
      const down = explicit ? below : missed ? !lower : lower;
      const relation = (inclusive ? 'at or ' : '')+(down ? 'below' : 'above');
      const matches = values.filter(r=>r.value===target ? inclusive : down ? r.value<target : r.value>target);
      const status = explicit ? 'were '+relation : missed ? 'missed' : beat ? 'beat' : 'met';
      const margin = difference(last.value,target);
      return result(`${matches.length} of ${n} ${status} the target`,
        `${last.label} was ${f(last.value)}, ${margin===0?'right on target':gap(Math.abs(margin))+(margin>0?' above':' below')+' the target of '+f(target)}.`,
        `Counted values ${relation} ${f(target)}. ${matches.length} ÷ ${n} × 100 ≈ ${relative.format(matches.length/n*100)}%.`,
        matches.length ? (status==='met'?'Met in ':'Matching labels include ')+names(matches)+'.' : '');
    }
    const requestedStep = /^(?:(?:what|when|which) (?:is |had |was |month |period )*(?:the )?)?(?:largest|biggest|steepest) (increase|rise|gain|drop|fall|decrease|decline|change)[?.!]*$/.exec(q);
    if (requestedStep) intent='unusual';
    if (intent==='trend' || intent==='unusual') {
      const pairs=[];
      for(let i=1;i<rows.length;i++) {
        const a=rows[i-1],b=rows[i];
        if (a.value!==null && b.value!==null) pairs.push({a,b,d:scaled(b.value)-scaled(a.value)});
      }
      if (!pairs.length) return result('No adjacent values to compare.', 'There are gaps between all the recorded values. Try “What changed?” to compare the first and last recorded numbers.');
      const rises=pairs.filter(p=>p.d>0).length, falls=pairs.filter(p=>p.d<0).length;
      if(intent==='unusual'){
        const rise = requestedStep && /^(increase|rise|gain)$/.test(requestedStep[1]);
        const fall = requestedStep && /^(drop|fall|decrease|decline)$/.test(requestedStep[1]);
        const candidates = pairs.filter(p=>rise?p.d>0:fall?p.d<0:true);
        if(!candidates.length) return result('No matching step.', 'No adjacent recorded pair moved in that direction.');
        const size = Math.max(...candidates.map(p=>Math.abs(p.d)));
        const ties = candidates.filter(p=>Math.abs(p.d)===size);
        const {a,b}=ties[0];
        const jump = change(a,b,rise?'Largest increase · ':fall?'Largest drop · ':'Largest step · ');
        return {...jump,note:[ties.length>1?`${ties.length} equal steps in size. Showing the first.`:'', 'Check how these two entries were counted. The size of a change alone can’t establish an outlier.',jump.note].filter(Boolean).join(' ')};
      }
      return result(last.value===first.value?'Same start and finish':last.value>first.value?'Ended higher':'Ended lower',`${rises} up, ${falls} down and ${pairs.length-rises-falls} unchanged. From ${f(first.value)} (${first.label}) to ${f(last.value)} (${last.label}).`,`Compared ${pairs.length} neighboring pairs in the order entered, without crossing missing rows.`,'Read this as a time trend only if rows are in chronological order.');
    }
    return limit();
  }

  function executiveSummary(data) {
    const rows=data.rows, values=rows.filter(r=>r.value!==null);
    const n=values.length, missing=rows.length-n;
    const first=values[0], last=values.at(-1), f=v=>fmt(v,data.unit);
    const delta=difference(last.value,first.value);
    const gap=v=>data.unit==='percent'?decimal.format(v)+' percentage points':f(v);
    const name=data.name || 'Selected measure';
    const direction=delta===0?'was unchanged':delta>0?'increased':'decreased';
    const relativeChange=first.value>0 && delta!==0? ' ('+relative.format(Math.abs(delta)/first.value*100)+'% relative change)':'';
    const extrema=Math.min(...values.map(r=>r.value)), maximum=Math.max(...values.map(r=>r.value));
    const range=extrema===maximum?'All recorded values were equal.': 'Recorded values ranged from '+f(extrema)+' to '+f(maximum)+'.';
    const met=data.target==null?null:values.filter(r=>data.lower?r.value<=data.target:r.value>=data.target).length;
    const goal=met===null?'No target was provided; performance against a goal cannot be assessed.':met+' of '+n+' recorded values ('+relative.format(met/n*100)+'%) met the target of '+f(data.target)+(data.lower?' or less.':' or more.');
    const quality=missing?missing+' of '+rows.length+' entries were missing and excluded.':'All '+n+' entries contained numeric values.';
    const next=missing?'Verify missing entries and compare like-for-like periods before acting.':met!==null && met<n?'Review the periods that missed the target and confirm what factors may have contributed.':met===null?'Set a measurable target and compare future results using consistent definitions.':'Continue monitoring the measure against its target and validate the source figures.';
    return {intent:'executive',title:'Executive summary',
      detail:name+' '+direction+' from '+f(first.value)+' ('+first.label+') to '+f(last.value)+' ('+last.label+')'+(delta!==0?', a change of '+gap(Math.abs(delta))+relativeChange:'')+'. '+range+' '+goal,
      note:'Data quality: '+quality+' Recommended next step: '+next+' These descriptive results do not establish cause or predict future performance.',
      math:'Last recorded value minus first: '+f(last.value)+' − ('+f(first.value)+') = '+gap(delta)+'. '+(met===null?'':met+' ÷ '+n+' × 100 = '+relative.format(met/n*100)+'% target attainment. ')+n+' numeric values; '+missing+' missing.'};
  }
  globalThis.PMAnalysis = Object.freeze({answer,fmt,executiveSummary});
})();
