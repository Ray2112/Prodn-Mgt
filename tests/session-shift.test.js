// Zhax 18-12-2026: o turno gravado na amostra manda nos relatórios do dia e do turno
const assert = require('assert');
const L = require('../js/logic.js');
const [s0] = L.prodDayRange('2026-12-18');
const at = h => s0 + (h - 7) * 3600000;
const smp = [{ id: 'a', t: at(19.33), prodDay: '2026-12-18', period: 'D', lineId: 'C', productId: 'p', decision: 'accept' },
  { id: 'b', t: at(20), lineId: 'C', productId: 'p', decision: 'accept' },
  { id: 'c', t: at(7.25) + 86400000, prodDay: '2026-12-18', period: 'N', lineId: 'C', productId: 'p', decision: 'accept' }];
const r = L.dayReport('2026-12-18', smp, [], {});
assert.deepStrictEqual(r.samples.map(x => x.id).sort(), ['a', 'b', 'c']);
assert.deepStrictEqual(L.shiftReport(r, 'D').samples.map(x => x.id), ['a']);
assert.deepStrictEqual(L.shiftReport(r, 'N').samples.map(x => x.id).sort(), ['b', 'c']);
assert.strictEqual(L.recPeriod({ t: at(20) }), 'N');
console.log('session-shift: ok');
