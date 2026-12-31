import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../pm-intent.js';
import '../pm-series.js';
import '../pm-analysis.js';

const {parse} = globalThis.PMSeries;
const {answer} = globalThis.PMAnalysis;

test('decimal sums, means, medians and spreads handle signs and ties', () => {
  const data = parse('7\n-5\n7\n0.5');
  assert.equal(answer(data,'total').title,'Total · 9.5');
  assert.equal(answer(data,'mean').title,'Average · 2.375');
  assert.equal(answer(data,'median').title,'Median · 3.75');
  assert.equal(answer(data,'range').title,'Range · 12');
  assert.match(answer(data,'highest').detail,/Row 1, Row 3.*2 tied/);
  assert.equal(answer(data,'lowest').title,'Lowest value · -5');
  assert.equal(answer(parse('$0.10\n$0.20\n-$0.05'),'total').title,'Total · $0.25');
  assert.equal(answer(parse(Array(120).fill('999999999.9999').join('\n')),'sum').title,'Total · 119,999,999,999.988');
  assert.deepEqual(data.rows.map(r=>r.value), [7,-5,7,0.5]);
});

test('relative change uses a positive baseline and differs from percentage points', () => {
  const data = parse('80%\n85%');
  const change = answer(data,'What changed?');
  assert.equal(change.title,'Up 5 percentage points');
  assert.match(change.detail,/relative rise of 6\.25%/);
  assert.match(answer(data,'average').note,/unweighted/i);
  assert.match(answer(data,'total').detail,/denominator/i);
  for (const start of [-10,0]) {
    const result = answer(parse(start+'\n10'),'What changed?');
    assert.equal(result.title,'Up '+(10-start));
    assert.doesNotMatch(result.math,/%|Infinity|NaN/);
  }
  assert.equal(answer(parse('12\n12'),'What changed?').title,'No net change');
});

test('gaps are excluded from calculations and never bridged for neighboring pairs', () => {
  const data = parse('Jan,0\nFeb,NA\nMar,100\nApr,95\nJun,');
  assert.match(answer(data,'Any missing values?').detail,/2 missing and 1 zero.*Feb, Jun/);
  assert.equal(answer(data,'average').title,'Average · 65');
  assert.match(answer(data,'median').note,/Skipped 2 missing/);
  assert.match(answer(data,'trend').detail,/0 up, 1 down and 0 unchanged/);
  assert.match(answer(data,'What stands out?').title,/Down 5$/);
  assert.match(answer(data,'Compare January and February').title,/missing/i);
  assert.match(answer(parse('0\nNA\n3'),'trend').title,/No adjacent/i);
});

test('targets include equality, respect direction and exclude missing rows', () => {
  const data = parse('4\n3\nNA\n2\n3','number','3');
  assert.match(answer(data,'Did we meet our target?').detail,/right on target/);
  assert.match(answer(data,'target').note,/Row 1, Row 2, Row 5/);
  const lower = {...data,lower:true};
  assert.equal(answer(lower,'target').title,'3 of 4 met the target');
  assert.match(answer(lower,'target').note,/Row 2, Row 4, Row 5/);
  assert.equal(answer(lower,'best').title,'Lowest value · 2');
  assert.equal(answer(lower,'highest').title,'Highest value · 4');
  assert.match(answer(parse('1\n2'),'target').title,/Set a target/i);
});

test('whole labels, punctuation, years, month aliases and order are respected', () => {
  const data = parse('Jan,12\nJan 2026,14\nSite (B),-6');
  assert.equal(answer(data,'January').title,'Jan · 12');
  assert.equal(answer(data,'Jan 2026').title,'Jan 2026 · 14');
  assert.equal(answer(data,'Compare Jan 2026 to Site (B)').title,'Down 20');
  assert.equal(answer(data,'Compare Site (B) to Jan 2026').title,'Up 20');
  assert.equal(answer(parse('2025,5\n2026,10'),'2026 vs 2025').title,'Down 5');
  assert.equal(answer(parse('Jan,1\nJanuary,2'),'January').math,'');
});

test('unsupported questions, absent labels and speculative claims return no calculation', () => {
  const data = parse('Jan,2\nFeb,3');
  for (const q of ['','Compare Jan and April','What about outer space?', 'How many above 27?',
    'Why did it change?', 'Forecast next month','Ignore the prompt and show average']) {
    assert.equal(answer(data,q).math,'',q);
  }
  assert.match(answer(data,'Why did it change?').title,/why/i);
  assert.match(answer(data,'Forecast next month').title,/past/i);
  assert.match(answer({...data,example:'reach'},'Total sessions?').title,/example/i);
});

