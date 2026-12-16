// Zhax 16-12-2026: fuba transferida = abertura (manhã do dia) + produzido (Flour 1 + Flour 2) − fecho (manhã do dia seguinte)
const assert = require('assert');
const P = require('../js/prod.js');
const cfgP = { bins: [{ id: 'B09' }, { id: 'B10' }, { id: 'B34' }] };
const L = (a, b) => ({ B09: { kg: a, productId: 'fuba1' }, B10: { kg: b, productId: 'fuba2' } });
const stocks = [{ t: 1000, prodDay: 'd1', levels: L(20000, 10000) }, { t: 1500, prodDay: 'd1', levels: L(99, 99) },   // a 2.ª leitura do dia não conta
  { t: 2100, prodDay: '2026-12-16', levels: L(25000, 4000) }];
const day = '2026-12-15';
stocks[0].prodDay = day; stocks[1].prodDay = day;
const binEvents = [{ binId: 'B09', type: 'OUT', kg: 8000, dest: 'FEM', productId: 'fuba1', t: 1200 }, { binId: 'B10', type: 'OUT', kg: 6500, dest: 'FRA', productId: 'fuba2', t: 1300 },
  { binId: 'B09', type: 'OUT', kg: 999, dest: 'FEM', t: 1400, voidedBy: 'x' }, { binId: 'B10', type: 'OUT', kg: 50, dest: 'FRA', t: 2500 }];
const log = [{ kind: 'logout', prodDay: day, period: 'D', t: 1500, shiftKg: { flour1: 6000, flour2: 2000 } }, { kind: 'logout', prodDay: day, period: 'N', t: 1900, shiftKg: { flour1: 5000, flour2: 2000 } }];
const R = P.fubaDay({ day, cfgP, stocks, binEvents, log, startMs: 1000, endMs: 2000 });
// 30 000 + 15 000 − 29 000 = 16 000 transferida; registada 14 500 → +1 500
assert.deepStrictEqual([R.open, R.produced, R.close, R.transferred, R.recorded, R.diff], [30000, 15000, 29000, 16000, 14500, 1500]);
assert.deepStrictEqual(R.byDest, { FEM: 8000, FRA: 6500 });
assert.deepStrictEqual(R.byProduct, { fuba1: 8000, fuba2: 6500 });
assert.deepStrictEqual(R.missing, []);
assert.deepStrictEqual(R.bins.map(b => b.id), ['B09', 'B10']);
// produzido do relatório (SCADA/OEE) substitui as balanças
assert.strictEqual(P.fubaDay({ day, cfgP, stocks, binEvents, log: [], startMs: 1000, endMs: 2000, producedKg: 20000 }).transferred, 21000);
// sem o logout da noite: produzido em falta
const R2 = P.fubaDay({ day, cfgP, stocks, binEvents, log: log.slice(0, 1), startMs: 1000, endMs: 2000 });
assert.deepStrictEqual([R2.produced, R2.transferred, R2.recorded], [null, null, 14500]);
// sem leitura do dia seguinte
const R3 = P.fubaDay({ day, cfgP, stocks: stocks.slice(0, 2), binEvents, log, startMs: 1000, endMs: 2000 });
assert.deepStrictEqual([R3.close, R3.transferred, R3.missing], [null, null, ['B09', 'B10']]);
console.log('fuba daily reconciliation: OK');
