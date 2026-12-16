// Zhax 16-12-2026: milho limpo = leitura D/M de ontem + recebido dos silos − leitura de hoje; comparado com a balança Limpeza
const assert = require('assert');
const P = require('../js/prod.js');
const cfgP = { dirtyBins: [{ id: 'B01' }, { id: 'B02' }], temperedBins: [{ id: 'B05' }] };
const lv = (a, b) => ({ B01: { kg: a }, B02: { kg: b }, B05: { kg: 1 } });
const stocks = [{ t: 100, prodDay: '2026-12-14', levels: lv(50000, 30000) }, { t: 200, prodDay: '2026-12-15', levels: lv(40000, 20000) }];
const moves = [{ type: 'TRANSFER', binId: 'B01', kg: 100000, t: 150 }, { type: 'TRANSFER', binId: 'B02', kg: 5000, t: 250 }];
const lo = (per, clean, b1) => ({ kind: 'logout', prodDay: '2026-12-14', period: per, t: per === 'D' ? 120 : 140, shiftKg: { clean, screenings: 0, b1 } });
const R = P.reconcile({ day: '2026-12-15', cfgP, stocks, moves, log: [lo('D', 60000, 50000), lo('N', 58000, 49000)] });
// 80 000 + 100 000 − 60 000 = 120 000; Limpeza 118 000 → +2 000; B1 99 000
assert.deepStrictEqual([R.dm.received, R.dm.cleaned, R.dm.clean, R.dm.vsClean, R.scales.b1], [100000, 120000, 118000, 2000, 99000]);
const R2 = P.reconcile({ day: '2026-12-15', cfgP, stocks: stocks.slice(0, 1), moves, log: [] });
assert.deepStrictEqual([R2.dm.cleaned, R2.dm.vsClean], [null, null]);
console.log('maize cleaned (D/M): OK');
