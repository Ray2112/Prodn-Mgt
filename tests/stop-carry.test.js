// Zhax 16-12-2026: paragem em curso → terminada ou pendente no logout (passa ao turno seguinte)
const assert = require('assert');
const P = require('../js/prod.js');
const H = 3600000, S0 = 1000 * H, END = S0 + 12 * H;
const rec = { uid: 'a', kind: 'issue', prodDay: 'd', period: 'D', startT: END - 2 * H, t: END - 2 * H, running: true, endT: null, downtimeMin: null, code: 'A01', category: 'mechanical', description: 'motor', lineId: 'C' };
assert.deepStrictEqual(P.runningStops([rec, { uid: 'b', kind: 'issue', prodDay: 'd', period: 'D', endT: 5 }], 'd', 'D').map(x => x.uid), ['a']);
assert.deepStrictEqual(P.runningStops([rec, { kind: 'void', voids: 'a' }], 'd', 'D'), []);
const f = P.finishStop(rec, END - H);
assert.deepStrictEqual([f.endT, f.downtimeMin, f.running], [END - H, 60, false]);
assert.strictEqual(P.finishStop(rec, END - 3 * H), null, 'end before start');
const c = P.carryStop(rec, END, { uid: 'n', prodDay: 'd', period: 'N' });
assert.deepStrictEqual([c.closed.endT, c.closed.downtimeMin, c.closed.carried, c.closed.carriedTo], [END, 120, true, 'n']);
assert.deepStrictEqual([c.next.uid, c.next.period, c.next.startT, c.next.endT, c.next.running, c.next.continues, c.next.firstStartT, c.next.code, c.next.lineId], ['n', 'N', END, null, true, 'a', END - 2 * H, 'A01', 'C']);
// pendente outra vez no turno seguinte: o início real mantém-se
const c2 = P.carryStop(c.next, END + 12 * H, { uid: 'm' });
assert.deepStrictEqual([c2.closed.downtimeMin, c2.next.firstStartT, c2.next.continues], [720, END - 2 * H, 'n']);
// validação: em curso sem fim é válido, sem minutos
const v = P.validateStop({ category: 'mechanical', code: 'A01', start: END, end: null, fault: 'x', pending: true }, [{ code: 'A01', active: true, tier3: 'Breakdown' }]);
assert.ok(v.errors.indexOf('end') < 0); assert.strictEqual(v.downtimeMin, null);
console.log('stoppage in progress / carried: OK');
