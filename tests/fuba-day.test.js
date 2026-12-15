// Zhax 15-12-2026: reconciliação diária da fuba (bins de produto)
const assert = require('assert');
const P = require('../js/prod.js');
const cfgP = { bins: [{ id: 'B09', lines: ['C'], capKg: 50000 }, { id: 'B10', lines: ['C'], capKg: 50000 }, { id: 'B34', lines: ['C'], capKg: 50000 }] };
const L = (a, b) => ({ B09: { kg: a, productId: 'FUBA1' }, B10: { kg: b, productId: 'FUBA2' } });
const stocks = [{ t: 900, prodDay: 'd0', levels: L(20000, 10000) }, { t: 1900, prodDay: 'd1', levels: L(25000, 4000) }, { t: 2500, levels: L(1, 1) }];
const binEvents = [
  { binId: 'B09', type: 'SET', productId: 'FUBA1', t: 100 }, { binId: 'B10', type: 'SET', productId: 'FUBA2', t: 100 },
  { binId: 'B09', type: 'OUT', kg: 8000, dest: 'FEM', productId: 'FUBA1', t: 1200 },
  { binId: 'B09', type: 'OUT', kg: 2000, dest: 'bigbag', productId: 'FUBA1', t: 1300 },
  { binId: 'B09', type: 'OUT', kg: 999, dest: 'FEM', productId: 'FUBA1', t: 1400, voidedBy: 'x' },
  { binId: 'B10', type: 'OUT', kg: 6500, dest: 'FRA', productId: 'FUBA2', t: 1500 },
  { binId: 'B10', type: 'OUT', kg: 700, dest: 'FCM', productId: 'FUBA2', t: 1950 }];   // depois da leitura de fecho, ainda no dia
const jobs = [{ status: 'done', startedAt: 1100, grainKg: 10000, actualKg: 15000, outputs: [{ binPlan: [{ bin: 'B09', kg: 10000 }] }] },
  { status: 'cancelled', startedAt: 1100, outputs: [{ binPlan: [{ bin: 'B10', kg: 9999 }] }] },
  { status: 'running', startedAt: 1950, outputs: [{ binPlan: [{ bin: 'B09', kg: 7777 }] }] }];
const R = P.fubaDay({ cfgP, stocks, jobs, binEvents, startMs: 1000, endMs: 2000, day: 'd1' });
const b9 = R.bins.find(b => b.id === 'B09'), b10 = R.bins.find(b => b.id === 'B10');
// B09: 20000 + 15000 − 10000 = 25000; fecho 25000 → 0
assert.deepStrictEqual([b9.open, b9.inKg, b9.outKg, b9.expected, b9.close, b9.diff, b9.dayOutKg], [20000, 15000, 10000, 25000, 25000, 0, 10000]);
assert.deepStrictEqual(b9.byDest, { FEM: 8000, bigbag: 2000 });
// B10: 10000 + 0 − 6500 = 3500; fecho 4000 → +500; saiu no dia 7200 (inclui 700 depois da leitura)
assert.deepStrictEqual([b10.open, b10.inKg, b10.outKg, b10.expected, b10.close, b10.diff, b10.dayOutKg], [10000, 0, 6500, 3500, 4000, 500, 7200]);
assert.deepStrictEqual(R.byDest, { FEM: 8000, bigbag: 2000, FRA: 6500, FCM: 700 });
assert.strictEqual(R.dayOutKg, 17200);
assert.deepStrictEqual(R.products.map(p => [p.productId, p.dayOutKg, p.diff]), [['FUBA1', 10000, 0], ['FUBA2', 7200, 500]]);
// B34 sem leitura nem produto: fora da lista de produtos
assert.ok(!R.products.some(p => p.bins.indexOf('B34') >= 0));
// sem leitura de fecho: nada estimado
const R2 = P.fubaDay({ cfgP, stocks: stocks.slice(0, 1), jobs, binEvents, startMs: 1000, endMs: 2000 });
const c9 = R2.bins.find(b => b.id === 'B09');
assert.deepStrictEqual([c9.open, c9.close, c9.expected, c9.diff, c9.dayOutKg], [20000, null, null, null, 10000]);
assert.deepStrictEqual(R2.products.find(p => p.productId === 'FUBA1').missing, ['B09']);
// bin esvaziada entre as leituras: sem esperado
const R3 = P.fubaDay({ cfgP, stocks, jobs, binEvents: binEvents.concat([{ binId: 'B10', type: 'EMPTY', t: 1600 }]), startMs: 1000, endMs: 2000 });
assert.strictEqual(R3.bins.find(b => b.id === 'B10').expected, null);
console.log('fuba daily reconciliation: OK');
