import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../pm-analysis-es.js';
import '../samples.js';
const a=globalThis.PMAnalysisEs.answer, sales=pmExamples[3],cost=pmExamples[4],sat=pmExamples[5];
test('Spanish direct comparison and unknown labels',()=>{assert.match(a(sales,'Compara mayo y junio').title,/5,000/);assert.equal(a(sales,'Compara mayo y julio').intent,'help');});
test('Spanish summary, target direction, percentages and average',()=>{assert.match(a(sales,'Resumen ejecutivo').detail,/56,000/);assert.match(a(cost,'¿Cumplimos la meta?').title,/3 de 6/);assert.match(a(sat,'Compara mayo y junio').title,/4 puntos porcentuales/);assert.equal(a(sat,'total').intent,'total');assert.match(a(sales,'promedio').title,/45,666/);});
test('Spanish refuses causes and forecasts',()=>{assert.equal(a(sales,'¿Por qué aumentaron?').intent,'cause');assert.equal(a(sales,'Pronóstico para el próximo mes').intent,'forecast');});
