// node tests/week-summary.test.js — total por categoria, resumo das medições do turno e resumo da semana (wsl, 03-12-2026)
const assert = require('assert');
const P = require('../js/prod.js');

// semana segunda a domingo
assert.deepStrictEqual(P.weekDays('2026-12-03'), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
assert.strictEqual(P.weekDays('2026-11-30')[0], '2026-11-30');
assert.strictEqual(P.weekDays('2026-12-06')[0], '2026-11-30');

// medições: só valores numéricos; sem valores → parâmetro fora
const st = P.measureStats([{ values: { moisture: 13 } }, { values: { moisture: 14, fat: null } }, { values: {} }], ['moisture', 'fat']);
assert.deepStrictEqual(st, { moisture: { n: 2, avg: 13.5, min: 13, max: 14 } });

// total por categoria no turno
const log = [
  { uid: 'i1', kind: 'issue', prodDay: '2026-12-01', period: 'D', t: 1, category: 'mechanical', code: 'A01', downtimeMin: 30 },
  { uid: 'i2', kind: 'issue', prodDay: '2026-12-01', period: 'D', t: 2, category: 'mechanical', code: 'A01', downtimeMin: 15 },
  { uid: 'i3', kind: 'issue', prodDay: '2026-12-01', period: 'D', t: 3, category: 'planned', code: 'O01', downtimeMin: 60 },
  { uid: 'i4', kind: 'issue', prodDay: '2026-12-01', period: 'D', t: 4, category: 'weird', code: 'P50', downtimeMin: 5 },
  { uid: 'l1', kind: 'logout', prodDay: '2026-12-01', period: 'D', t: 5, shiftKg: { b1: 100000 } },
  { uid: 'l2', kind: 'logout', prodDay: '2026-12-01', period: 'N', t: 6, shiftKg: { b1: 50000 } },
  { uid: 'l3', kind: 'logout', prodDay: '2026-12-02', period: 'D', t: 7, shiftKg: { b1: null } },
];
const sm = P.shiftSummary('2026-12-01', 'D', [0, 10], { log, jobs: [], now: 10, codes: [] });
assert.deepStrictEqual(sm.byCat, { mechanical: { n: 2, min: 45 }, planned: { n: 1, min: 60 }, other: { n: 1, min: 5 } });
assert.strictEqual(sm.downtimeMin, 110);

// semana: objectivo só onde há plano; B1 só onde há logout com B1; % só dos dias com os dois (nada estimado)
const W = P.weekSummary('2026-12-02', log, d => d === '2026-12-01' ? 200000 : d === '2026-12-02' ? 180000 : null, []);
assert.strictEqual(W.from, '2026-11-30'); assert.strictEqual(W.to, '2026-12-02');
assert.deepStrictEqual(W.rows.map(r => [r.day, r.targetKg, r.b1Kg, r.pct]), [['2026-11-30', null, null, null], ['2026-12-01', 200000, 150000, 75], ['2026-12-02', 180000, null, null]]);
assert.strictEqual(W.targetKg, 380000); assert.strictEqual(W.b1Kg, 150000); assert.strictEqual(W.pct, 75); assert.strictEqual(W.pctDays, 1);
assert.strictEqual(W.downtimeMin, 110); assert.deepStrictEqual(W.byCat, { mechanical: 45, planned: 60, other: 5 });
console.log('week-summary OK');
