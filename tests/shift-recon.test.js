// Zhax 14-12-2026: reconciliação do turno das bins D/M e C/M (logout)
const assert = require('assert');
const P = require('../js/prod.js');
const cfgP = { dirtyBins: [{ id: 'D1' }, { id: 'D2' }], temperedBins: [{ id: 'C1' }] };
const lv = (d1, d2, c1) => ({ D1: { kg: d1, colour: 'Branco', grade: 'G1' }, D2: { kg: d2, colour: 'Amarelo', grade: 'G2' }, C1: { kg: c1, colour: 'Branco', grade: 'G1' } });
const stocks = [{ t: 1000, levels: lv(10000, 5000, 8000) }, { t: 5000, levels: lv(12000, 4000, 9000) }, { t: 9000, levels: lv(1, 1, 1) }];
const moves = [{ type: 'TRANSFER', binId: 'D1', kg: 6000, t: 2000 }, { type: 'TRANSFER', binId: 'D2', kg: 1000, t: 3000 }, { type: 'TRANSFER', binId: 'D1', kg: 999, t: 8000 }];
const login = { t: 1500 }, logout = { t: 6000, shiftKg: { clean: 6000, screenings: 0, b1: 5000 } };
const R = P.shiftReconcile({ cfgP, stocks, moves, login, logout });
// D/M: 15000 + 7000 − 6000 − 0 = 16000; fim 16000
assert.deepStrictEqual([R.dm.start.kg, R.dm.received, R.dm.expected, R.dm.end.kg, R.dm.diff], [15000, 7000, 16000, 16000, 0]);
// C/M: 8000 + 6000 − 5000 = 9000; fim 9000
assert.deepStrictEqual([R.cm.expected, R.cm.end.kg, R.cm.diff], [9000, 9000, 0]);
assert.deepStrictEqual(R.dm.bins.map(b => [b.id, b.start, b.received, b.end, b.change]), [['D1', 10000, 6000, 12000, 2000], ['D2', 5000, 1000, 4000, -1000]]);
assert.deepStrictEqual(R.dm.groups.map(g => [g.colour, g.grade, g.start, g.end]), [['Amarelo', 'G2', 5000, 4000], ['Branco', 'G1', 10000, 12000]]);
// antes do logout: leitura até agora, balanças ainda sem dados → esperado null
const R2 = P.shiftReconcile({ cfgP, stocks, moves, login, logout: null, nowMs: 6000 });
assert.deepStrictEqual([R2.final, R2.dm.end.kg, R2.dm.expected], [false, 16000, null]);
// sem leitura depois do login
const R3 = P.shiftReconcile({ cfgP, stocks: stocks.slice(0, 1), moves, login, logout });
assert.deepStrictEqual([!!R3.dm.start, R3.dm.end, R3.dm.diff], [true, null, null]);
console.log('shift reconciliation (D/M, C/M): OK');
