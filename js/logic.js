/* Moagem — Controlo de Qualidade (auto-controlo)
 * Regras de negócio puras (sem DOM). Usado no browser (window.Logic) e em Node (tests).
 * Fonte dos limites: "Maize Product Quality Matrix — FMO / Carrinho", v1.0, 06-10-2026,
 * que adopta os valores SA R.63 (29-01-2016) Table 1. Valores FMO são propostos, não legais.
 */
(function (root) {
  'use strict';

  const VERSION = '2.38.0';
  const DECISIONS = ['record', 'accept', 'warn', 'reject'];   // ordem de gravidade
  const RANK = { record: 0, accept: 1, warn: 2, reject: 3 };
  const CREWS = ['A', 'B', 'C', 'D'];
  const MILL_TYPES = ['maize', 'wheat', 'rice'];
  const PHYSICAL = ['odour', 'colour'];          // v1.8.0: só odor e cor (cor em escala 1–5, 1 = muito boa, 5 = muito má)
  const COLOUR_SCALE = [1, 2, 3, 4, 5];
  // Aviso (não rejeita) a partir deste valor da escala da cor (4 e 5). Zhax, 22-10-2026.
  const COLOUR_WARN_FROM = 4;
  const FREQS = ['hourly', 'shift', 'optional'];
  const HOUR_MS = 3600000;

  // Parâmetros numéricos (unidade). granA/granB = % que passa no crivo indicado (sieve, mm).
  const PARAMS = ['moisture', 'fat', 'fibre', 'granA', 'granB',
    'protein', 'ash', 'starch', 'whiteness', 'specks', 'aflatoxin', 'fumonisin'];
  const UNITS = { moisture: '%', fat: '%', fibre: '%', granA: '%', granB: '%', protein: '%', ash: '%',
    starch: '%', whiteness: 'WI', specks: '/10 cm²', aflatoxin: 'µg/kg', fumonisin: 'mg/kg' };
  const EXTRA = ['protein', 'ash', 'starch', 'whiteness', 'specks', 'aflatoxin', 'fumonisin'];

  // ---------- limites por defeito ----------
  // lo/hi: limites; loOp 'ge'|'gt'; hiOp 'le'|'lt'; loAct/hiAct: 'warn'|'reject';
  // warnLo/warnHi: banda de aviso dentro dos limites; freq; sieve (mm) para granulometria; src: fonte.
  const SA = 'SA R.63', FMO = 'FMO prop.', FEED = 'Ref. ração';
  const moistureHuman = () => ({ hi: 14, hiOp: 'le', hiAct: 'reject', warnHi: 13.5, freq: 'hourly', src: SA + ' (14) / ' + FMO + ' (13,5)' });
  const rec = (freq) => ({ freq: freq || 'optional', src: '' });
  function extras(o) { EXTRA.forEach(k => { o[k] = rec('optional'); }); return o; }

  function defaultProducts() {
    const P = [];
    const add = (id, group, lim) => P.push({ id, group, limits: extras(lim) });
    add('super', 'meal', {
      moisture: moistureHuman(),
      fat: { hi: 1.5, hiOp: 'lt', hiAct: 'reject', freq: 'hourly', src: 'FMO (Zhax 26-10-2026)' },
      fibre: { hi: 0.8, hiOp: 'le', hiAct: 'reject', freq: 'shift', src: SA },
      granA: { sieve: '1.40', lo: 90, loOp: 'ge', loAct: 'reject', freq: 'shift', src: SA },
      granB: { sieve: '0.30', hi: 90, hiOp: 'lt', hiAct: 'reject', freq: 'shift', src: SA }
    });
    add('fuba1', 'meal', {
      moisture: moistureHuman(),
      fat: { hi: 2.5, hiOp: 'lt', hiAct: 'reject', freq: 'hourly', src: 'FMO (Zhax 26-10-2026)' },
      fibre: { hi: 1.2, hiOp: 'le', hiAct: 'reject', freq: 'shift', src: SA },
      granA: { sieve: '1.40', lo: 90, loOp: 'ge', loAct: 'reject', freq: 'shift', src: SA },
      granB: rec('optional')
    });
    add('fuba2', 'meal', {
      moisture: moistureHuman(),
      fat: { hi: 4.0, hiOp: 'lt', hiAct: 'reject', freq: 'hourly', src: 'FMO (Zhax 26-10-2026)' },
      fibre: { hi: 1.2, hiOp: 'le', hiAct: 'reject', freq: 'shift', src: SA },
      granA: { sieve: '1.40', lo: 90, loOp: 'ge', loAct: 'reject', freq: 'shift', src: SA },
      granB: rec('optional')
    });
    add('integral', 'meal', {
      moisture: moistureHuman(),
      fat: { lo: 3.7, loOp: 'ge', loAct: 'warn', freq: 'hourly', src: SA },
      fibre: { lo: 1.8, loOp: 'ge', loAct: 'warn', hi: 2.5, hiOp: 'le', hiAct: 'reject', freq: 'shift', src: SA },
      granA: { sieve: '2.36', lo: 90, loOp: 'ge', loAct: 'reject', freq: 'shift', src: SA },
      granB: rec('optional')
    });
    add('animal', 'feed', {
      moisture: { hi: 13, hiOp: 'le', hiAct: 'reject', freq: 'hourly', src: FEED },
      fat: rec('hourly'), fibre: rec('shift'), granA: rec('optional'), granB: rec('optional')
    });
    const grits = (id, coarse, fine) => add(id, 'grits', {
      moisture: moistureHuman(),
      fat: { hi: 1.5, hiOp: 'le', hiAct: 'reject', freq: 'hourly', src: SA },
      fibre: { hi: 0.8, hiOp: 'le', hiAct: 'reject', freq: 'shift', src: SA },
      granA: { sieve: coarse, lo: 90, loOp: 'ge', loAct: 'reject', freq: 'hourly', src: SA },
      granB: { sieve: fine, hi: 5, hiOp: 'le', hiAct: 'reject', freq: 'hourly', src: SA }
    });
    grits('brew_grits', '4.0', '0.50');
    grits('snack_grits', '2.0', '0.850');
    grits('maize_rice', '4.0', '1.18');
    return P;
  }

  function defaultConfig() {
    return {
      millType: 'maize',
      lines: [{ id: 'C', name: 'Moinho C' }, { id: 'D', name: 'Moinho D' }],
      graceMin: 10,          // tolerância antes de "em atraso" (definição da app, não do documento)
      products: { maize: defaultProducts(), wheat: [], rice: [] }
    };
  }

  // ---------- números ----------
  // Aceita "13,5", "13.5", " 13 ". Devolve null se vazio, NaN se inválido.
  function num(v) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    let s = String(v).trim().replace(/\s+/g, '');
    if (s === '') return null;
    if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
    if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function pct(v) {
    const n = num(v);
    if (n === null || isNaN(n)) return n;
    return (n < 0 || n > 100) ? NaN : n;
  }

  // ---------- avaliação ----------
  function hasLimits(L) {
    return !!L && [L.lo, L.hi, L.warnLo, L.warnHi].some(x => x !== null && x !== undefined && x !== '');
  }
  const isNum = x => typeof x === 'number' && isFinite(x);

  // Devolve {decision, reason} ; reason: 'hi'|'lo'|'warnHi'|'warnLo'|null
  function evalParam(v, L) {
    if (v === null || v === undefined) return { decision: null, reason: null };
    if (!hasLimits(L)) return { decision: 'record', reason: null };
    if (isNum(L.hi)) {
      const fail = L.hiOp === 'lt' ? !(v < L.hi) : !(v <= L.hi);
      if (fail) return { decision: L.hiAct === 'warn' ? 'warn' : 'reject', reason: 'hi' };
    }
    if (isNum(L.lo)) {
      const fail = L.loOp === 'gt' ? !(v > L.lo) : !(v >= L.lo);
      if (fail) return { decision: L.loAct === 'reject' ? 'reject' : 'warn', reason: 'lo' };
    }
    if (isNum(L.warnHi) && v > L.warnHi) return { decision: 'warn', reason: 'warnHi' };
    if (isNum(L.warnLo) && v < L.warnLo) return { decision: 'warn', reason: 'warnLo' };
    return { decision: 'accept', reason: null };
  }

  function worst(list) {
    let w = null;
    list.forEach(d => { if (d && (w === null || RANK[d] > RANK[w])) w = d; });
    return w;
  }

  // values: {moisture: '13,2', ...}; physical: {odour:'ok'|'abn'|null,...}
  // Devolve {values (números), results{param:{decision,reason}}, physical, decision, errors[], failures[]}
  function evaluateSample(product, rawValues, physical) {
    const errors = [], values = {}, results = {}, failures = [];
    PARAMS.forEach(p => {
      const raw = rawValues ? rawValues[p] : null;
      const n = (p === 'specks' || p === 'aflatoxin' || p === 'fumonisin' || p === 'whiteness') ? num(raw) : pct(raw);
      if (n !== null && isNaN(n)) { errors.push({ field: p, code: 'invalid' }); return; }
      if (n !== null && n < 0) { errors.push({ field: p, code: 'invalid' }); return; }
      if (n === null) return;
      values[p] = n;
      const r = evalParam(n, product.limits[p]);
      results[p] = r;
      if (r.decision === 'warn' || r.decision === 'reject') failures.push({ param: p, value: n, decision: r.decision, reason: r.reason });
    });
    const phys = {};
    let physAny = false, physAbn = [];
    PHYSICAL.forEach(k => {
      const v = physical ? physical[k] : null;
      if (k === 'colour') { const c = Number(v); if (v !== null && v !== '' && Number.isInteger(c) && COLOUR_SCALE.indexOf(c) >= 0) { phys[k] = c; physAny = true; } return; }
      if (v === 'ok' || v === 'abn') { phys[k] = v; physAny = true; if (v === 'abn') physAbn.push(k); }
    });
    if (physAny && PHYSICAL.some(k => !phys[k])) errors.push({ field: 'physical', code: 'incomplete' });
    physAbn.forEach(k => failures.push({ param: k, value: 'abn', decision: 'reject', reason: 'physical' }));
    const colourWarn = isNum(phys.colour) && COLOUR_WARN_FROM !== null && phys.colour >= COLOUR_WARN_FROM;
    if (colourWarn) failures.push({ param: 'colour', value: phys.colour, decision: 'warn', reason: 'physical' });
    if (!Object.keys(values).length && !physAny && !errors.length) errors.push({ field: 'all', code: 'empty' });

    const ds = Object.values(results).map(r => r.decision);
    if (physAny) ds.push(physAbn.length ? 'reject' : 'accept');
    if (colourWarn) ds.push('warn');
    let decision = worst(ds) || 'record';
    return { values, results, physical: physAny ? phys : null, decision, errors, failures };
  }

  // ---------- turnos e dia de produção ----------
  const pad = n => String(n).padStart(2, '0');
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  // Dia de produção = data das 07:00 que iniciaram o período 07:00–07:00
  function prodDay(t) {
    const d = new Date(t);
    if (d.getHours() < 7) d.setDate(d.getDate() - 1);
    return ymd(d);
  }
  function prodDayRange(day) {   // 'YYYY-MM-DD' → [start, end) em ms (hora local)
    const [y, m, dd] = day.split('-').map(Number);
    const s = new Date(y, m - 1, dd, 7, 0, 0, 0);
    const e = new Date(y, m - 1, dd + 1, 7, 0, 0, 0);
    return [s.getTime(), e.getTime()];
  }
  // Turno: 'D' 07–19, 'N' 19–07. Devolve {period, start, end, day}
  function shiftOf(t) {
    const d = new Date(t), h = d.getHours();
    const day = prodDay(t);
    const [y, m, dd] = day.split('-').map(Number);
    if (h >= 7 && h < 19) return { period: 'D', start: new Date(y, m - 1, dd, 7).getTime(), end: new Date(y, m - 1, dd, 19).getTime(), day };
    return { period: 'N', start: new Date(y, m - 1, dd, 19).getTime(), end: new Date(y, m - 1, dd + 1, 7).getTime(), day };
  }

  // ---------- frequências / atrasos ----------
  // samples: amostras efectivas da linha (qualquer produto), runningSince: ms do arranque/mudança de produto
  function dueStatus(product, samples, runningSince, now, graceMin) {
    const grace = (isNum(graceMin) ? graceMin : 10) * 60000;
    const out = { hourly: [], shift: [] };
    const sh = shiftOf(now);
    PARAMS.concat(['physical']).forEach(p => {
      const L = p === 'physical' ? { freq: 'hourly' } : product.limits[p];
      if (!L || (L.freq !== 'hourly' && L.freq !== 'shift')) return;
      const has = s => p === 'physical' ? !!s.physical : (s.values && s.values[p] !== undefined);
      const relevant = samples.filter(s => s.productId === product.id && s.t >= runningSince && has(s));
      const last = relevant.reduce((m, s) => Math.max(m, s.t), 0);
      if (L.freq === 'hourly') {
        const base = last || runningSince;
        const due = base + HOUR_MS;
        out.hourly.push({ param: p, last: last || null, due, overdue: now > due + grace, dueNow: now >= due });
      } else {
        const from = Math.max(sh.start, runningSince);
        const done = relevant.some(s => s.t >= from);
        out.shift.push({ param: p, done, shiftEnd: sh.end });
      }
    });
    return out;
  }

  // ---------- retenções (hold) ----------
  // status: 'open' (precisa acção) → 'action' (aguarda re-amostra) → 'closed'
  // v1.5.0: a linha pode fazer vários produtos. A retenção é da linha, mas só fecha quando CADA produto rejeitado
  // tem uma re-amostra aceite/aviso depois da acção correctiva (uma amostra boa de outro produto não liberta).
  function holdAfterSample(hold, sample) {
    if (!hold || hold.status === 'closed' || sample.lineId !== hold.lineId) return hold;
    const h = JSON.parse(JSON.stringify(hold));
    h.samples = (h.samples || []).concat([sample.id]);
    h.rejectedProducts = Array.isArray(h.rejectedProducts) && h.rejectedProducts.length ? h.rejectedProducts : (h.productId ? [h.productId] : []);
    h.clearedProducts = Array.isArray(h.clearedProducts) ? h.clearedProducts : [];
    if (sample.decision === 'reject') {
      h.status = 'open';
      h.reasons = (h.reasons || []).concat(sample.failures.filter(f => f.decision === 'reject').map(f => f.param));
      if (h.rejectedProducts.indexOf(sample.productId) < 0) h.rejectedProducts.push(sample.productId);
      h.clearedProducts = h.clearedProducts.filter(p => p !== sample.productId);
    } else if (h.status === 'action' && (sample.decision === 'accept' || sample.decision === 'warn')) {
      if (h.rejectedProducts.indexOf(sample.productId) >= 0 && h.clearedProducts.indexOf(sample.productId) < 0) h.clearedProducts.push(sample.productId);
      if (h.rejectedProducts.every(p => h.clearedProducts.indexOf(p) >= 0)) { h.status = 'closed'; h.closedAt = sample.t; h.closedBySample = sample.id; }
    }
    return h;
  }
  function addHoldAction(hold, action) {
    if (!hold || hold.status === 'closed') throw new Error('hold-closed');
    if (!action || !String(action.text || '').trim() || !String(action.by || '').trim()) throw new Error('action-required');
    const h = JSON.parse(JSON.stringify(hold));
    h.actions = (h.actions || []).concat([{ at: action.at, by: String(action.by).trim(), text: String(action.text).trim() }]);
    h.status = 'action';
    return h;
  }
  function newHold(sample) {
    return {
      lineId: sample.lineId, productId: sample.productId, openedAt: sample.t, openedBySample: sample.id,
      status: 'open', reasons: sample.failures.filter(f => f.decision === 'reject').map(f => f.param),
      actions: [], samples: [sample.id], crew: sample.crew
    };
  }

  // ---------- correcções ----------
  // Amostras nunca são editadas: uma correcção é um novo registo com correctsId. Devolve só as efectivas.
  function effective(samples) {
    const superseded = new Set(samples.filter(s => s.correctsId).map(s => s.correctsId));
    return samples.filter(s => !superseded.has(s.id));
  }

  // ---------- avisos de CQ (v2.6.0) ----------
  // Zhax, 12-11-2026: um resultado fora do limite é só um aviso (sem retenção). O aviso fica aberto até:
  //  - uma amostra posterior da mesma linha e produto com resultado aceite (correcção ou nova amostra), ou
  //  - uma explicação do Chief Miller / supervisor de CQ / Production Manager (clears: Set de chaves 'qc:<id>').
  function openQcWarnings(samples, clears, fromT) {
    const eff = effective(samples || []);
    const cl = clears || new Set();
    return eff.filter(s => (s.decision === 'warn' || s.decision === 'reject') && (!isFinite(fromT) || s.t >= fromT) && !cl.has('qc:' + s.id)
      && !eff.some(o => o.lineId === s.lineId && o.productId === s.productId && o.t > s.t && (o.decision === 'accept' || o.decision === 'record')))
      .sort((a, b) => b.t - a.t);
  }
  // Amostra registada mais de 60 min depois da hora de amostragem: fica marcada como tardia (aceite).
  const LATE_ENTRY_MIN = 60, MAX_BACK_DAYS = 7;
  const isLateEntry = (t, savedAt) => isFinite(t) && isFinite(savedAt) && savedAt - t > LATE_ENTRY_MIN * 60000;

  // ---------- edição de limites ----------
  const LIMIT_FIELDS = ['lo', 'hi', 'warnLo', 'warnHi'];
  // Valida um conjunto de limites de um parâmetro. Devolve lista de códigos de erro.
  function validateLimit(L) {
    const e = [];
    LIMIT_FIELDS.forEach(f => { if (L[f] !== null && L[f] !== undefined && !isNum(L[f])) e.push(f + ':invalid'); });
    if (isNum(L.lo) && isNum(L.hi) && L.lo > L.hi) e.push('lo>hi');
    if (isNum(L.warnHi) && isNum(L.hi) && L.warnHi > L.hi) e.push('warnHi>hi');
    if (isNum(L.warnLo) && isNum(L.lo) && L.warnLo < L.lo) e.push('warnLo<lo');
    if (isNum(L.warnLo) && isNum(L.warnHi) && L.warnLo > L.warnHi) e.push('warnLo>warnHi');
    if (L.freq && FREQS.indexOf(L.freq) < 0) e.push('freq:invalid');
    if (L.loOp && ['ge', 'gt'].indexOf(L.loOp) < 0) e.push('loOp:invalid');
    if (L.hiOp && ['le', 'lt'].indexOf(L.hiOp) < 0) e.push('hiOp:invalid');
    return e;
  }
  // Diferenças entre limites antigos e novos (para auditoria)
  function limitDiff(oldL, newL) {
    const d = [];
    LIMIT_FIELDS.concat(['freq', 'loAct', 'hiAct', 'loOp', 'hiOp']).forEach(f => {
      // por defeito: acção abaixo = aviso, acima = rejeita; mínimo ≥, máximo ≤ (v1.6.0: operadores editáveis e registados)
      const dflt = { loAct: 'warn', hiAct: 'reject', loOp: 'ge', hiOp: 'le' }[f] || null;
      const norm = v => (v === undefined || v === null) ? dflt : v;
      const a = norm(oldL[f]), b = norm(newL[f]);
      if (a !== b) d.push({ field: f, old: a, new: b });
    });
    return d;
  }

  // ---------- relatório diário ----------
  function stats(arr) {
    if (!arr.length) return { n: 0, avg: null, min: null, max: null };
    const sum = arr.reduce((a, b) => a + b, 0);
    return { n: arr.length, avg: Math.round(sum / arr.length * 100) / 100, min: Math.min(...arr), max: Math.max(...arr) };
  }
  // Zhax 18-12-2026: o turno gravado no registo (login → logout) manda; registos antigos sem turno, pela hora
  const recDay = x => (x && typeof x.prodDay === 'string' && x.prodDay) || prodDay(x.t);
  const recPeriod = x => (x && (x.period === 'D' || x.period === 'N') && x.period) || shiftOf(x.t).period;
  function dayReport(day, allSamples, holds, cfg) {
    const [s, e] = prodDayRange(day);
    const samples = effective(allSamples).filter(x => recDay(x) === day).sort((a, b) => a.t - b.t);
    const groups = {};
    samples.forEach(x => {
      const k = x.lineId + '|' + x.productId + '|' + recPeriod(x);
      (groups[k] = groups[k] || []).push(x);
    });
    const summary = Object.keys(groups).sort().map(k => {
      const [lineId, productId, period] = k.split('|');
      const g = groups[k];
      const count = d => g.filter(x => x.decision === d).length;
      const hours = new Set(g.filter(x => x.values && x.values.moisture !== undefined).map(x => new Date(x.t).getHours())).size;
      const st = p => stats(g.filter(x => x.values && x.values[p] !== undefined).map(x => x.values[p]));
      return { lineId, productId, period, crews: [...new Set(g.map(x => x.crew))].join('/'), n: g.length,
        accept: count('accept'), warn: count('warn'), reject: count('reject'), record: count('record'),
        hoursWithMoisture: hours, moisture: st('moisture'), fat: st('fat'), fibre: st('fibre'), granA: st('granA'), granB: st('granB') };
    });
    const dayHolds = (holds || []).filter(h => h.openedAt < e && (!h.closedAt || h.closedAt >= s))
      .map(h => Object.assign({}, h, { durationMin: Math.round(((h.closedAt || Math.min(e, Date.now())) - h.openedAt) / 60000) }));
    const alerts = samples.filter(x => x.decision === 'warn' || x.decision === 'reject');
    return { day, start: s, end: e, samples, summary, holds: dayHolds, alerts,
      totals: { n: samples.length, accept: samples.filter(x => x.decision === 'accept').length,
        warn: samples.filter(x => x.decision === 'warn').length, reject: samples.filter(x => x.decision === 'reject').length } };
  }

  // v2.10.0 (Zhax, 14-11-2026): relatório de um só turno — o relatório do dia cortado a 07–19 (D) ou 19–07 (N)
  function shiftReport(r, period) {
    if (period !== 'D' && period !== 'N') return r;
    const mid = r.start + 12 * 3600000, s = period === 'D' ? r.start : mid, e = period === 'D' ? mid : r.end;
    const samples = r.samples.filter(x => recPeriod(x) === period);
    return Object.assign({}, r, { start: s, end: e, period, samples, summary: r.summary.filter(g => g.period === period),
      holds: r.holds.filter(h => h.openedAt < e && (!h.closedAt || h.closedAt >= s)), alerts: samples.filter(x => x.decision === 'warn' || x.decision === 'reject'),
      totals: { n: samples.length, accept: samples.filter(x => x.decision === 'accept').length, warn: samples.filter(x => x.decision === 'warn').length, reject: samples.filter(x => x.decision === 'reject').length } });
  }

  // ---------- mestre partilhado de limites (ficheiro confidencial — nunca no repositório) ----------
  // version = instante ISO em que os limites foram publicados; compara-se como texto (ordem cronológica).
  // Distribuído à mão no registo de cada telemóvel. Só uma versão mais nova do que a em vigor é aplicada.
  const LIMITS_MASTER_APP = 'mill-qc-limits';
  const ISO_INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
  function limitsMasterFile(cfg, version, issuedAt) {
    const list = (cfg.products && cfg.products[cfg.millType]) || [];
    return { app: LIMITS_MASTER_APP, format: 1, version: version, issuedAt: issuedAt, millType: cfg.millType, products: JSON.parse(JSON.stringify(list)) };
  }
  function validLimitsMaster(m) {
    const errors = [];
    if (!m || typeof m !== 'object') return { ok: false, errors: ['not-object'] };
    if (m.app !== LIMITS_MASTER_APP || m.format !== 1) errors.push('wrong-file');
    if (typeof m.version !== 'string' || !ISO_INSTANT_RE.test(m.version)) errors.push('bad-version');
    if (MILL_TYPES.indexOf(m.millType) < 0) errors.push('bad-mill');
    if (!Array.isArray(m.products) || !m.products.length) errors.push('no-products');
    else m.products.forEach(p => {
      if (!p || typeof p.id !== 'string' || !p.id) { errors.push('product-id'); return; }
      if (!p.limits || typeof p.limits !== 'object') { errors.push('limits:' + p.id); return; }
      PARAMS.forEach(k => { const lim = p.limits[k]; if (lim && validateLimit(lim).length) errors.push(p.id + '.' + k); });
    });
    return { ok: errors.length === 0, errors: errors };
  }
  // 'apply' = primeira versão ou mais nova; 'same' = igual; 'older' = mais antiga (não aplicar).
  function limitsVersionStatus(current, incoming) {
    if (!current) return 'apply';
    if (incoming === current) return 'same';
    return incoming > current ? 'apply' : 'older';
  }
  // Aplica o mestre à configuração. Devolve { cfg, status, changes } (cfg inalterada se não for aplicado).
  function applyLimitsMaster(cfg, m) {
    const v = validLimitsMaster(m);
    if (!v.ok) throw new Error('invalid-master:' + v.errors.join(','));
    if (m.millType !== cfg.millType) throw new Error('mill-mismatch');
    const status = limitsVersionStatus(cfg.limitsVersion, m.version);
    if (status !== 'apply') return { cfg: cfg, status: status, changes: [] };
    const current = (cfg.products && cfg.products[cfg.millType]) || [];
    const changes = [];
    m.products.forEach(np => {
      const op = current.find(p => p.id === np.id);
      PARAMS.forEach(k => {
        const oldL = (op && op.limits && op.limits[k]) || {}, newL = (np.limits && np.limits[k]) || {};
        limitDiff(oldL, newL).forEach(d => changes.push({ productId: np.id, param: k, field: d.field, old: d.old, new: d.new }));
      });
    });
    const next = JSON.parse(JSON.stringify(cfg));
    next.products[cfg.millType] = JSON.parse(JSON.stringify(m.products));
    next.limitsVersion = m.version;
    return { cfg: next, status: status, changes: changes };
  }

  // ---------- chaves de registo (UUID) ----------
  // Lojas de CQ com chave 'id' = UUID v4 (texto). Antes eram números autoincrement, só válidos neste telemóvel.
  const QC_KEYED = ['samples', 'holds', 'alerts', 'limitChanges', 'reports'];
  function newId(rnd) {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    const r = rnd || Math.random;
    let s = '';
    for (let i = 0; i < 36; i++) {
      if (i === 8 || i === 13 || i === 18 || i === 23) s += '-';
      else if (i === 14) s += '4';
      else if (i === 19) s += (8 + Math.floor(r() * 4)).toString(16);
      else s += Math.floor(r() * 16).toString(16);
    }
    return s;
  }
  // Código curto mostrado ao utilizador (8 hex do UUID). O UUID completo fica no registo e na cópia de segurança.
  function shortId(id) { return id === undefined || id === null ? '' : String(id).replace(/-/g, '').slice(0, 8); }
  // Migração de chaves numéricas → UUID, com reescrita das referências:
  //   samples.correctsId · holds.samples[] / openedBySample / closedBySample · alerts.sampleId
  // Entrada: {samples, holds, alerts, limitChanges, reports} (ids numéricos ou já UUID). Saída: {data, warnings}.
  // Idempotente: ids de texto mantêm-se. Referências sem registo correspondente ficam tal como estão e são listadas em warnings.
  function qcUpgradeKeys(input, rnd) {
    const maps = {};
    QC_KEYED.forEach(s => { maps[s] = new Map(); });
    const data = {};
    QC_KEYED.forEach(s => {
      data[s] = (input[s] || []).filter(r => r && typeof r === 'object').map(r => {
        const oldId = r.id;
        const id = (typeof oldId === 'string' && oldId) ? oldId : newId(rnd);
        if (oldId !== undefined && oldId !== null) maps[s].set(String(oldId), id);
        return Object.assign({}, r, { id });
      });
    });
    const warnings = [];
    const ref = v => {
      const k = String(v);
      if (maps.samples.has(k)) return maps.samples.get(k);
      warnings.push('ref:' + k);
      return v;
    };
    data.samples.forEach(r => { if (r.correctsId !== undefined && r.correctsId !== null) r.correctsId = ref(r.correctsId); });
    data.holds.forEach(r => {
      ['openedBySample', 'closedBySample'].forEach(k => { if (r[k] !== undefined && r[k] !== null) r[k] = ref(r[k]); });
      if (Array.isArray(r.samples)) r.samples = r.samples.map(ref);
    });
    data.alerts.forEach(r => { if (r.sampleId !== undefined && r.sampleId !== null) r.sampleId = ref(r.sampleId); });
    return { data, warnings };
  }

  // ---------- cópia de segurança ----------
  function validBackup(o) {
    if (!o || typeof o !== 'object' || o.app !== 'mill-qc' || typeof o.format !== 'number') return false;
    if (!Array.isArray(o.samples) || !Array.isArray(o.holds)) return false;
    const okS = o.samples.every(s => s && typeof s.t === 'number' && typeof s.lineId === 'string' &&
      typeof s.productId === 'string' && DECISIONS.indexOf(s.decision) >= 0 && (s.crew === undefined || CREWS.indexOf(s.crew) >= 0));
    const okH = o.holds.every(h => h && typeof h.lineId === 'string' && ['open', 'action', 'closed'].indexOf(h.status) >= 0);
    return okS && okH;
  }

  function findProduct(cfg, id) {
    const list = (cfg.products && cfg.products[cfg.millType]) || [];
    return list.find(p => p.id === id) || null;
  }

  // Turma pela rotação de 12 h (Zhax, 14-10-2026): 14-10 07–19 = C; 14-10 19–07 = B; 15-10 D = A; 15-10 N = C;
  // 16-10 D = D; 16-10 N = A; 17-10 D = B. Ciclo de 8 turnos que se repete. O 8.º (17-10 N = D) é INFERIDO — confirmar.
  const CREW_CYCLE = ['C', 'B', 'A', 'C', 'D', 'A', 'B', 'D'];
  const CREW_ANCHOR_MS = new Date(2026, 9, 14, 7, 0).getTime();
  function crewOfTime(t) {
    const day = prodDay(t), h = new Date(t).getHours();
    const [y, m, dd] = day.split('-').map(Number);
    const start = h >= 7 && h < 19 ? new Date(y, m - 1, dd, 7) : new Date(y, m - 1, dd, 19);
    const slot = Math.round((start.getTime() - CREW_ANCHOR_MS) / (12 * 3600000));
    return CREW_CYCLE[((slot % 8) + 8) % 8];
  }
  // Contrato de dados v1: campos em todo o registo. Só preenche o que falta (nunca sobrescreve valores existentes).
  // isNew: createdAt só é definido em registos novos. ctx: {deviceId, operatorId, test, now}
  const CONTRACT_VERSION = 1;
  function stampContract(obj, ctx, isNew) {
    const out = Object.assign({}, obj);
    if (!out.schemaVersion) out.schemaVersion = CONTRACT_VERSION;
    if (!out.appVersion) out.appVersion = VERSION;
    if (!out.deviceId && ctx && ctx.deviceId) out.deviceId = ctx.deviceId;
    if (isNew && !out.createdAt) out.createdAt = (ctx && ctx.now) || new Date().toISOString();
    if (out.operatorId === undefined) out.operatorId = (ctx && ctx.operatorId) || null;
    if (out.test === undefined) out.test = !!(ctx && ctx.test);
    if (out.uploadedAt === undefined) out.uploadedAt = null;
    // turno = dia de produção + período (D 07:00–19:00, N 19:00–07:00); só para registos com hora
    if (out.shift === undefined) {
      const ts = typeof out.t === 'number' ? out.t : (out.openedAt ? Date.parse(out.openedAt) : NaN);
      if (isFinite(ts)) { out.shift = prodDay(ts) + '/' + shiftOf(ts).period; if (out.crew === undefined) out.crew = crewOfTime(ts); }
      if (out.crew === undefined) out.crew = null;
    }
    return out;
  }
  // Leituras dentro de um trabalho: chave 'uuid' (versões ≤1.4.0) passa a 'uid'; leituras sem chave recebem uma.
  // Devolve o mesmo objecto se nada mudar; senão uma cópia do trabalho com as leituras corrigidas.
  function normalizeReadings(job, newKey) {
    if (!job || !Array.isArray(job.readings)) return job;
    let changed = false;
    const readings = job.readings.map(r => {
      const hasUuid = Object.prototype.hasOwnProperty.call(r, 'uuid');
      if (r.uid && !hasUuid) return r;
      changed = true;
      const rest = Object.assign({}, r); delete rest.uuid;
      if (!rest.uid) rest.uid = (hasUuid && r.uuid) || newKey();
      return rest;
    });
    return changed ? Object.assign({}, job, { readings }) : job;
  }
  const api = { openQcWarnings, isLateEntry, LATE_ENTRY_MIN, MAX_BACK_DAYS, VERSION, DECISIONS, RANK, CREWS, MILL_TYPES, PHYSICAL, COLOUR_SCALE, PARAMS, EXTRA, UNITS, FREQS,
    defaultProducts, defaultConfig, num, pct, evalParam, hasLimits, evaluateSample, worst,
    prodDay, prodDayRange, shiftOf, recDay, recPeriod, ymd, dueStatus, newHold, holdAfterSample, addHoldAction,
    effective, validateLimit, limitDiff, dayReport, shiftReport, validBackup, findProduct,
    QC_KEYED, newId, shortId, qcUpgradeKeys, CREW_CYCLE, crewOfTime, CONTRACT_VERSION, stampContract, normalizeReadings,
    LIMITS_MASTER_APP, limitsMasterFile, validLimitsMaster, limitsVersionStatus, applyLimitsMaster };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== 'undefined' ? window : this);
