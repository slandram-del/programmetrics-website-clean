import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../pm-series.js';

const {parse} = globalThis.PMSeries;
test('series preserves order and gaps in a pasted spreadsheet', () => {
  assert.deepEqual(parse('\uFEFFMonth\tPeople served\r\nJan\t0\r\nFeb\t\r\nMar\tNA\r\nApr\t-3.75\r\n','number','0'), {
    rows:[{label:'Jan',value:0},{label:'Feb',value:null},{label:'Mar',value:null},{label:'Apr',value:-3.75}],
    unit:'number', target:0
  });
  assert.deepEqual(parse('2024,10\n2025,15').rows,[{label:'2024',value:10},{label:'2025',value:15}]);
  assert.deepEqual(parse('Value\n1\nN/A\n.2\n').rows,[{label:'Row 1',value:1},{label:'Row 2',value:null},{label:'Row 3',value:0.2}]);
});
test('series uses point percentages and parses US dollar values without losing cents', () => {
  assert.deepEqual(parse('50%\n-2.25%','number','60%'),{
    rows:[{label:'Row 1',value:50},{label:'Row 2',value:-2.25}], unit:'percent', target:60
  });
  const dollars = parse('Month,Revenue\n"May, 2026","$1,234.56"\nJune,-$70','number','$1,000');
  assert.equal(dollars.unit,'usd');
  assert.equal(dollars.target,1000);
  assert.deepEqual(dollars.rows,[{label:'May, 2026',value:1234.56},{label:'June',value:-70}]);
  assert.equal(parse('Jan\t1,240.20\nFeb\t$100','usd').rows[0].value,1240.2);
});
test('series rejects mixed units, invalid targets and corrupt numbers', () => {
  for(const raw of ['20%\n$10','20\n50%','1..2','1e8','0x12','NaN','Infinity','0.12345','--2','1,23','1000000000','1x','"$45,00"']){
    assert.throws(()=>parse(raw+'\n3\n4'));
  }
  assert.throws(()=>parse('20\n35','percent','$40'));
  assert.throws(()=>parse('20\n35','usd','10.999'));
  assert.throws(()=>parse('20.009\n35','usd'));
  assert.throws(()=>parse('20\n35','usd','NaN'));
});
test('series requires clean unique labels and consistent columns', () => {
  for (const text of ['invalid value\n1\n2','Month,bad rate\nJan,1\nFeb,2','Q1,error\nQ2,1\nQ3,2','Month,typo\nQ2,1\nQ3,2','Jul,1\n jul ,2',',3\nB,4','1,2\n3,4','A,1,2\nB,1,3',
    'A,3\nB','A,3\n"B,4','A,3\n<tag>,4','=1,2\nB,4','A,3\nme@example.com,4','2\n\n5']) assert.throws(()=>parse(text),text);
});
test('series enforces usable data and row limits', () => {
  for(const text of ['','\n','NA\n4','A,\nB,2','3']) assert.throws(()=>parse(text));
  const rows = Array(120).fill('1').join('\n');
  assert.equal(parse('Value\n'+rows).rows.length,120);
  assert.throws(()=>parse(rows+'\n2'));
});