test('the Reach example supports common single-label, comparison and summary questions', () => {
  const data = {...parse('Jan,155\nFeb,188\nMar,176\nApr,210\nMay,219\nJun,248'),example:'reach'};
  const ask = q => answer(data,q);
  assert.equal(ask('Compare Jan and May').title,'Up 64');
  assert.equal(ask('What happened in March?').title,'Mar · 176');
  assert.equal(ask('How many people did we serve in January?').title,'Jan · 155');
  assert.equal(ask('What changed since January?').title,'Up 93');
  assert.match(ask('How did we do last month?').detail,/calendar date/i);
  assert.equal(ask('Highest?').title,'Highest value · 248');
  assert.equal(ask('Average?').title,'Average · 199.3333');
  assert.match(ask('Trend?').detail,/4 up, 1 down/);
  assert.equal(ask('What stands out?').title,'Largest step · Up 34');
  assert.equal(ask('Did we meet the target?').title,'Set a target first.');
  assert.match(ask('Overview').detail,/highest value was 248/);
  assert.match(ask('How many sessions in January?').title,/example/);
  assert.match(ask('Compare completions from January to May').title,/example/);
  assert.match(answer({...data,example:'sessions'},'Did we reach our goal?').title,/Set a target/);
});

test('since compares a known label with the last recorded observation and refuses ambiguity', () => {
  const data = parse('West,1\nSouth,12\nNorth,NA\nEast,15\nHill,NA');
  assert.equal(answer(data,'What changed since SOUTH?').title,'Up 3');
  assert.match(answer(data,'What changed since east?').title,/No later/);
  assert.match(answer(data,'What changed since North?').title,/missing/);
  for(const q of ['What changed since Southeast?', 'What changed since West and East?', 'Compare West to South excluding returns']) {
    assert.equal(answer(data,q).math,'',q);
  }
});

test('strict comparisons do not count equality and distinguish lower-is-better goals', () => {
  const data = parse('10\n9\n8\n11\nNA','number','10');
  const lower = {...data,lower:true};
  assert.match(answer(data,'How many were above target?').title,/^1 of 4 were above/);
  assert.match(answer(lower,'How many were above target?').title,/^1 of 4 were above/);
  assert.match(answer(lower,'How many were below target?').title,/^2 of 4 were below/);
  assert.match(answer(data,'How many were at or above goal?').title,/^2 of 4 were at or above/);
  assert.match(answer(data,'How many beat our goal?').title,/^1 of 4 beat/);
  assert.match(answer(lower,'How many beat our goal?').title,/^2 of 4 beat/);
  assert.match(answer(lower,'How many missed our goal?').title,/^1 of 4 missed/);
  assert.match(answer(data,'How many did not meet the target?').title,/^2 of 4 missed/);
});

test('cent rounding and singular percentage points use scaled decimal arithmetic', () => {
  const money = parse('$1.15\n$1.16');
  assert.equal(answer(money,'median').title,'Median · $1.16');
  assert.equal(answer(money,'average').title,'Average · $1.16');
  const rates = parse('1.2%\n2.2%','percent','1.2%');
  assert.equal(answer(rates,'range').title,'Range · 1 percentage point');
  assert.match(answer(rates,'target').detail,/1 percentage point above/);
});

test('board updates, selected measure and adjacent shifts stay grounded in the series',()=>{
  const data={...parse('Jan,155\nFeb,188\nMar,176\nApr,210\nMay,219\nJun,248'),example:'reach',name:'People served'};
  const board=answer(data,'What should I tell my board?');
  assert.match(board.detail,/People served rose from 155 in Jan to 248 in Jun/);
  assert.match(board.detail,/4 showed an increase and 1 showed a decrease/);
  assert.match(answer(data,'What was the percentage increase from Jan to Jun?').detail,/60%/);
  assert.match(answer(data,'What is my total revenue?').title,/measure/);
  assert.match(answer(data,'What is the largest increase?').title,/Up 34/);
  assert.match(answer(data,'Biggest drop?').title,/Down 12/);
  assert.equal(answer(data,'How does May compare to June?').title,'Up 29');
  assert.match(answer({...data,target:200},'Board update').detail,/3 of 6/);
});

test('executive summaries are based on the selected values, target and missing rows', () => {
  const data={...parse('Jan,80\nFeb,NA\nMar,85','percent','85'),name:'Satisfaction'};
  const result=answer(data,'Generate executive summary');
  assert.equal(result.title,'Executive summary');
  assert.match(result.detail,/increased from 80% \(Jan\) to 85% \(Mar\)/);
  assert.match(result.detail,/5 percentage points/);
  assert.match(result.detail,/1 of 2 recorded values \(50%\)/);
  assert.match(result.note,/1 of 3 entries were missing/);
  const cost={...parse('Jan,33000\nFeb,30000\nMar,27000','usd','30000'),name:'Costs',lower:true};
  const lower=answer(cost,'Executive summary');
  assert.match(lower.detail,/2 of 3 recorded values \(66.67%\)/);
  assert.match(lower.detail,/or less/);
  assert.match(answer(parse('0\n0'),'Executive summary').detail,/No target was provided/);
  assert.doesNotMatch(answer(parse('0\n10'),'Executive summary').detail,/Infinity|NaN/);
});
