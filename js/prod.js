/* Moagem — Produção (ordens de produção, silos de produto, diário de turno).
 * Regras de negócio puras (sem DOM). Browser: window.Prod · Node: module.exports.
 * Dados fornecidos por Zhax (08-10-2026): linhas C 500 t/dia e D 300 t/dia; molhador máx. 2 500 L/h;
 * água calculada sobre o grão sujo; silos de produto: 34, 35 (60 t), 40, 43–47 (188 t); linhas: foto "Flour Silos".
 * Mistura de cores/graus permitida com autorização de supervisor; humidade do milho registada em cada turno.
 * v1.4.0 (Zhax, 09-10-2026): não há receita fixa. A receita (cores e graus) e a extracção alvo são
 * introduzidas pelo chefe de turno em cada ordem, conforme a matéria-prima e os produtos pedidos.
 * Conteúdo fora da receita da ordem fica registado como aviso (não bloqueia, sem autorização).
 * v1.5.0 (Zhax, 09-10-2026): uma ordem pode fazer vários produtos ao mesmo tempo (ex.: Fuba 2 + grits cervejeira),
 * sem limite fixo. Cada produto tem a sua quantidade alvo e os seus silos de produto; só o produto principal (1.º) tem extracção, e o grão = quantidade ÷ extracção (v1.8.0).
 */
(function (root) {
  'use strict';

  const VERSION = '2.38.0';
  const COLOURS = ['Amarelo', 'Branco'];
  const MZ_TYPES = ['Branco', 'Amarelo', 'Mistura'];   // v2.18.0 (Zhax, 26-11-2026): tipo nas bins D/M e C/M — branco, amarelo, mistura
  const SILO_GRADES = ['G1', 'G2', 'OFF', 'PRI'];          // designações da app de Silos (REJ nunca vai a moagem)
  // Códigos de paragem FMO — fonte: 2026-09-30_FMO_Downtime_Codes_v2.xlsx (folha Folha1), autorizado por Zhax (14-10-2026).
  // [código, nome, Tier 3, tratamento OEE] como no ficheiro. P17: nome 'FUBA BIN FULL' definido por Zhax (no ficheiro: FLOUR BIN FILLING).
  // Colunas V1, V2 e Decisão foram retiradas no ficheiro (só ficam na folha de arquivo; não usar para reporting).
  const DOWNTIME_SOURCE = '/Parameters/Downtime Codes v3.xlsx (Dropbox) — decisões do dono 2026-11-05: P17 mantido, P25 removido, P06/O04 nomes v3, P24 Process, P16/P19/O04 Other (2026-11-09)';
  const OLD_DOWNTIME_SOURCES = ['2026-09-30_FMO_Downtime_Codes_v2.xlsx (Folha1)', 'Downtime Codes v2 (Zhax, 09-10-2026)', 'Downtime_Codes.xlsx (08-10-2026)'];   // listas anteriores (substituídas automaticamente se nunca editadas)
  const DOWNTIME_CODES = [
    ["P01", "PRODUCTION START-UP", "Process", "Counted as loss"],
    ["A01", "SCALES", "Breakdown", "Counted as loss"],
    ["O01", "MANAGEMENT AUTHORIZATION", "Other", "Excluded - Planned"],
    ["P02", "PRODUCTION COMPLETION", "Process", "Counted as loss"],
    ["A02", "ASPIRATION FAN", "Breakdown", "Counted as loss"],
    ["O02", "FUMIGATION", "Other", "Excluded - Planned"],
    ["P03", "PRODUCTION CHANGEOVER", "Process", "Counted as loss"],
    ["A03", "PNEUMATIC FAN", "Breakdown", "Counted as loss"],
    ["O03", "SCHEDULED MAINTENANCE", "Other", "Excluded - Planned"],
    ["P04", "LOOSE BELTS", "Process", "Counted as loss"],
    ["A04", "FLOUR CIRCUIT", "Breakdown", "Counted as loss"],
    ["O04", "POWER FAILURE", "Other", "Excluded - External"],
    ["P05", "LEVEL PROBE TRIP", "Process", "Counted as loss"],
    ["A05", "SASSORES", "Breakdown", "Counted as loss"],
    ["O05", "SPECIAL PROJECTS", "Other", "Excluded - Planned"],
    ["P06", "ROLLER CHANGE", "Process", "Excluded - Planned"],
    ["A06", "AIRLOCK LINE", "Breakdown", "Counted as loss"],
    ["O06", "SCHEDULED REPAIRS", "Other", "Excluded - Planned"],
    ["P07", "BRAN BIN FILLING", "Process", "Counted as loss"],
    ["A07", "MILLS", "Breakdown", "Counted as loss"],
    ["O07", "PREVENTIVE MAINTENANCE PLAN COMPLIANCE", "Other", "Excluded - Planned"],
    ["P08", "ENTOLETER FILLING", "Process", "Counted as loss"],
    ["A08", "MILLING ELECTRICAL PANEL", "Breakdown", "Counted as loss"],
    ["O08", "SCALE CALIBRATION", "Other", "Excluded - Planned"],
    ["P09", "MILL FILLING", "Process", "Counted as loss"],
    ["A09", "COMPRESSOR/AIR NETWORK", "Breakdown", "Counted as loss"],
    ["O09", "INVENTORY", "Other", "Excluded - Planned"],
    ["P10", "PLANSIFTER FILLING", "Process", "Counted as loss"],
    ["A10", "ENTOLETERS", "Breakdown", "Counted as loss"],
    ["O10", "NO PRODUCTION", "Other", "Excluded - Planned"],
    ["P11", "PNEUMATIC SYSTEM FILLING", "Process", "Counted as loss"],
    ["A11", "BRAN BRUSHERS", "Breakdown", "Counted as loss"],
    ["O11", "FEED MILL", "Other", "Excluded - External"],
    ["P12", "OTHER FILLING", "Process", "Counted as loss"],
    ["A12", "FILTERS", "Breakdown", "Counted as loss"],
    ["O50", "OTHER STOP", "Other", "Excluded - Planned"],
    ["P13", "FILTER CLEANING", "Process", "Counted as loss"],
    ["A13", "SAFETY SIFTER", "Breakdown", "Counted as loss"],
    ["P14", "OTHER CLEANING", "Process", "Counted as loss"],
    ["A14", "PLANSIFTER", "Breakdown", "Counted as loss"],
    ["P15", "BROKEN SIEVES/SCREENS", "Process", "Counted as loss"],
    ["A15", "BRAN SCREW CONVEYOR", "Breakdown", "Counted as loss"],
    ["P16", "NO GRAIN AVAILABLE FOR MILLING", "Other", "Excluded - External"],
    ["A16", "VIBRATORS", "Breakdown", "Counted as loss"],
    ["P17", "FUBA BIN FULL", "Other", "Excluded - External"],
    ["A17", "BROKEN BELTS", "Breakdown", "Counted as loss"],
    ["P18", "INSPECTION/CLEANING PLAN COMPLIANCE", "Process", "Excluded - Planned"],   // v3 (21-10-2026), Zhax 26-10-2026
    ["A18", "FLOUR COLLECTOR SCREW CONVEYOR", "Breakdown", "Counted as loss"],
    ["P19", "EXCESS FINISHED PRODUCT", "Other", "Excluded - External"],
    ["A19", "BURNT MOTOR/GEAR MOTOR", "Breakdown", "Counted as loss"],
    ["P20", "THERMAL TRIP", "Process", "Counted as loss"],
    ["A20", "DRAG CONVEYOR SCRAPER", "Breakdown", "Counted as loss"],
    ["P21", "NO APPARENT REASON", "Process", "Counted as loss"],
    ["A21", "CONVEYOR", "Breakdown", "Counted as loss"],
    ["P22", "FINISHER FILLING", "Process", "Counted as loss"],
    ["A22", "BUCKET ELEVATORS", "Breakdown", "Counted as loss"],
    ["P23", "POLISHER FILLING", "Process", "Counted as loss"],
    ["A50", "OTHER BREAKDOWNS", "Breakdown", "Counted as loss"],
    ["P24", "EMERGENCY STOP", "Process", "Counted as loss"],
    ["P50", "OTHER PROCESS STOP", "Process", "Counted as loss"]
  ].map(([code, name, tier3, oee]) => ({ code, name, namePt: null, tier3, oee, active: true }));
  const TIER3 = ['Process', 'Breakdown', 'Feed Mill', 'Power Failure', 'Other'];
  // Tratamento OEE — valores exactos da coluna "OEE Treatment" do ficheiro v2
  const OEE_TREAT = ['Counted as loss', 'Excluded - Planned', 'Excluded - External'];
  const OEE_KEY = { 'Counted as loss': 'counted', 'Excluded - Planned': 'exPlanned', 'Excluded - External': 'exExternal' };
  // Migração de códigos guardados: a lista nova substitui a antiga; mantém nome PT e activação já definidos pelo utilizador.
  // Devolve também os códigos antigos que deixaram de existir, para aviso.
  const mergeCodes = old => {
    const prev = new Map((old || []).map(c => [c.code, c]));
    const list = DOWNTIME_CODES.map(c => { const o = prev.get(c.code); return o ? Object.assign({}, c, { namePt: o.namePt || null, active: o.active !== false }) : Object.assign({}, c); });
    const dropped = (old || []).map(c => c.code).filter(k => !DOWNTIME_CODES.some(d => d.code === k));
    return { list, dropped };
  };
  // Unidades em kg (v1.5.0): capacidades de linha e de silos estavam em toneladas. unitsVersion 2 = kg.
  // Idempotente: uma configuração já em kg não é alterada.
  function migrateUnits(c) {
    if (!c || c.unitsVersion === 2) return { cfg: c, changed: false };
    const out = Object.assign({}, c, { unitsVersion: 2 });
    if (c.lineTpd && !c.lineKgDay) { out.lineKgDay = {}; Object.keys(c.lineTpd).forEach(k => { out.lineKgDay[k] = c.lineTpd[k] * 1000; }); }
    delete out.lineTpd;
    ['bins', 'dirtyBins', 'temperedBins'].forEach(k => {
      if (Array.isArray(c[k])) out[k] = c[k].map(b => {
        if (!isNum(b.capT)) return Object.assign({}, b);
        const nb = Object.assign({}, b, { capKg: b.capT * 1000 }); delete nb.capT; return nb;
      });
    });
    return { cfg: out, changed: true };
  }
  // v1.8.0: acrescenta B09 e B10 a configurações já gravadas (idempotente)
  function addFinishedBins(c) {
    if (!c || !Array.isArray(c.bins)) return { cfg: c, changed: false };
    const have = new Set(c.bins.map(b => b.id));
    const add = [['B09', 55000], ['B10', 55000]].filter(([id]) => !have.has(id)).map(([id, cap]) => ({ id, lines: ['C', 'D'], capKg: cap }));
    if (!add.length) return { cfg: c, changed: false };
    return { cfg: Object.assign({}, c, { bins: c.bins.concat(add) }), changed: true };
  }
  const defaultCodes = () => DOWNTIME_CODES.map(c => Object.assign({}, c));
  const findCode = (c, list) => (list || DOWNTIME_CODES).find(x => x.code === c) || null;
  const ACT_TYPES = ['housekeeping', 'reprocessing', 'cleaning', 'maintenance', 'other'];
  const JOB_STATUS = ['running', 'done', 'cancelled'];

  // ---------- dados mestre (IDs canónicos — Zhax, 09-10-2026) ----------
  // Silos de grão (app de Silos): S01–S21. Silos de moagem: B01–B04 milho sujo (C e D, 130 t);
  // B05–B06 milho temperado linha C (95 t); B07–B08 milho temperado linha D (55 t).
  // Silos de produto (fuba e grits): linhas do ecrã "Flour Silos" (foto 08-10-2026); capacidades: Zhax.
  const MASTER_SOURCE = 'IDs canónicos indicados por Zhax (09-10-2026)';
  const BIN_SOURCE = 'Ecrã "Flour Silos" (foto 08-10-2026) + IDs e capacidades indicados por Zhax (09-10-2026)';
  const GRAIN_SILOS = Array.from({ length: 21 }, (_, i) => 'S' + String(i + 1).padStart(2, '0'));
  const mk = rows => rows.map(([id, l, c]) => ({ id, lines: l.split(''), capKg: c }));   // capacidade em kg
  // v2.6.0: 135 000 kg = (20 m − 0) × 6 750 kg/m, a fórmula do mergulho (Zhax, 12-11-2026: "The dip formula is correct"); antes 130 000 kg
  const DEFAULT_DIRTY_BINS = mk([['B01', 'CD', 135000], ['B02', 'CD', 135000], ['B03', 'CD', 135000], ['B04', 'CD', 135000]]);
  const DEFAULT_TEMPERED_BINS = mk([['B05', 'C', 95000], ['B06', 'C', 95000], ['B07', 'D', 55000], ['B08', 'D', 55000]]);
  const DEFAULT_BINS = mk([
    ['B34', 'CD', 60000], ['B35', 'CD', 60000], ['B40', 'C', 188000], ['B43', 'D', 188000],
    ['B44', 'C', 188000], ['B45', 'C', 188000], ['B46', 'C', 188000], ['B47', 'C', 145000],
    ['B09', 'CD', 55000], ['B10', 'CD', 55000]          // v1.8.0: silos de produto acabado, 55 t cada, alimentados pelas linhas C e D (Zhax, 22-10-2026)
  ]);
  const copyBins = l => l.map(b => ({ id: b.id, lines: b.lines.slice(), capKg: b.capKg }));

  function defaultProdConfig() {
    return {
      unitsVersion: 2,                 // capacidades em kg (ver migrateUnits)
      lineKgDay: { C: 500000, D: 300000 },     // capacidade (kg/dia) — dado do utilizador (500 t e 300 t)
      dampenerMaxLh: 2500,             // molhador, máximo L/h — valor único até v1.3.0 (recurso se faltar o valor da linha)
      dampenerMaxLhByLine: { C: 2500, D: 1500 },   // molhador por linha, L/h — Zhax 09-10-2026 (linha D: 1 500 L/h)
      extraction: {},                  // obsoleto desde v1.4.0 (extracção por ordem); mantido para compatibilidade
      recipes: {},                     // obsoleto desde v1.4.0 (receita por ordem); mantido para compatibilidade
      bins: copyBins(DEFAULT_BINS),                  // silos de produto
      binSource: BIN_SOURCE,
      grainSilos: GRAIN_SILOS.slice(),               // IDs canónicos dos silos de grão
      dirtyBins: copyBins(DEFAULT_DIRTY_BINS),       // silos de milho sujo (origem das ordens)
      temperedBins: copyBins(DEFAULT_TEMPERED_BINS), // silos de milho temperado
      masterSource: MASTER_SOURCE,
      floors: [],                      // pisos para limpeza — lista definida pela empresa
      // chefes de turno por turma — vazios: os nomes NÃO vão no código (repositório público); introduzidos no telemóvel
      leaders: { A: '', B: '', C: '', D: '' },
      downtimeCodes: defaultCodes(),   // editáveis com autorização
      codesSource: DOWNTIME_SOURCE
    };
  }

  // ---------- números ----------
  // Igual a Logic.num, mais modo 'kg' (uso angolano: "30.000" = 30 000; "1.250,5" = 1250,5)
  function num(v, mode) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    let s = String(v).trim().replace(/[\s ']/g, '');
    if (s === '') return null;
    if (!/^-?[0-9.,]+$/.test(s)) return NaN;
    const dot = s.lastIndexOf('.'), com = s.lastIndexOf(',');
    if (dot >= 0 && com >= 0) {
      const dec = dot > com ? '.' : ',', th = dec === '.' ? ',' : '.';
      const ip = s.slice(0, s.lastIndexOf(dec)), fp = s.slice(s.lastIndexOf(dec) + 1);
      const g = ip.replace('-', '').split(th);
      if (fp.indexOf(th) >= 0 || !(g[0].length >= 1 && g[0].length <= 3 && g.slice(1).every(p => p.length === 3))) return NaN;
      s = ip.split(th).join('') + '.' + fp;
    } else if (com >= 0) {
      const parts = s.split(',');
      if (parts.length > 2) return NaN;
      s = parts.join('.');
    } else if (dot >= 0) {
      const parts = s.replace('-', '').split('.');
      if (mode === 'kg' && parts.length >= 2 && parts[0].length >= 1 && parts[0].length <= 3 && parts.slice(1).every(p => p.length === 3)) s = s.split('.').join('');
      else if (parts.length > 2) return NaN;
    }
    const n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  }
  const r1 = n => Math.round(n * 10) / 10;
  const r0 = n => Math.round(n);
  const isNum = x => typeof x === 'number' && isFinite(x);

  // ---------- água de temperagem ----------
  // Balanço de massa sobre o grão sujo (como recebido do silo):
  //   água (kg ≈ L) = massa × (H alvo − H inicial) / (100 − H alvo)
  function waterFor(kg, m0, m1) {
    if (!isNum(kg) || !isNum(m0) || !isNum(m1)) return null;
    if (m1 <= m0) return 0;
    return kg * (m1 - m0) / (100 - m1);
  }
  // Caudal de água (L/h) para um caudal de grão (kg/h)
  // Caudal de água (L/h) para um caudal de grão (kg/h)
  function waterRate(kgh, m0, m1) {
    const w = waterFor(isNum(kgh) ? kgh : NaN, m0, m1);
    return w === null ? null : w;
  }
  // Caudal por defeito da linha (kg/h) = capacidade diária (kg/dia) / 24
  const defaultFeedKgh = (cfgP, lineId) => {
    const kgd = cfgP.lineKgDay && cfgP.lineKgDay[lineId];
    return isNum(kgd) && kgd > 0 ? kgd / 24 : null;
  };
  function feedKghOf(job) {
    if (isNum(num(job.feedKgh))) return num(job.feedKgh);
    if (isNum(num(job.feedTph))) return num(job.feedTph) * 1000;
    return null;
  }

  // ---------- silos de grão (snapshot importado da app de Silos) ----------
  function siloKg(siloId, events) {
    const stamp = e => (e.date || '') + 'T' + (e.time || '00:00') + '#' + String(e.seq || 0).padStart(8, '0');
    const evs = (events || []).filter(e => e.silo === siloId || (e.type === 'TRANSFER' && e.toSilo === siloId))
      .sort((a, b) => stamp(a) < stamp(b) ? -1 : stamp(a) > stamp(b) ? 1 : 0);
    let kg = 0;
    evs.forEach(e => {
      const k = num(e.kg, 'kg');
      const v = isNum(k) ? k : 0;
      if (e.type === 'EMPTY' && e.silo === siloId) { kg = 0; return; }
      // ADJUST = correção de stock com sinal (como na app de Silos; não altera lotes)
      if (e.type === 'ADJUST') { if (e.silo === siloId) kg += v; return; }
      // OPENING = quantidade inicial (stock existente antes de começar a registar; como na app de Silos)
      if (e.type === 'IN' || e.type === 'OPENING' || (e.type === 'TRANSFER' && e.toSilo === siloId && e.silo !== siloId)) kg += v;
      else if (e.type === 'OUT' || (e.type === 'TRANSFER' && e.silo === siloId && e.toSilo !== siloId)) kg -= v;
    });
    return Math.round(kg * 1000) / 1000;
  }
  // Lê a cópia de segurança da app de Silos (app 'moagem-app'). Devolve snapshot ou lança erro.
  function snapshotFromSilosBackup(o, importedAt) {
    if (!o || o.app !== 'moagem-app' || !Array.isArray(o.settings) || !Array.isArray(o.events)) throw new Error('not-silos-backup');
    const main = o.settings.find(s => s && s.key === 'main');
    const silos = main && main.value && Array.isArray(main.value.silos) ? main.value.silos : null;
    if (!silos) throw new Error('no-silos');
    const sev = Array.isArray(o.sevents) ? o.sevents : [];
    return {
      source: 'moagem-app', exportedAt: typeof o.exportedAt === 'string' ? o.exportedAt : null, importedAt,
      silos: silos.filter(s => s && typeof s.id === 'string').map(s => {
        const open = sev.filter(e => e && e.silo === s.id && e.status === 'OPEN');
        const lvl = open.reduce((m, e) => Math.max(m, isNum(e.level) ? e.level : 0), -1);
        return { id: s.id, cereal: s.cereal || '', colour: s.colour || '', grade: s.grade || '',
          cap: num(s.cap, 'kg'), kg: siloKg(s.id, o.events), openEvent: open.length > 0, openLevel: lvl >= 0 ? lvl : null };
      })
    };
  }
  // ---------- stock dos silos e descargas vindos da Grain-Mgt (v2.8.0, Zhax 13-11-2026) ----------
  // A Grain-Mgt é o único registo das descargas silo → bin ("Discharge to line"). Ela envia /Apps/Mill-App-Sync/silos-status.json
  // (formato da cópia de segurança); esta app lê-o e (1) usa-o como stock dos silos, (2) transforma as descargas para B01–B04
  // em transferências, só a partir de AUTO_FEED_FROM. As transferências à mão deixam de existir a partir dessa hora.
  const AUTO_FEED_FROM = '2026-11-14T07:00';   // hora local: início do dia de produção de 14-11-2026
  const autoFeedFromMs = () => new Date(AUTO_FEED_FROM).getTime();
  const gmEvMs = e => new Date(String(e.date || '') + 'T' + (e.time || '00:00')).getTime();   // hora local do telemóvel (Grain-Mgt)
  function parseSilosStatus(o, nowMs) {
    if (!o || o.kind !== 'silos-status' || o.writer !== 'grain-mgt') throw new Error('not-silos-status');
    const snap = snapshotFromSilosBackup(Object.assign({}, o, { events: (o.events || []).filter(e => e && !e.test) }), nowMs);   // registos de teste nunca contam
    snap.source = 'grain-mgt-auto'; snap.uid = 'auto:' + (o.exportedAt || nowMs);
    return snap;
  }
  // Descargas OUT da Grain-Mgt com bin de milho sujo → transferências (uid 'gm:<uid>'; não são gravadas, recalculam-se a cada leitura)
  function grainMgtMoves(o, cfgP, fromMs) {
    const dirty = (cfgP.dirtyBins || []).map(b => b.id);
    const main = (o.settings || []).find(s => s && s.key === 'main');
    const silos = {}; ((main && main.value && main.value.silos) || []).forEach(s => { if (s && s.id) silos[s.id] = s; });
    return (o.events || []).filter(e => e && e.type === 'OUT' && !e.test && dirty.indexOf(e.bin) >= 0 && isNum(Number(e.kg)) && Number(e.kg) > 0)
      .map(e => ({ e, t: gmEvMs(e) })).filter(x => isFinite(x.t) && (!isNum(fromMs) || x.t >= fromMs))
      .map(({ e, t }) => {
        const s = silos[e.silo] || {}, kg = r3(Number(e.kg));
        return { uid: 'gm:' + (e.uid || (e.deviceId || '') + ':' + e.seq + ':' + e.date + e.time), type: 'TRANSFER', binId: e.bin, t, kg, source: 'grain-mgt',
          parts: [{ silo: e.silo, kg, cereal: s.cereal || '', colour: s.colour || '', grade: s.grade || '' }], by: e.operator || '', prodLot: e.prodLot || null };
      }).sort((a, b) => a.t - b.t);
  }
  // Grão já transferido para silos de moagem depois da exportação do snapshot (para não contar duas vezes)
  const snapTime = snap => snap ? (snap.exportedAt ? Date.parse(snap.exportedAt) : snap.importedAt) : 0;
  function transferredAfter(snapshot, moves) {
    const out = {}, t0 = snapTime(snapshot);
    (moves || []).forEach(m => {
      if (m.type !== 'TRANSFER' || !(m.t > t0)) return;
      (m.parts || []).forEach(p => { out[p.silo] = (out[p.silo] || 0) + p.kg; });
    });
    return out;
  }
  function availableKg(snapshot, moves, siloId) {
    const s = snapshot && snapshot.silos.find(x => x.id === siloId);
    if (!s) return null;
    return Math.max(0, Math.round((s.kg - (transferredAfter(snapshot, moves)[siloId] || 0)) * 1000) / 1000);
  }
  // Repartir: esvazia o 1.º silo, depois o seguinte
  function allocate(kg, slots) {
    let rest = kg; const parts = [];
    slots.forEach(s => {
      if (rest <= 0) return;
      const take = Math.round(Math.min(rest, Math.max(0, s.avail || 0)) * 1000) / 1000;
      if (take > 0) { parts.push({ silo: s.id, kg: take }); rest = Math.round((rest - take) * 1000) / 1000; }
    });
    return { parts, short: Math.max(0, Math.round(rest * 1000) / 1000) };
  }

  // Fila ordenada (v1.6.0): consome os itens do pool pela ordem; cada troca de item fica registada (switches)
  // e cada item que esvazia fica registado (empties). demands: [{key, kg}]; pool: [{id, avail}].
  // Não altera os argumentos. Devolve parts [{key, silo, kg}], switches [{key, from, to}], empties [id], short {key: kg}, left {id: kg}.
  function planQueue(demands, pool) {
    const order = (pool || []).map(p => p.id);
    const left = {};
    (pool || []).forEach(p => { left[p.id] = Math.max(0, Number(p.avail) || 0); });
    const parts = [], switches = [], empties = [], short = {};
    let cur = 0, prev = null;
    (demands || []).forEach(d => {
      let rest = Math.round((Number(d.kg) || 0) * 1000) / 1000;
      while (rest > 0 && cur < order.length) {
        const id = order[cur];
        if (left[id] <= 0) { cur++; continue; }
        const take = Math.round(Math.min(rest, left[id]) * 1000) / 1000;
        if (prev !== null && prev !== id) switches.push({ key: d.key, from: prev, to: id });
        parts.push({ key: d.key, silo: id, kg: take });
        left[id] = Math.round((left[id] - take) * 1000) / 1000;
        rest = Math.round((rest - take) * 1000) / 1000;
        prev = id;
        if (left[id] <= 0) { empties.push(id); cur++; }
      }
      if (rest > 0) short[d.key] = rest;
    });
    return { parts, switches, empties, short, left };
  }
  // Alimentação dos silos de milho sujo a partir da fila de silos de cada silo de moagem (deficits: [{bin, deficit}]).
  // Partilha a disponibilidade entre silos pela ordem dos silos de milho sujo. Só silos de milho designados (cereal da linha).
  function planFeed(deficits, queues, ctx) {
    const snap = ctx.snapshot;
    const cereal = { maize: 'Milho', wheat: 'Trigo', rice: 'Arroz' }[ctx.millType];
    const avail = {};
    const okSilo = id => { const s = snap && snap.silos.find(x => x.id === id); return !!s && s.cereal === cereal && (ctx.cfgP.grainSilos || []).indexOf(id) >= 0; };
    const getAvail = id => { if (!(id in avail)) avail[id] = availableKg(snap, ctx.moves, id) || 0; return avail[id]; };
    const plans = [];
    (deficits || []).forEach(d => {
      const queue = (queues[d.bin] || []).filter(Boolean);
      const valid = queue.filter(okSilo);
      const r = planQueue([{ key: d.bin, kg: d.deficit }], valid.map(id => ({ id, avail: getAvail(id) })));
      Object.keys(r.left).forEach(id => { avail[id] = r.left[id]; });
      plans.push({ bin: d.bin, parts: r.parts, switches: r.switches, empties: r.empties, short: r.short[d.bin] || 0,
        queued: queue.length, invalid: queue.filter(id => !okSilo(id)) });
    });
    return { plans };
  }

  // ---------- silos de milho sujo (B01–B04) ----------
  // moves: {type:'TRANSFER', binId, t, parts:[{silo, kg, cereal, colour, grade}], kg} | {type:'EMPTY', binId, t, bookKg}
  // Conteúdo = transferências desde o último "vazio" − grão tirado pelas ordens desde então
  // (ordem em curso: quantidade planeada; concluída: quantidade real se indicada; cancelada: nada).
  const jobFactor = j => j.status === 'cancelled' ? 0 : (j.status === 'done' && isNum(j.actualKg) && isNum(j.grainKg) && j.grainKg > 0 ? j.actualKg / j.grainKg : 1);
  function dirtyBinState(binId, moves, jobs) {
    const evs = (moves || []).filter(m => m.binId === binId).sort((a, b) => a.t - b.t || (a.createdAt || 0) - (b.createdAt || 0));
    let since = null, last = null; const comps = {}; let inKg = 0;
    evs.forEach(m => {
      if (m.type === 'EMPTY') { since = m.t; inKg = 0; Object.keys(comps).forEach(k => delete comps[k]); last = m; return; }
      if (m.type !== 'TRANSFER') return;
      last = m;
      (m.parts || []).forEach(p => {
        inKg += p.kg;
        const k = [p.cereal, p.colour, p.grade].join('|');
        const c = comps[k] = comps[k] || { cereal: p.cereal, colour: p.colour, grade: p.grade, kg: 0, silos: [] };
        c.kg += p.kg; if (c.silos.indexOf(p.silo) < 0) c.silos.push(p.silo);
      });
    });
    let drawn = 0, running = [];
    (jobs || []).forEach(j => {
      if (!Array.isArray(j.alloc) || (since !== null && !(j.startedAt > since))) return;
      j.alloc.forEach(a => { if (a.bin === binId) drawn += a.kg * jobFactor(j); });
      if (j.status === 'running' && j.alloc.some(a => a.bin === binId)) running.push(j.uid);
    });
    const kg = Math.round((inKg - drawn) * 1000) / 1000;
    return { kg, inKg: Math.round(inKg * 1000) / 1000, drawnKg: Math.round(drawn * 1000) / 1000, comps: Object.keys(comps).map(k => comps[k]),
      since, last, runningJobs: running };
  }

  // ---------- totais das bins de manhã (v2.4.0, Zhax 30-10-2026) ----------
  // Uma leitura por manhã: kg em cada bin — milho sujo (B01–B04), temperado (B05–B08) e produto (B09, B10, B34–B47) —
  // e o produto de cada bin de produto com grão. Loja 'binStock' (chave uid): {kind:'stock', t, prodDay, levels:{bin:{kg, productId}}, by}.
  // Nível actual (binLevel), a partir da última leitura dessa bin:
  //   milho sujo: leitura + transferências depois da leitura − grão tirado pelas ordens iniciadas depois (como em dirtyBinState);
  //   produto:    leitura + o que as ordens iniciadas depois planearam para a bin (binPlan; ordem concluída × factor real/planeado);
  //               a saída (ensacagem/expedição) não é registada — a leitura da manhã seguinte acerta o nível;
  //   temperado:  só a leitura (o milho passa pela bin).
  // "Vazio" registado depois da leitura recomeça do zero. Sem leitura: milho sujo como antes (transferências − ordens); temperado e
  // produto ficam com nível desconhecido. Correcção = nova leitura (a mais recente manda).
  const STOCK_KINDS = ['dirty', 'tempered', 'product'];
  function stockBins(cfgP) {
    const k = (list, kind) => (list || []).map(b => ({ id: b.id, lines: b.lines.slice(), capKg: isNum(b.capKg) ? b.capKg : null, kind }));
    return k(cfgP.dirtyBins, 'dirty').concat(k(cfgP.temperedBins, 'tempered'), k(cfgP.bins, 'product'));
  }
  // f: {levels: {bin: {kg (texto), productId}}, by}. ctx (opcional): {binEvents, jobs} — conteúdo registado das bins de produto.
  // Devolve {errors:[{code, bin}], values:{bin:{kg, productId, kind, capKg}}, binOps:[{binId, type:'SET'|'EMPTY', productId, previous}]}
  // Conteúdo: bin vazia na app + leitura com produto → SET; leitura 0 + bin com produto (sem ordem em curso a encher) → EMPTY;
  // produto diferente do registado → recusado (corrigir em Bins → Definir conteúdo, com PIN).
  // v2.6.0 (Zhax, 12-11-2026): as bins de milho sujo B01-B04 leem-se por mergulho: D = espaço vazio em metros,
  // quantidade = (20 - D) x 6 750 kg. As apps registam, não controlam: acima da capacidade e produto diferente do registado
  // passam a avisos (a leitura fica gravada); só valores inválidos ou em falta impedem a gravação.
  const DIP = { heightM: 20, kgPerM: 6750, bins: ['B01', 'B02', 'B03', 'B04'], source: 'Zhax, 12-11-2026' };
  // v2.17.0 (Zhax, 17-11-2026): bins C/M também por mergulho: kg = (20 − D) × 4 500 (D = espaço vazio em m)
  const DIP_CM = { heightM: 20, kgPerM: 4500, source: 'Zhax, 17-11-2026' };
  function dipKg(d, spec) {
    const S0 = spec || DIP, D = typeof d === 'number' ? d : num(d, 'm');
    if (D === null || isNaN(D) || D < 0 || D > S0.heightM) return null;
    return r3((S0.heightM - D) * S0.kgPerM);
  }
  const dipSpec = (binId, cfgP) => (cfgP && (cfgP.temperedBins || []).some(b => b.id === binId)) ? DIP_CM : DIP;
  function validateBinStock(f, cfgP, ctx) {
    const E = [], W = [], values = {}, binOps = [], c = ctx || {};
    stockBins(cfgP).forEach(b => {
      const x = (f.levels || {})[b.id] || {};
      const raw = x.kg === undefined || x.kg === null ? '' : String(x.kg).trim();
      const dipRaw = x.dipM === undefined || x.dipM === null ? '' : String(x.dipM).trim();
      const isDip = ((b.kind === 'dirty' && DIP.bins.indexOf(b.id) >= 0) || b.kind === 'tempered') && dipRaw !== '';
      if (raw === '' && !isDip) return;
      const spec = b.kind === 'tempered' ? DIP_CM : DIP;
      const kg = isDip ? dipKg(dipRaw, spec) : num(raw, 'kg');
      if (kg === null || isNaN(kg) || kg < 0) { E.push({ code: isDip ? 'stock_dip_bad' : 'stock_bad', bin: b.id, max: spec.heightM }); return; }
      if (isNum(b.capKg) && kg > b.capKg) W.push({ code: 'stock_over_cap', bin: b.id, cap: b.capKg, kg: r3(kg) });
      if (b.kind === 'product' && kg > 0 && !x.productId) { E.push({ code: 'stock_product', bin: b.id }); return; }
      if (b.kind === 'product') {
        const st = binState(b.id, c.binEvents);
        if (kg > 0 && st.productId && st.productId !== x.productId) {
          W.push({ code: 'stock_product_mismatch', bin: b.id, current: st.productId });
          binOps.push({ binId: b.id, type: 'SET', productId: x.productId, previous: st.productId });
        }
        if (kg > 0 && !st.productId) binOps.push({ binId: b.id, type: 'SET', productId: x.productId, previous: null });
        const filling = (c.jobs || []).some(j => j.status === 'running' && (j.bins || []).indexOf(b.id) >= 0);
        if (kg === 0 && st.productId && !filling) binOps.push({ binId: b.id, type: 'EMPTY', productId: null, previous: st.productId });
      }
      values[b.id] = Object.assign({ kg: r3(kg), productId: b.kind === 'product' && kg > 0 ? x.productId : null, kind: b.kind, capKg: b.capKg },   // capacidade guardada para o relatório
        isDip ? { dipM: num(dipRaw, 'm'), method: 'dip' } : {});
    });
    if (!E.length && !Object.keys(values).length) E.push({ code: 'stock_none' });
    if (!String(f.by || '').trim()) E.push({ code: 'stock_by' });
    return { errors: E, warnings: W, values, binOps };
  }
  function lastStock(binId, stocks) {
    let best = null;
    (stocks || []).forEach(s => { if (s && s.levels && s.levels[binId] && isNum(s.levels[binId].kg) && (!best || s.t > best.t)) best = s; });
    return best ? { t: best.t, prodDay: best.prodDay, kg: best.levels[binId].kg, productId: best.levels[binId].productId || null, by: best.by } : null;
  }
  const r3 = v => Math.round(v * 1000) / 1000;
  // v2.8.1: bins de milho sujo B01–B04 com enchimento contínuo — as descargas podem somar mais do que os 135 t de cada bin.
  const CONTINUOUS_FEED = true;
  // ctx: {cfgP, stocks, moves, jobs, binEvents, now}
  function binLevel(binId, ctx) {
    const b = stockBins(ctx.cfgP).find(x => x.id === binId);
    if (!b) return null;
    const rd = lastStock(binId, ctx.stocks);
    let start = rd ? { kg: rd.kg, t: rd.t } : null, kg = null, inKg = 0, outKg = 0;
    if (b.kind === 'dirty') {
      const empties = (ctx.moves || []).filter(m => m.binId === binId && m.type === 'EMPTY' && (!start || m.t > start.t)).sort((x, y) => x.t - y.t);
      if (start && empties.length) start = { kg: 0, t: empties[empties.length - 1].t };
      if (start) {
        (ctx.moves || []).forEach(m => { if (m.binId === binId && m.type === 'TRANSFER' && m.t > start.t) inKg += m.kg || 0; });
        (ctx.jobs || []).forEach(j => { if (Array.isArray(j.alloc) && j.startedAt > start.t) j.alloc.forEach(a => { if (a.bin === binId) outKg += a.kg * jobFactor(j); }); });
        // v2.8.1 (Zhax, 13-11-2026): as bins B01–B04 enchem e esvaziam ao mesmo tempo (a limpeza consome enquanto a Grain-Mgt
        // descarrega), por isso o nível é o mergulho medido; entradas e saídas depois dele ficam só como informação.
        kg = CONTINUOUS_FEED ? r3(start.kg) : r3(start.kg + inKg - outKg);
      } else kg = CONTINUOUS_FEED ? null : dirtyBinState(binId, ctx.moves, ctx.jobs).kg;   // sem mergulho: nível desconhecido
    } else if (b.kind === 'product') {
      if (start) {
        const emp = (ctx.binEvents || []).filter(e => e.binId === binId && e.type === 'EMPTY' && !e.voidedBy && e.t > start.t).sort((x, y) => x.t - y.t);
        if (emp.length) start = { kg: 0, t: emp[emp.length - 1].t };
        (ctx.jobs || []).forEach(j => {
          if (!(j.startedAt > start.t) || j.status === 'cancelled') return;
          (j.outputs || []).forEach(o => (o.binPlan || []).forEach(p => { if (p.bin === binId) inKg += p.kg * jobFactor(j); }));
        });
        // v2.6.0: saídas registadas durante o dia (ensaque, granel, transferência): binEvents do tipo OUT
        (ctx.binEvents || []).forEach(e => { if (e.binId === binId && e.type === 'OUT' && !e.voidedBy && e.t > start.t && isNum(e.kg)) outKg += e.kg; });
        kg = r3(start.kg + inKg - outKg);
      }
    } else if (start) kg = start.kg;
    const known = isNum(kg);
    const free = known && isNum(b.capKg) ? r3(Math.max(0, b.capKg - Math.max(0, kg))) : null;
    const state = !known ? 'UNKNOWN' : kg < 0 ? 'NEG' : isNum(b.capKg) && kg > b.capKg ? 'OVER' : isNum(b.capKg) && kg >= b.capKg ? 'FULL' : kg === 0 ? 'EMPTY' : 'OK';
    return { id: binId, kind: b.kind, lines: b.lines, capKg: b.capKg, kg: known ? kg : null, freeKg: free, pct: known && isNum(b.capKg) && b.capKg > 0 ? Math.round(kg / b.capKg * 1000) / 10 : null,
      state, reading: rd, inKg: r3(inKg), outKg: r3(outKg), source: rd ? 'reading' : (b.kind === 'dirty' ? 'calc' : null) };
  }
  // Leitura do dia de produção em falta? (dia = L.prodDay de quem chama)
  const stockDone = (stocks, prodDay) => (stocks || []).some(s => s.prodDay === prodDay);

  // ---------- ficheiro de saldos das bins (bins-status.json) ----------
  // Só leitura do estado: não altera moves nem jobs. Lista apenas as transferências do ciclo atual (desde o último "vazio").
  // opts: {now (epoch ms), writerVersion, site}. Devolve o objeto a gravar (JSON.stringify).
  const BINS_STATUS_SCHEMA = 1;
  function isoUtc(ms) { return new Date(ms).toISOString(); }
  function binTag(binId, stocks) {
    const s0 = (stocks || []).filter(x => x && x.levels && x.levels[binId] && (x.levels[binId].colour || x.levels[binId].grade)).sort((a, b) => b.t - a.t)[0];
    return s0 ? { colour: s0.levels[binId].colour || null, grade: s0.levels[binId].grade || null } : { colour: null, grade: null };
  }
  function buildBinsStatus(cfgP, moves, jobs, opts) {
    const o = opts || {};
    const now = isNum(o.now) ? o.now : Date.now();
    const bins = (cfgP.dirtyBins || []).map(b => {
      const st = dirtyBinState(b.id, moves, jobs);
      const lv = binLevel(b.id, { cfgP, stocks: o.stocks, moves, jobs });   // v2.4.0: com a leitura da manhã
      if (lv && isNum(lv.kg)) st.kg = lv.kg;
      // v2.8.2 (Zhax, 13-11-2026): a conciliação começa na passagem para a Grain-Mgt já agora (antes dela não há nada a comparar),
      // para a Grain-Mgt deixar de mostrar o histórico anterior, que tinha descargas registadas só numa das apps.
      const cut = isNum(o.feedFrom) ? o.feedFrom : null;
      const since = isNum(st.since) ? (cut !== null ? Math.max(st.since, cut) : st.since) : cut;
      const transfers = (moves || [])
        .filter(m => m.binId === b.id && m.type === 'TRANSFER' && (since === null || m.t > since))
        .sort((a, c) => a.t - c.t || (a.createdAt || 0) - (c.createdAt || 0))
        .map(m => ({ t: isoUtc(m.t), kg: m.kg, parts: (m.parts || []).map(p => ({ silo: p.silo, kg: p.kg, cereal: p.cereal, colour: p.colour, grade: p.grade })) }));
      const kg = CONTINUOUS_FEED ? (lv && isNum(lv.kg) ? lv.kg : Math.max(0, st.kg)) : st.kg;
      const state = CONTINUOUS_FEED ? (kg === 0 ? 'EMPTY' : 'OK') : st.kg < 0 ? 'NEG' : (isNum(b.capKg) && st.kg > b.capKg ? 'OVER' : (st.kg === 0 ? 'EMPTY' : 'OK'));
      return {
        // v2.8.1: capKg null = sem verificação de espaço na Grain-Mgt (enchimento contínuo); a capacidade física vai em binCapKg
        id: b.id, lines: b.lines.slice(), capKg: CONTINUOUS_FEED ? null : (isNum(b.capKg) ? b.capKg : null), binCapKg: isNum(b.capKg) ? b.capKg : null,
        continuousFeed: CONTINUOUS_FEED, kg, state,
        // v2.17.0 (Zhax, 17-11-2026): tipo e grau da última leitura da manhã (para o cartão das bins D/M na Silo Cereais)
        colour: binTag(b.id, o.stocks).colour, grade: binTag(b.id, o.stocks).grade,
        since: since === null ? null : isoUtc(since), transfers,
        runningJobs: st.runningJobs.slice()
      };
    });
    return { schemaVersion: BINS_STATUS_SCHEMA, generatedAt: isoUtc(now), writer: 'mill-qc',
      writerVersion: String(o.writerVersion || VERSION), site: String(o.site || ''), bins };
  }

  // Transferência silo(s) de grão → silo de milho sujo. tr: {binId, silos:[ids em ordem], kg, silosConfirmed}
  // ctx: {cfgP, millType, snapshot, moves, jobs, shiftStart}
  function validateTransfer(tr, ctx) {
    const E = [], W = [], calc = {};
    const cfgP = ctx.cfgP, snap = ctx.snapshot;
    const bin = (cfgP.dirtyBins || []).find(b => b.id === tr.binId);
    if (!tr.binId) E.push({ code: 'no_dirty_bin' }); else if (!bin) E.push({ code: 'dirty_bin_unknown', bin: tr.binId });
    const kg = num(tr.kg, 'kg');
    if (kg === null) E.push({ code: 'no_grain' }); else if (isNaN(kg) || kg <= 0) E.push({ code: 'bad', field: 'grainKg' });
    const silos = (tr.silos || []).filter(Boolean);
    if (!snap) E.push({ code: 'no_snapshot' });
    if (!silos.length) E.push({ code: 'no_silo' });
    const cereal = { maize: 'Milho', wheat: 'Trigo', rice: 'Arroz' }[ctx.millType];
    if (snap && silos.length) {
      if (new Set(silos).size !== silos.length) E.push({ code: 'silo_dup' });
      const slots = [];
      silos.forEach(id => {
        const s = snap.silos.find(x => x.id === id);
        if (!s) { E.push({ code: 'silo_unknown', silo: id }); return; }
        if ((cfgP.grainSilos || []).indexOf(id) < 0) E.push({ code: 'silo_not_canonical', silo: id });
        if (!s.cereal) E.push({ code: 'silo_not_designated', silo: id });
        else if (s.cereal !== cereal) E.push({ code: 'silo_other_cereal', silo: id, cereal: s.cereal });
        if (s.openEvent && isNum(s.openLevel) && s.openLevel >= 4) E.push({ code: 'silo_red', silo: id });
        else if (s.openEvent) W.push({ code: 'silo_event', silo: id });
        slots.push({ id, avail: availableKg(snap, ctx.moves, id) || 0, s });
      });
      if (isNum(kg) && kg > 0) {
        const a = allocate(kg, slots);
        calc.parts = a.parts.map(p => { const s = slots.find(x => x.id === p.silo).s; return { silo: p.silo, kg: p.kg, cereal: s.cereal, colour: s.colour, grade: s.grade }; });
        if (a.short > 0) E.push({ code: 'silo_short', short: a.short });
        silos.forEach(id => { if (!a.parts.some(p => p.silo === id) && a.short === 0) W.push({ code: 'silo_unused', silo: id }); });
      }
      if (isNum(ctx.shiftStart) && snapTime(snap) < ctx.shiftStart) W.push({ code: 'snapshot_old' });
    }
    if (!tr.silosConfirmed) E.push({ code: 'confirm_silos' });
    if (bin) {
      const st = dirtyBinState(bin.id, ctx.moves, ctx.jobs);
      const lv = binLevel(bin.id, ctx);   // v2.4.0: nível com a leitura da manhã
      if (lv && isNum(lv.kg)) st.kg = lv.kg;
      calc.binKg = st.kg;
      if (isNum(bin.capKg)) {
        calc.freeKg = Math.max(0, bin.capKg - Math.max(0, st.kg));
        if (isNum(kg) && kg > calc.freeKg) E.push({ code: 'dirty_bin_full', bin: bin.id, free: calc.freeKg });
      }
      // mistura de cores/graus no mesmo silo de moagem: aviso (a receita é verificada na ordem)
      if (calc.parts) {
        const keys = new Set(st.comps.filter(c => c.kg > 0 && st.kg > 0).map(c => c.colour + '|' + c.grade).concat(calc.parts.map(p => p.colour + '|' + p.grade)));
        if (keys.size > 1) W.push({ code: 'bin_mixed', bin: bin.id });
      }
    }
    return soften({ errors: E, warnings: W, calc, values: { kg } });
  }

  // ---------- compatibilidade matéria-prima × produto (receita) ----------
  function recipeSet(r) { return !!r && Array.isArray(r.colours) && r.colours.length > 0 && Array.isArray(r.grades) && r.grades.length > 0; }
  // silo: {cereal, colour, grade}; millType 'maize' → cereal 'Milho'
  function recipeFit(recipe, silo, millType) {
    if (!recipeSet(recipe)) return { ok: false, why: 'recipe_not_set' };
    if (!silo || !silo.cereal) return { ok: false, why: 'silo_not_designated' };
    const cereal = { maize: 'Milho', wheat: 'Trigo', rice: 'Arroz' }[millType];
    if (silo.cereal !== cereal) return { ok: false, why: 'other_cereal' };
    if (cereal === 'Milho' && recipe.colours.indexOf(silo.colour) < 0) return { ok: false, why: 'colour' };
    if (recipe.grades.indexOf(silo.grade) < 0) return { ok: false, why: 'grade' };
    return { ok: true };
  }

  // ---------- silos de produto (bins) ----------
  // binEvents: {binId, type:'FILL'|'EMPTY'|'SET', productId, t, jobUid}
  function binState(binId, binEvents) {
    const evs = (binEvents || []).filter(e => e.binId === binId && !e.voidedBy && e.type !== 'OUT').sort((a, b) => a.t - b.t || (a.seq || 0) - (b.seq || 0));
    const last = evs[evs.length - 1];
    if (!last || last.type === 'EMPTY') return { productId: null, since: last ? last.t : null, last: last || null };
    return { productId: last.productId || null, since: last.t, jobUid: last.jobUid || null, last };
  }
  function binCheck(bin, productId, lineId, binEvents) {
    if (!bin) return { ok: false, why: 'bin_unknown' };
    if (bin.lines.indexOf(lineId) < 0) return { ok: false, why: 'bin_line' };
    const st = binState(bin.id, binEvents);
    if (st.productId && st.productId !== productId) return { ok: false, why: 'bin_other_product', current: st.productId };
    return { ok: true, current: st.productId };
  }

  // ---------- produtos da ordem (v1.5.0) ----------
  // Formulário/ordem nova: outputs:[{productId, targetExtraction, bins:[]}]. Ordem antiga (≤ v1.4.0): productId, targetExtraction|extraction, bins.
  function jobOutputs(job) {
    if (job && Array.isArray(job.outputs) && job.outputs.length) return job.outputs;
    if (!job) return [];
    return [{ productId: job.productId || '', targetKg: job.targetKg !== undefined ? job.targetKg : job.expectedKg,
      targetExtraction: job.targetExtraction !== undefined ? job.targetExtraction : job.extraction,
      extraction: job.extraction, expectedKg: job.expectedKg, bins: job.bins || [] }];
  }
  // Produtos de uma ordem gravada (para mostrar e exportar)
  const jobProducts = job => jobOutputs(job).map(o => o.productId).filter(Boolean);

  // ---------- validação da ordem de produção ----------
  // job: {productId, lineId, grainKg, mode:'seq'|'blend', sources:[silos de milho sujo em ordem], blend:{bin:{pct,m0,impurities}},
  //       tempered:[silos de milho temperado], bins:[silos de produto], m0, impurities, m1, feedKgh,
  //       recipe:{colours:[],grades:[]} e targetExtraction — ambos introduzidos na ordem (v1.4.0)}
  //  - 'seq'  : esvazia o 1.º silo de moagem, depois o seguinte; humidade e impurezas do grão (uma leitura).
  //  - 'blend': mistura em % por silo de moagem (soma 100); humidade/impurezas por silo → média ponderada.
  //  Conteúdo fora da receita da ordem (outra cor/grau): aviso registado na ordem, não bloqueia.
  //  Outro cereal ou silo sem designação: bloqueia sempre.
  // ctx: {cfgP, millType, moves, jobs, binEvents, now, shiftStart}
  // Devolve {errors:[{code,...}], warnings:[...], calc:{...}, values}. errors ⇒ a ordem é bloqueada.
  // v2.6.0 (Zhax, 12-11-2026): "nada segura a ordem". Os problemas de operação (stock, capacidade, receita, linha, humidificador)
  // passam a avisos com {soft: true}, gravados na ordem / transferência; só os dados em falta ou inválidos impedem a gravação.
  const SOFT = ['dirty_bin_full', 'silo_short', 'silo_red', 'silo_not_canonical', 'silo_not_designated', 'silo_other_cereal',
    'source_line', 'source_empty', 'source_incompatible', 'source_short', 'tempered_line', 'blend_short', 'feed_short', 'feed_silo_invalid',
    'bin_capacity', 'bin_full', 'dampener_max'];
  function soften(r) {
    const hard = [], soft = [];
    r.errors.forEach(e => (SOFT.indexOf(e.code) >= 0 ? soft : hard).push(e));
    return Object.assign({}, r, { errors: hard, warnings: soft.map(e => Object.assign({ soft: true }, e)).concat(r.warnings || []) });
  }
  // ---------- retenções de bins (v2.13.0, Zhax 14-11-2026) ----------
  // "Only holds will be on D/M bins & Fuba & grits bins (out of spec but hold is confirmed by QC supervisor)": só as bins de milho
  // sujo (B01–B04) e as bins de produto podem ficar retidas, e só com a confirmação do supervisor de CQ (nome + PIN). Excepção
  // confirmada ao "avisar, nunca bloquear" (D34): uma bin retida não se usa — não alimenta ordens, não recebe produto, não sai produto —
  // até o supervisor de CQ a libertar. Registos em prodChanges: kind 'binHold' / 'binRelease' {binId, binKind, reason, by, role: 'qc'}.
  const HOLD_KINDS = ['binHold', 'binRelease'];
  const holdableBins = cfgP => (cfgP.dirtyBins || []).map(b => ({ id: b.id, kind: 'dirty', capKg: isNum(b.capKg) ? b.capKg : null }))
    .concat((cfgP.bins || []).map(b => ({ id: b.id, kind: 'product', capKg: isNum(b.capKg) ? b.capKg : null })));
  // {binId: registo 'binHold'} das bins retidas agora (o último registo de cada bin manda)
  function binHolds(changes) {
    const last = {};
    (changes || []).filter(c => c && HOLD_KINDS.indexOf(c.kind) >= 0 && !c.voidedBy).sort((a, b) => (a.t || 0) - (b.t || 0)).forEach(c => { last[c.binId] = c; });
    const out = {};
    Object.keys(last).forEach(id => { if (last[id].kind === 'binHold') out[id] = last[id]; });
    return out;
  }
  // f: {binId, reason, by}; release = true para libertar
  function validateHold(f, cfgP, holds, release) {
    const E = [], b = holdableBins(cfgP).find(x => x.id === f.binId);
    if (!b) E.push('holdBin');
    else if (!release && (holds || {})[b.id]) E.push('holdAlready');
    else if (release && !(holds || {})[b.id]) E.push('holdNone');
    if (!String(f.reason || '').trim()) E.push('holdReason');
    if (!String(f.by || '').trim()) E.push('holdBy');
    return E;
  }
  // v2.13.0: quantidade nas bins de produto no arranque e no fecho da ordem (obrigatória; 0 = vazia). raw: {bin: texto}
  function readBinKg(bins, raw) {
    const values = {}, bad = [];
    (bins || []).forEach(id => {
      const v = num(String((raw || {})[id] == null ? '' : (raw || {})[id]).trim(), 'kg');
      if (v === null || isNaN(v) || v < 0) bad.push(id); else values[id] = r3(v);
    });
    return { values, bad };
  }
  // Total por produto nas bins de produto: kg (nível actual), capacidade das bins com nível conhecido, % de carga. level(id) = binLevel
  function productTotals(cfgP, binEvents, level) {
    const by = {};
    (cfgP.bins || []).forEach(b => {
      const st = binState(b.id, binEvents), lv = level(b.id);
      if (!st.productId) return;
      const p = by[st.productId] = by[st.productId] || { productId: st.productId, bins: [], kg: 0, capKg: 0, unknown: 0 };
      p.bins.push(b.id);
      if (lv && isNum(lv.kg)) { p.kg = r3(p.kg + lv.kg); if (isNum(b.capKg)) p.capKg = r3(p.capKg + b.capKg); } else p.unknown++;
    });
    return Object.keys(by).map(k => Object.assign(by[k], { pct: by[k].capKg ? Math.round(by[k].kg / by[k].capKg * 1000) / 10 : null }));
  }
  // Saída de produto de uma bin durante o dia (v2.6.0). f: {binId, kg (texto), dest, by, note}
  // v2.16.0 (Zhax, 17-11-2026): destinos FEM, FRA, FCM, Big Bag, outro (os registos antigos com ensaque/granel/transferência continuam a ler-se)
  const OUT_DESTS = ['FEM', 'FRA', 'FCM', 'bigbag', 'other'];
  const OLD_DESTS = ['bagging', 'bulk', 'transfer'];
  function validateDispatch(f, cfgP, binEvents, holds) {
    const E = [];
    const b = (cfgP.bins || []).find(x => x.id === f.binId);
    if (!f.binId) E.push({ code: 'out_no_bin' }); else if (!b) E.push({ code: 'out_bin_unknown', bin: f.binId });
    if (b && (holds || {})[b.id]) E.push({ code: 'bin_hold', bin: b.id });   // v2.13.0: bin retida pelo CQ
    const kg = num(f.kg, 'kg');
    if (kg === null) E.push({ code: 'need', field: 'kg' }); else if (isNaN(kg) || kg <= 0) E.push({ code: 'bad', field: 'kg' });
    if (OUT_DESTS.indexOf(f.dest) < 0) E.push({ code: 'out_dest' });
    if (f.dest === 'other' && !String(f.note || '').trim()) E.push({ code: 'out_note' });
    if (!String(f.by || '').trim()) E.push({ code: 'stock_by' });
    const st = b ? binState(b.id, binEvents) : {};
    return { errors: E, values: { binId: f.binId, kg: isNum(kg) ? r3(kg) : null, dest: f.dest, productId: st.productId || null, by: String(f.by || '').trim(), note: String(f.note || '').trim() } };
  }
  function validateJob(job, ctx) {
    const E = [], W = [], calc = {};
    const cfgP = ctx.cfgP;
    const blend = job.mode === 'blend';
    const outs = jobOutputs(job).map(o => ({ productId: o.productId || '', ext: o.targetExtraction, kgT: o.targetKg, bins: (o.bins || []).filter(Boolean) }));
    if (!outs.length || outs.some(o => !o.productId)) E.push({ code: 'no_product' });
    const pids = outs.map(o => o.productId).filter(Boolean);
    if (new Set(pids).size !== pids.length) E.push({ code: 'product_dup' });
    if (!job.lineId) E.push({ code: 'no_line' });
    // grão derivado (v1.8.0): só o produto principal (1.º da lista) tem extracção; G = quantidade ÷ extracção.
    // Os restantes produtos têm apenas quantidade (kg). Grão não é introduzido à mão.
    const multi = outs.length > 1;
    const tag = o => multi ? { productId: o.productId } : {};
    const mainOut = outs[0] || {};
    const mainKg = num(mainOut.kgT, 'kg'), mainExt = num(mainOut.ext);
    let kg = null;
    if (mainKg === null) E.push(Object.assign({ code: 'need', field: 'targetKg' }, tag(mainOut)));
    else if (isNaN(mainKg) || mainKg <= 0) E.push(Object.assign({ code: 'bad', field: 'targetKg' }, tag(mainOut)));
    if (mainExt === null) E.push(Object.assign({ code: 'need', field: 'targetExtraction' }, tag(mainOut)));
    else if (isNaN(mainExt) || mainExt <= 0 || mainExt > 100) E.push(Object.assign({ code: 'bad', field: 'targetExtraction' }, tag(mainOut)));
    if (isNum(mainKg) && mainKg > 0 && isNum(mainExt) && mainExt > 0 && mainExt <= 100) kg = Math.round(mainKg * 100 / mainExt * 1000) / 1000;
    outs.slice(1).forEach(o => {
      const q = num(o.kgT, 'kg');
      if (q === null) E.push(Object.assign({ code: 'need', field: 'targetKg' }, tag(o)));
      else if (isNaN(q) || q <= 0) E.push(Object.assign({ code: 'bad', field: 'targetKg' }, tag(o)));
    });
    const m1 = num(job.m1);
    if (m1 === null) E.push({ code: 'need', field: 'm1' }); else if (isNaN(m1) || m1 <= 0 || m1 >= 100) E.push({ code: 'bad', field: 'm1' });
    let kgh = feedKghOf(job);
    if (kgh === null) kgh = job.lineId ? defaultFeedKgh(cfgP, job.lineId) : null;
    if (kgh === null || isNaN(kgh) || kgh <= 0) E.push({ code: 'bad', field: 'feedKgh' });

    // linha ocupada
    if (job.lineId && (ctx.jobs || []).some(j => j.status === 'running' && j.lineId === job.lineId && j.uid !== job.uid))
      E.push({ code: 'line_busy' });

    // origem: silos de milho sujo (B01–B04)
    const srcs = (job.sources || []).filter(Boolean);
    const recipe = job.recipe;
    if (!recipeSet(recipe)) E.push({ code: 'recipe_not_set' });
    else if (recipe.colours.some(x => COLOURS.indexOf(x) < 0) || recipe.grades.some(x => SILO_GRADES.indexOf(x) < 0)) E.push({ code: 'recipe_bad' });
    if (!srcs.length) E.push({ code: 'no_source' });
    calc.offRecipe = [];
    let m0 = null, imp = null;
    if (!blend) {
      m0 = num(job.m0); imp = num(job.impurities);
      if (m0 === null) E.push({ code: 'need', field: 'm0' }); else if (isNaN(m0) || m0 < 0 || m0 >= 100) E.push({ code: 'bad', field: 'm0' });
      if (imp === null) E.push({ code: 'need', field: 'impurities' }); else if (isNaN(imp) || imp < 0 || imp > 100) E.push({ code: 'bad', field: 'impurities' });
    }
    if (srcs.length) {
      if (new Set(srcs).size !== srcs.length) E.push({ code: 'source_dup' });
      srcs.forEach(id => { if ((ctx.holds || {})[id]) E.push({ code: 'bin_hold', bin: id }); });   // v2.13.0: bin de milho sujo retida pelo CQ
      const slots = [];
      srcs.forEach(id => {
        const b = (cfgP.dirtyBins || []).find(x => x.id === id);
        if (!b) { E.push({ code: 'source_unknown', bin: id }); return; }
        if (job.lineId && b.lines.indexOf(job.lineId) < 0) E.push({ code: 'source_line', bin: id });
        const others = (ctx.jobs || []).filter(j => j.uid !== job.uid);
        const st = dirtyBinState(id, ctx.moves, others);
        const lv = binLevel(id, Object.assign({}, ctx, { jobs: others }));   // v2.4.0: nível com a leitura da manhã
        if (lv && isNum(lv.kg)) st.kg = lv.kg;
        if (st.kg <= 0) E.push({ code: 'source_empty', bin: id });
        if (recipeSet(recipe)) {
          const bad = [];
          st.comps.forEach(c => { const f = recipeFit(recipe, c, ctx.millType); if (!f.ok) bad.push({ why: f.why, colour: c.colour, grade: c.grade, silos: c.silos }); });
          if (bad.length) {
            // cor ou grau fora da receita da ordem: registado (aviso); outro cereal/sem designação: bloqueia
            const soft = bad.every(x => x.why === 'colour' || x.why === 'grade');
            if (soft) calc.offRecipe.push({ bin: id, items: bad });
            else E.push({ code: 'source_incompatible', bin: id, why: bad.find(x => x.why !== 'colour' && x.why !== 'grade').why, items: bad });
          }
        }
        slots.push({ id, avail: Math.max(0, st.kg) });
      });
      if (calc.offRecipe.length) W.push({ code: 'off_recipe', bins: calc.offRecipe.map(x => x.bin).join(', ') });
      if (blend) {
        // percentagens, humidade e impurezas por silo de moagem
        let sum = 0, mw = 0, iw = 0, okM = true, okI = true;
        const parts = [];
        srcs.forEach(id => {
          const b = (job.blend || {})[id] || {};
          const pct = num(b.pct), bm = num(b.m0), bi = num(b.impurities);
          if (pct === null || isNaN(pct) || pct <= 0 || pct > 100) { E.push({ code: 'blend_pct', bin: id }); return; }
          if (bm === null || isNaN(bm) || bm < 0 || bm >= 100) { E.push({ code: 'blend_m0', bin: id }); okM = false; }
          if (bi === null || isNaN(bi) || bi < 0 || bi > 100) { E.push({ code: 'blend_imp', bin: id }); okI = false; }
          sum += pct;
          if (okM && isNum(bm)) mw += pct * bm;
          if (okI && isNum(bi)) iw += pct * bi;
          parts.push({ id, pct });
        });
        if (parts.length === srcs.length && Math.abs(sum - 100) > 0.01) E.push({ code: 'blend_sum', sum: Math.round(sum * 100) / 100 });
        if (Math.abs(sum - 100) <= 0.01 && parts.length === srcs.length) {
          if (okM) m0 = Math.round(mw / 100 * 100) / 100;
          if (okI) imp = Math.round(iw / 100 * 100) / 100;
          if (isNum(kg) && kg > 0) {
            calc.alloc = parts.map(p => ({ bin: p.id, kg: Math.round(kg * p.pct / 100 * 1000) / 1000, pct: p.pct }));
            // défice por silo de milho sujo → fila de alimentação (silos da fila, pela ordem; troca registada)
            const deficits = [];
            calc.alloc.forEach(a => {
              const sl = slots.find(x => x.id === a.bin);
              const d = sl ? Math.round((a.kg - sl.avail) * 1000) / 1000 : 0;
              if (d > 0) deficits.push({ bin: a.bin, deficit: d });
            });
            calc.feedPlan = deficits.length ? planFeed(deficits, job.feedQueue || {}, ctx).plans : [];
            calc.feedPlan.forEach(p => {
              p.invalid.forEach(id => E.push({ code: 'feed_silo_invalid', silo: id }));
              if (p.short > 0) E.push({ code: 'feed_short', silo: p.bin, bin: p.bin, short: p.short, queued: p.queued });
            });
          }
        }
      } else if (isNum(kg) && kg > 0) {
        const a = allocate(kg, slots);
        calc.alloc = a.parts.map(p => ({ bin: p.silo, kg: p.kg }));
        if (a.short > 0) E.push({ code: 'source_short', short: a.short });
        srcs.forEach(id => { if (!a.parts.some(p => p.silo === id) && a.short === 0) W.push({ code: 'source_unused', bin: id }); });
      }
    }

    // silo(s) de milho temperado da linha
    const temp = (job.tempered || []).filter(Boolean);
    if (!temp.length) E.push({ code: 'no_tempered' });
    temp.forEach(id => {
      const b = (cfgP.temperedBins || []).find(x => x.id === id);
      if (!b) E.push({ code: 'tempered_unknown', bin: id });
      else if (job.lineId && b.lines.indexOf(job.lineId) < 0) E.push({ code: 'tempered_line', bin: id });
    });

    // produto esperado: quantidade alvo (kg) de cada produto; silos de produto (linha, produto, capacidade)
    const binOwner = {};
    calc.outputs = [];
    let expTotal = 0, capTotal = 0;
    outs.forEach((o, idx) => {
      const qty = num(o.kgT, 'kg');
      const exp = isNum(qty) && qty > 0 ? r0(qty) : null;
      if (isNum(exp)) expTotal += exp;
      if (!o.bins.length) E.push(Object.assign({ code: 'no_bin' }, tag(o)));
      let capKnown = 0, unknownLevel = false, missingCap = false;
      const poolP = [];                                       // fila de silos de produto (ordem escolhida), capacidade vazia
      o.bins.forEach(id => {
        if ((ctx.holds || {})[id]) { E.push({ code: 'bin_hold', bin: id }); return; }   // v2.13.0: bin de produto retida pelo CQ
        if (binOwner[id] !== undefined) { E.push({ code: 'bin_dup', bin: id }); return; }
        binOwner[id] = o.productId;
        const b = cfgP.bins.find(x => x.id === id);
        const r = binCheck(b, o.productId, job.lineId, ctx.binEvents);
        if (!r.ok) { E.push(Object.assign({ code: r.why, bin: id, current: r.current }, tag(o))); return; }
        const lv = binLevel(id, Object.assign({}, ctx, { jobs: (ctx.jobs || []).filter(j => j.uid !== job.uid) }));
        if (!isNum(b.capKg)) missingCap = true;
        else if (lv && isNum(lv.kg)) {                      // v2.4.0: nível conhecido pela leitura da manhã
          if (lv.freeKg <= 0) { E.push(Object.assign({ code: 'bin_full', bin: id, cap: b.capKg }, tag(o))); return; }
          capKnown += lv.freeKg; poolP.push({ id, avail: lv.freeKg });
        }
        else if (r.current) unknownLevel = true;            // já tem o mesmo produto e sem leitura: nível desconhecido
        else { capKnown += b.capKg; poolP.push({ id, avail: b.capKg }); }
      });
      // próximas bins da fila: da linha, vazias ou com o mesmo produto, com espaço, ainda não escolhidas (pela ordem das Definições)
      const nextBins = (cfgP.bins || []).filter(b => o.bins.indexOf(b.id) < 0 && binOwner[b.id] === undefined && b.lines.indexOf(job.lineId) >= 0
        && binCheck(b, o.productId, job.lineId, ctx.binEvents).ok).map(b => ({ b, lv: binLevel(b.id, ctx) }))
        .filter(x => !x.lv || !isNum(x.lv.kg) || x.lv.freeKg > 0).map(x => ({ bin: x.b.id, freeKg: x.lv && isNum(x.lv.kg) ? x.lv.freeKg : null }));
      capTotal += capKnown;
      if (o.bins.length && isNum(exp) && !missingCap) {
        if (!unknownLevel && exp > capKnown) E.push(Object.assign({ code: 'bin_capacity', need: exp, cap: capKnown }, tag(o)));
        else if (unknownLevel && exp > capKnown) W.push(Object.assign({ code: 'bin_level_unknown' }, tag(o)));
      }
      // troca automática entre silos de produto pela ordem da fila (registada); só quando a capacidade é conhecida
      const pr = isNum(exp) && exp > 0 && !unknownLevel ? planQueue([{ key: o.productId, kg: exp }], poolP) : { parts: [], switches: [], empties: [] };
      calc.outputs.push({ productId: o.productId, colour: o.colour || '', extraction: idx === 0 && isNum(mainExt) ? mainExt : null, expectedKg: exp, bins: o.bins.slice(),
        binPlan: pr.parts.map(p => ({ bin: p.silo, kg: p.kg })), binSwitches: pr.switches.map(s => ({ from: s.from, to: s.to })), nextBins });
    });
    calc.extraction = isNum(mainExt) ? mainExt : null;     // extracção do produto principal
    calc.grainKg = isNum(kg) ? r0(kg) : null;               // grão derivado
    calc.expectedKg = outs.length ? expTotal : null;        // total de produtos (kg)
    calc.binCapKg = capTotal;

    // água
    if (isNum(kg) && kg > 0 && isNum(m0) && isNum(m1) && m0 >= 0 && m1 > 0 && m1 < 100) {
      calc.m0 = m0; calc.impurities = imp;
      calc.waterL = r0(waterFor(kg, m0, m1));
      if (m1 <= m0) W.push({ code: 'no_water' });
      if (isNum(kgh) && kgh > 0) {
        calc.feedKgh = Math.round(kgh * 100) / 100;
        calc.waterLh = r0(waterRate(kgh, m0, m1));
        calc.hours = r1(kg / kgh);
        const dmax = dampenerMax(cfgP, job.lineId);
        calc.dampenerMaxLh = dmax;
        if (isNum(dmax) && calc.waterLh > dmax) E.push({ code: 'dampener_max', need: calc.waterLh, max: dmax });
      }
    }
    return soften({ errors: E, warnings: W, calc, values: { grainKg: kg, m0, m1, impurities: imp, feedKgh: kgh } });
  }

  // Máximo do molhador da linha (v1.4.0); sem valor da linha → valor único antigo
  function dampenerMax(cfgP, lineId) {
    const v = cfgP && cfgP.dampenerMaxLhByLine ? cfgP.dampenerMaxLhByLine[lineId] : undefined;
    return isNum(v) ? v : (cfgP && isNum(cfgP.dampenerMaxLh) ? cfgP.dampenerMaxLh : null);
  }

  // ---------- humidade do milho por turno (ordem em curso) ----------
  // Cada turno regista a humidade do milho a entrar; recalcula o caudal de água para o alvo da ordem.
  // cfgP (opcional, v1.4.0): usa o máximo actual do molhador da linha em vez do guardado no arranque da ordem
  function readingCalc(job, m0, cfgP) {
    const v = num(m0);
    if (v === null || isNaN(v) || v < 0 || v >= 100) return { error: 'bad' };
    const lh = r0(waterRate(feedKghOf(job), v, job.m1));
    const max = cfgP ? dampenerMax(cfgP, job.lineId) : job.dampenerMaxLh;
    return { m0: v, waterLh: lh, max, over: isNum(max) && lh > max, noWater: v >= job.m1 };
  }
  // Falta a leitura deste turno? (a leitura de arranque conta se a ordem começou neste turno)
  function needsShiftReading(job, shiftStart) {
    if (!job || job.status !== 'running') return false;
    if (job.startedAt >= shiftStart) return false;
    return !(job.readings || []).some(r => r.t >= shiftStart && (r.kind !== 'lab' || isNum(r.m0)));   // v2.3.0: leitura do laboratório só com milho húmido não conta
  }

  // ---------- configuração de produção: validação ----------
  // Texto de silos de produto: "34:C,D:60000; 45:C:188000" (silo:linhas:capacidade kg, capacidade opcional)
  function parseBins(text, lineIds) {
    const out = [], errors = [];
    String(text || '').split(/[;\n]+/).map(s => s.trim()).filter(Boolean).forEach(part => {
      const m = part.match(/^([A-Za-z0-9-]{1,12})\s*:\s*([A-Za-z,\s]+?)\s*(?::\s*([0-9.,]+)\s*t?)?$/);
      if (!m) { errors.push(part); return; }
      const lines = [...new Set(m[2].toUpperCase().split(/[,\s]+/).filter(Boolean).join('').split(''))];
      if (!lines.length || lines.some(l => lineIds.indexOf(l) < 0)) { errors.push(part); return; }
      if (out.some(b => b.id === m[1].toUpperCase())) { errors.push(part); return; }
      let capKg = null;
      if (m[3] !== undefined) { capKg = num(m[3]); if (capKg === null || isNaN(capKg) || capKg <= 0) { errors.push(part); return; } }
      out.push({ id: m[1].toUpperCase(), lines: lines.sort(), capKg });
    });
    return { bins: out, errors };
  }
  const binsText = bins => bins.map(b => b.id + ':' + b.lines.join(',') + (isNum(b.capKg) ? ':' + b.capKg : '')).join('; ');

  // Lista de silos de grão: "S01–S21" ou "S01, S02, …"
  function parseSiloList(text) {
    const out = [], errors = [];
    String(text || '').split(/[,;\n]+/).map(x => x.trim().toUpperCase()).filter(Boolean).forEach(part => {
      const m = part.match(/^([A-Z]+)(\d+)\s*[-–]\s*([A-Z]+)(\d+)$/);
      if (m && m[1] === m[3] && Number(m[2]) <= Number(m[4]) && Number(m[4]) - Number(m[2]) < 200) {
        for (let i = Number(m[2]); i <= Number(m[4]); i++) out.push(m[1] + String(i).padStart(m[2].length, '0'));
      } else if (/^[A-Z0-9-]{1,12}$/.test(part)) out.push(part);
      else errors.push(part);
    });
    const dup = out.filter((x, i) => out.indexOf(x) !== i);
    return { silos: [...new Set(out)], errors: errors.concat(dup.map(d => 'dup:' + d)) };
  }
  // Snapshot da app de Silos: IDs fora da lista canónica (para aviso na importação)
  const nonCanonical = (snapshot, grainSilos) => (snapshot ? snapshot.silos : []).map(s => s.id).filter(id => (grainSilos || []).indexOf(id) < 0);

  function validateProdConfig(c) {
    const e = [];
    Object.keys(c.lineKgDay || {}).forEach(k => { const v = c.lineKgDay[k]; if (!isNum(v) || v <= 0) e.push('lineKgDay:' + k); });
    if (!isNum(c.dampenerMaxLh) || c.dampenerMaxLh <= 0) e.push('dampenerMaxLh');
    Object.keys(c.dampenerMaxLhByLine || {}).forEach(k => { const v = c.dampenerMaxLhByLine[k]; if (!isNum(v) || v <= 0) e.push('dampenerLine:' + k); });
    Object.keys(c.extraction || {}).forEach(k => { const v = c.extraction[k]; if (v !== null && (!isNum(v) || v <= 0 || v > 100)) e.push('extraction:' + k); });
    Object.keys(c.recipes || {}).forEach(k => {
      const r = c.recipes[k];
      if (r.colours.some(x => COLOURS.indexOf(x) < 0) || r.grades.some(x => SILO_GRADES.indexOf(x) < 0)) e.push('recipe:' + k);
    });
    if (!Array.isArray(c.bins) || !c.bins.length) e.push('bins');
    if (!Array.isArray(c.dirtyBins) || !c.dirtyBins.length) e.push('dirtyBins');
    if (!Array.isArray(c.temperedBins) || !c.temperedBins.length) e.push('temperedBins');
    if (!Array.isArray(c.grainSilos) || !c.grainSilos.length || c.grainSilos.some(x => !/^[A-Z0-9-]{1,12}$/.test(x))) e.push('grainSilos');
    // o mesmo ID não pode existir em duas listas
    const all = [].concat(c.grainSilos || [], (c.dirtyBins || []).map(b => b.id), (c.temperedBins || []).map(b => b.id), (c.bins || []).map(b => b.id));
    if (new Set(all).size !== all.length) e.push('dupIds');
    Object.keys(c.leaders || {}).forEach(k => { const v = c.leaders[k]; if (['A', 'B', 'C', 'D'].indexOf(k) < 0 || typeof v !== 'string' || v.length > 60) e.push('leader:' + k); });
    return e;
  }
  // Lista de alterações (auditoria)
  function prodConfigDiff(a, b) {
    const d = [];
    const cmp = (field, x, y) => { const sx = JSON.stringify(x === undefined ? null : x), sy = JSON.stringify(y === undefined ? null : y); if (sx !== sy) d.push({ field, old: sx, new: sy }); };
    const keys = (o1, o2) => [...new Set(Object.keys(o1 || {}).concat(Object.keys(o2 || {})))];
    keys(a.lineKgDay, b.lineKgDay).forEach(k => cmp('lineKgDay.' + k, (a.lineKgDay || {})[k], (b.lineKgDay || {})[k]));
    cmp('dampenerMaxLh', a.dampenerMaxLh, b.dampenerMaxLh);
    keys(a.dampenerMaxLhByLine, b.dampenerMaxLhByLine).forEach(k => cmp('dampenerMaxLh.' + k, (a.dampenerMaxLhByLine || {})[k], (b.dampenerMaxLhByLine || {})[k]));
    keys(a.extraction, b.extraction).forEach(k => cmp('extraction.' + k, (a.extraction || {})[k], (b.extraction || {})[k]));
    keys(a.recipes, b.recipes).forEach(k => cmp('recipe.' + k, (a.recipes || {})[k], (b.recipes || {})[k]));
    cmp('bins', binsText(a.bins || []), binsText(b.bins || []));
    cmp('floors', a.floors || [], b.floors || []);
    cmp('pneuSections', pneuSections(a), pneuSections(b));
    cmp('maizeLimits', maizeQcLimits(a), maizeQcLimits(b));
    cmp('b1Target', b1Target(a), b1Target(b));
    const pa = procMaintCfg(a), pb = procMaintCfg(b);
    PROC_GROUPS.forEach(g => { cmp('procMaint.' + g + '.sections', pa[g].sections, pb[g].sections); cmp('procMaint.' + g + '.tasks', pa[g].tasks, pb[g].tasks); });
    ['A', 'B', 'C', 'D'].forEach(k => cmp('leader.' + k, ((a.leaders || {})[k]) || '', ((b.leaders || {})[k]) || ''));
    cmp('grainSilos', (a.grainSilos || []).join(','), (b.grainSilos || []).join(','));
    cmp('dirtyBins', binsText(a.dirtyBins || []), binsText(b.dirtyBins || []));
    cmp('temperedBins', binsText(a.temperedBins || []), binsText(b.temperedBins || []));
    const ca = {}, cb = {};
    (a.downtimeCodes || []).forEach(c => { ca[c.code] = c; }); (b.downtimeCodes || []).forEach(c => { cb[c.code] = c; });
    keys(ca, cb).forEach(k => ['name', 'namePt', 'tier3', 'oee', 'active'].forEach(f => cmp('code.' + k + '.' + f, (ca[k] || {})[f], (cb[k] || {})[f])));
    return d;
  }

  // ---------- códigos de paragem: validação da lista editada ----------
  function validateCodes(list) {
    const e = [], seen = new Set();
    (list || []).forEach(c => {
      if (!/^[A-Z][0-9]{2,3}$/.test(c.code || '')) e.push('code:' + (c.code || '?'));
      else if (seen.has(c.code)) e.push('dup:' + c.code);
      seen.add(c.code);
      if (!String(c.name || '').trim()) e.push('name:' + c.code);
      if (c.tier3 && TIER3.indexOf(c.tier3) < 0) e.push('tier3:' + c.code);
      if (c.oee && OEE_TREAT.indexOf(c.oee) < 0) e.push('oee:' + c.code);
    });
    if (!(list || []).some(c => c.active !== false)) e.push('empty');
    return e;
  }

  // ---------- diário de turno ----------
  // entradas: {kind:'issue'|'activity', t, prodDay, period, lineId, ...}; anulação = novo registo {kind:'void', voids:uid}
  function effectiveLog(entries) {
    const voided = new Set((entries || []).filter(e => e.kind === 'void').map(e => e.voids));
    return (entries || []).filter(e => e.kind !== 'void' && !voided.has(e.uid));
  }
  // Ocorrência: com paragem (min > 0) exige código de paragem válido; sem paragem o código é opcional.
  function validateIssue(o, codes) {
    const e = [];
    const dt = num(o.downtimeMin);
    if (dt !== null && (isNaN(dt) || dt < 0 || dt > 24 * 60)) e.push('downtimeMin');
    const cd = o.code ? findCode(o.code, codes) : null;
    if (o.code && (!cd || cd.active === false)) e.push('code');
    else if (!o.code && isNum(dt) && dt > 0) e.push('code');
    if (!String(o.description || '').trim()) e.push('description');
    return e;
  }
  // minutes from start to end (HH:MM), across midnight; equal times = 0
  function reprocMins(a, b) {
    const m = x => { const [h, mi] = String(x || '').split(':').map(Number); return h * 60 + mi; };
    if (!/^\d{2}:\d{2}$/.test(String(a || '')) || !/^\d{2}:\d{2}$/.test(String(b || ''))) return null;
    return (m(b) - m(a) + 1440) % 1440;
  }
  // rate as % of 4 bags per hour (owner); null without time
  const REPROC_BAGS_PER_HOUR = 4;
  const reprocPct = (bags, mins) => (bags > 0 && mins > 0) ? Math.round(bags / (mins / 60) / REPROC_BAGS_PER_HOUR * 1000) / 10 : null;
  function validateActivity(o) {
    const e = [];
    if (ACT_TYPES.indexOf(o.type) < 0) e.push('type');
    if (o.type === 'housekeeping' && !String(o.floor || '').trim()) e.push('floor');
    // v2.14.0 (Zhax, 16-11-2026): KPI 'bags re-processed in available time' = (bags ÷ hours spent re-processing ÷ 4) as %.
    // Re-processing records the bags and the start / end time; kg is optional.
    if (o.type === 'reprocessing') {
      const b = num(o.bags);
      if (b === null || isNaN(b) || b <= 0 || Math.round(b) !== b) e.push('bags');
      if (!/^\d{2}:\d{2}$/.test(String(o.startTime || ''))) e.push('startTime');
      if (!/^\d{2}:\d{2}$/.test(String(o.endTime || ''))) e.push('endTime');
      else if (reprocMins(o.startTime, o.endTime) <= 0) e.push('endTime');
      const q = String(o.qtyKg == null ? '' : o.qtyKg).trim() === '' ? null : num(o.qtyKg, 'kg');
      if (q !== null && (isNaN(q) || q <= 0)) e.push('qtyKg');
    }
    if (o.type !== 'housekeeping' && o.type !== 'reprocessing' && !String(o.description || '').trim()) e.push('description');
    return e;
  }
  // Registos de um turno (dia de produção + período)
  // range: [início, fim) do turno em ms; d: {log, jobs, now}
  function shiftSummary(day, period, range, d) {
    const log = effectiveLog(d.log).filter(x => x.prodDay === day && x.period === period);
    const byTime = (a, b) => a.t - b.t || (a.createdAt || 0) - (b.createdAt || 0);   // mesma hora: ordem de gravação
    const issues = log.filter(x => x.kind === 'issue').sort(byTime);
    const acts = log.filter(x => x.kind === 'activity').sort(byTime);
    const now = isNum(d.now) ? d.now : Date.now();
    const jobs = (d.jobs || []).filter(j => j.startedAt < range[1] && (j.closedAt || now) >= range[0]).sort((a, b) => a.startedAt - b.startedAt);
    const downtime = issues.reduce((s, i) => s + (isNum(i.downtimeMin) ? i.downtimeMin : 0), 0);
    // Por categoria Tier 3 e tratamento OEE, a partir do código gravado no registo (cópia no momento)
    const byTier3 = {}, byOee = {}, byCat = {}, byAct = {};
    issues.forEach(i => {
      if (!(isNum(i.downtimeMin) && i.downtimeMin > 0)) return;
      if (STOP_ACTS.indexOf(i.activity) >= 0) { byAct[i.activity] = byAct[i.activity] || { n: 0, min: 0 }; byAct[i.activity].n++; byAct[i.activity].min += i.downtimeMin; }
      const ck = STOP_CATS.indexOf(i.category) >= 0 ? i.category : 'other';   // wsl (Zhax, 03-12-2026): total por categoria no fim do turno
      byCat[ck] = byCat[ck] || { n: 0, min: 0 }; byCat[ck].n++; byCat[ck].min += i.downtimeMin;
      const c = i.codeInfo || findCode(i.code, d.codes) || {};
      const k = c.tier3 || '', o = c.oee || '';
      byTier3[k] = (byTier3[k] || 0) + i.downtimeMin; byOee[o] = (byOee[o] || 0) + i.downtimeMin;
    });
    return { issues, acts, jobs, downtimeMin: downtime, byTier3, byOee, byCat, byAct, openIssues: issues.filter(i => i.status !== 'closed').length };
  }

  // ---------- login / logout de turno e paragens (v2.7.0, Zhax 12-11-2026) ----------
  // Balanças do turno, com os nomes do SCADA (Z.F = Animal Meal, confirmado por Zhax a 12-11-2026).
  const SCALES = ['clean', 'screenings', 'b1', 'flour1', 'flour2', 'germ', 'zf'];
  const SCALE_SCADA = { clean: 'Clean', screenings: 'Screening', b1: 'B1', flour1: 'Flour 1', flour2: 'Flour 2', germ: 'Germ', zf: 'Z.F' };
  // Categoria da paragem → nível dos Downtime Codes v3 (mecânica e eléctrica são avarias: Breakdown)
  // v2.18.0 (Zhax, 26-11-2026): tipo da paragem pelo prefixo do código v3 — Pxx Processo, Oxx Planeada, Axx Mecânica/Eléctrica.
  // «Outra» (Assumido): só os códigos «outro» P50, A50, O50. O nível OEE (tier3) de cada código não muda.
  const STOP_CATS = ['mechanical', 'electrical', 'process', 'planned', 'other'];
  const STOP_ACTS = ['transfer', 'cleaning', 'production'];   // Zhax 14-12-2026: actividade parada (além da categoria e do código)
  const STOP_PREFIX = { mechanical: 'A', electrical: 'A', process: 'P', planned: 'O' };
  const codeInCat = (c, cat) => cat === 'other' ? /^[APO]50$/.test(c.code) : !!STOP_PREFIX[cat] && String(c.code).charAt(0) === STOP_PREFIX[cat];
  const codesForCat = (cat, list) => (list || DOWNTIME_CODES).filter(c => c.active !== false && codeInCat(c, cat));
  // f: {category, code, start, end (ms), fault, action}. Duração calculada (minutos inteiros); avaria precisa de descrição da falha.
  function validateStop(f, list) {
    const e = [];
    if (STOP_CATS.indexOf(f.category) < 0) e.push('category');
    const cd = f.code ? findCode(f.code, list) : null;
    if (!cd || cd.active === false || !codeInCat(cd, f.category)) e.push('code');
    const a = Number(f.start), b = Number(f.end);
    if (!isFinite(a) || !f.start) e.push('start');
    if (f.pending) { /* Zhax 16-12-2026: em curso — só a hora de início; o fim entra quando terminar (ou no logout) */ }
    else if (!isFinite(b) || !f.end) e.push('end');
    else if (isFinite(a) && (b < a || b - a > 24 * 3600000)) e.push('end');
    if (!String(f.fault || '').trim()) e.push('fault');
    if (f.activity !== undefined && STOP_ACTS.indexOf(f.activity) < 0) e.push('activity');
    return { errors: e, downtimeMin: !f.pending && e.indexOf('start') < 0 && e.indexOf('end') < 0 ? Math.round((b - a) / 60000) : null };
  }
  // Zhax 16-12-2026: paragem em curso (running: true, sem fim). No logout: «feita» (hora de fim) ou «pendente».
  // Pendente: o registo do turno fecha no fim do turno (os minutos desse turno ficam nele) e abre-se um registo novo no turno
  // seguinte, a começar no início desse turno (continues = uid anterior; firstStartT = início real). Cada turno/dia só tem os seus minutos.
  const runningStops = (log, day, period) => effectiveLog(log).filter(x => x.kind === 'issue' && x.running && !isNum(x.endT) && (day === undefined || (x.prodDay === day && x.period === period)));
  function finishStop(rec, endMs) {
    if (!isNum(endMs) || !isNum(rec.startT) || endMs < rec.startT || endMs - rec.startT > 24 * 3600000) return null;
    return Object.assign({}, rec, { endT: endMs, downtimeMin: Math.round((endMs - rec.startT) / 60000), running: false });
  }
  // shiftEndMs = fim do turno do registo (= início do turno seguinte). next: campos novos (uid, prodDay, period, crew, shift...) do turno seguinte
  function carryStop(rec, shiftEndMs, next) {
    const closed = finishStop(rec, Math.max(shiftEndMs, rec.startT));
    if (!closed) return null;
    closed.carried = true;
    const keep = ['category', 'activity', 'lineId', 'code', 'codeInfo', 'equipment', 'description', 'action', 'consumables'];
    const nx = Object.assign({ kind: 'issue' }, ...keep.filter(k => rec[k] !== undefined).map(k => ({ [k]: rec[k] })), next || {},
      { t: shiftEndMs, startT: shiftEndMs, endT: null, downtimeMin: null, running: true, status: 'open', continues: rec.uid, firstStartT: rec.firstStartT || rec.startT });
    closed.carriedTo = nx.uid || null;
    return { closed, next: nx };
  }
  // Leituras das balanças (texto → kg); em branco fica null (nunca 0); inválido → erro
  // v2.9.0 (Zhax, 14-11-2026): leituras das balanças com vírgula a cada 3 algarismos (1,234,567); também aceita 1.234.567 e 1 234 567
  function scaleNum(raw) {
    const s = String(raw).trim();
    if (/^\d{1,3}(,\d{3})+$/.test(s)) return Number(s.replace(/,/g, ''));
    return num(s, 'kg');
  }
  const fmtScale = v => isNum(v) ? Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
  // Trabalhos do turno (lista fixa, Zhax 14-11-2026); 'other' leva texto
  // v2.15.0 (Zhax, 16-11-2026): manutenção de processo pela equipa de produção, no separador Turno.
  // Grupos fixos; secções e tarefas editáveis em Definições → Produção. Tarefa '@código' = texto da app (traduzido); outra = texto escrito.
  // 'X*n' na lista de secções = n secções X-1 … X-n (1C*4 → 1C-1 … 1C-4).
  // v2.22.0 (Zhax, 26-11-2026): filtros CF01–CF07, condutas de exaustão CF01–CF07, separadores CS01/CS02, despedregadores CT01/CT02, turbo-peneiro CT-P
  const PROC_GROUPS = ['plansifter', 'filter', 'exhaust', 'separator', 'stoner', 'turbo'];
  const CF = ['CF01', 'CF02', 'CF03', 'CF04', 'CF05', 'CF06', 'CF07'];
  const PROC_TASK_CODES = ['clean', 'service', 'cleanSleeves', 'changeSleeves', 'cleanScreens', 'repairScreens', 'cleanTrunking'];
  function expandSections(text) {
    const out = [];
    String(text || '').split(/[,\n;]/).map(x => x.trim()).filter(Boolean).forEach(x => {
      const m = x.match(/^(.+?)\s*[*×x]\s*(\d{1,2})$/);
      if (m && Number(m[2]) > 1) for (let i = 1; i <= Number(m[2]); i++) out.push(m[1].trim() + '-' + i);
      else out.push(m ? m[1].trim() : x);
    });
    return out.filter((x, i, a) => a.indexOf(x) === i);
  }
  const PROC_MAINT_DEFAULT = {
    plansifter: { sections: expandSections('1C*4, 2C, B1*3, B2*2, B3, B4, G1*2, G2, G3, Div.1, Div.2&3, R1*2, R2*2, R3, R4, R5, R6/R7'), tasks: ['@service'] },
    filter: { sections: CF.slice(), tasks: ['@cleanSleeves', '@changeSleeves'] },
    exhaust: { sections: CF.slice(), tasks: ['@cleanTrunking'] },
    separator: { sections: ['CS01', 'CS02'], tasks: ['@cleanScreens', '@repairScreens'] },
    stoner: { sections: ['CT01', 'CT02'], tasks: ['@clean', '@service'] },     // Zhax 26-11-2026: limpar, serviço
    turbo: { sections: ['CT-P'], tasks: ['@clean', '@service'] }
  };
  const procMaintCfg = cfgP => { const c = (cfgP && cfgP.procMaint) || {}; const o = {}; PROC_GROUPS.forEach(g => { o[g] = c[g] && Array.isArray(c[g].sections) && Array.isArray(c[g].tasks) && c[g].tasks.length ? (c[g].sections.length ? c[g] : Object.assign({}, c[g], { sections: PROC_MAINT_DEFAULT[g].sections.slice() })) : PROC_MAINT_DEFAULT[g]; }); return o; };
  function validateProcMaint(o, cfg) {
    const e = [], g = cfg && cfg[o.group];
    if (!g) e.push('procGroup');
    else {
      if (g.sections.length && g.sections.indexOf(o.section) < 0) e.push('procSection');
      if (g.tasks.indexOf(o.task) < 0) e.push('procTask');
    }
    return e;
  }
  // Último registo de cada secção de um grupo (registos 'procMaint' em vigor)
  function procLast(log, group) {
    const m = {};
    effectiveLog(log).filter(x => x.kind === 'procMaint' && x.group === group).sort((a, b) => a.t - b.t).forEach(x => { m[x.section || ''] = x; });
    return m;
  }
  // Logout (v2.15.0): % feito de cada trabalho marcado no login; 0–100, obrigatório
  function readPct(v) { const n = num(v); return n === null || isNaN(n) || n < 0 || n > 100 ? null : Math.round(n * 10) / 10; }

  // v2.16.0 (Zhax, 17-11-2026): no login e durante o turno — Produção, Limpeza, Reprocessamento: Sim/Não, hora de início e comentário.
  // Login: run {area: {on, at, time, comment}}; mudanças no turno: registo 'runState' {area, on, at, time, comment}.
  // Sem login ou com Produção = Não: não há verificações horárias de amostras.
  const RUN_AREAS = ['production', 'cleaning', 'reproc'];
  // HH:MM de um turno → ms (no turno da noite, horas antes das 07:00 são do dia seguinte); dayStartMs = início do dia de produção (07:00)
  function shiftTimeMs(dayStartMs, period, hm) {
    if (!/^\d{2}:\d{2}$/.test(String(hm || ''))) return null;
    const [h, m] = hm.split(':').map(Number);
    let mins = (h * 60 + m) - 7 * 60;
    if (mins < 0) mins += 24 * 60;
    if (period === 'D' && mins >= 12 * 60) return null;
    if (period === 'N' && mins < 12 * 60) return null;
    return dayStartMs + mins * 60000;
  }
  // Estado de cada área num turno, no instante 'atMs' (o último registo com hora ≤ atMs manda)
  // v2.27.0 (Zhax, 27-11-2026): arranque de reprocessamento (sem limpeza): hora de início, n.º de sacos disponíveis e secção pneumática
  function validateReprocStart(o, cfgP) {
    const e = [], b = num(o.bagsAvail);
    if (!String(o.time || '').trim()) e.push('time');
    if (b === null || isNaN(b) || b < 0 || Math.round(b) !== b) e.push('bags');
    if (!String(o.pneuSection || '').trim() || (cfgP && pneuSections(cfgP).indexOf(o.pneuSection) < 0)) e.push('section');
    return e;
  }
  // v2.27.0 (Zhax, 27-11-2026): amostragem do milho nas três transferências (só registo; sem limites até serem definidos)
  //   silo → D/M: silo, bin D/M, humidade, impurezas, danificados, infestação
  //   D/M → C/M: bin D/M, bin C/M, humidade, água por hora, impurezas
  //   C/M → B1: bin C/M, humidade, tempo nas bins C/M
  const MZQC_STAGES = {
    silo_dm: { ids: ['silo', 'dmBin'], nums: ['moisture', 'impurities', 'damaged'], flags: ['infestation'] },
    dm_cm: { ids: ['dmBin', 'cmBin'], nums: ['moisture', 'waterLh', 'impurities'], flags: [] },
    cm_b1: { ids: ['cmBin'], nums: ['moisture', 'hoursInCm'], flags: [] }
  };
  const MZQC_PCT = { moisture: 1, impurities: 1, damaged: 1 };
  // v2.27.0 (Zhax, 27-11-2026): limites da amostragem do milho (editáveis em Definições → Produção). Sem fonte no ecrã.
  // Para cada valor: warnLo / warnHi = aviso; rejLo / rejHi = rejeitar. Infestação «Sim» = rejeitar. Etapas sem valores = só registo.
  const MZQC_LIMITS_DEFAULT = {
    silo_dm: { moisture: { warnLo: 12.5, warnHi: 14.0, rejHi: 15.0 }, impurities: { warnHi: 2.0, rejHi: 3.0 }, damaged: { warnHi: 1.0, rejHi: 2.0 } },
    dm_cm: {}, cm_b1: {}
  };
  // v2.27.0 (Zhax, 27-11-2026): alvo de humidade à entrada da B1 = 17 % (editável). Mostra-se o desvio; só avisa se houver tolerância definida.
  const B1_TARGET_DEFAULT = { moisture: 17, tol: null };
  function b1Target(cfgP) {
    const c = (cfgP && cfgP.b1Target) || B1_TARGET_DEFAULT;
    return { moisture: isNum(c.moisture) ? c.moisture : B1_TARGET_DEFAULT.moisture, tol: isNum(c.tol) && c.tol >= 0 ? c.tol : null };
  }
  const MZQC_LIM_KEYS = ['warnLo', 'warnHi', 'rejLo', 'rejHi'];
  function maizeQcLimits(cfgP) {
    const c = (cfgP && cfgP.maizeLimits) || MZQC_LIMITS_DEFAULT, out = {};
    Object.keys(MZQC_STAGES).forEach(st => { out[st] = {}; MZQC_STAGES[st].nums.forEach(k => { const L = (c[st] || {})[k]; if (L && MZQC_LIM_KEYS.some(x => isNum(L[x]))) out[st][k] = Object.assign({}, L); }); });
    return out;
  }
  // decisão de uma amostra: 'reject' > 'warn' > 'accept'; sem limites na etapa → 'record'
  function maizeQcDecide(rec, cfgP) {
    const st = rec && rec.stage, L = maizeQcLimits(cfgP)[st] || {}, S = MZQC_STAGES[st];
    if (!S) return { decision: 'record', fails: [] };
    const fails = [];
    Object.keys(L).forEach(k => { const v = rec[k], m = L[k]; if (!isNum(v)) return;
      if ((isNum(m.rejHi) && v > m.rejHi) || (isNum(m.rejLo) && v < m.rejLo)) fails.push({ param: k, decision: 'reject' });
      else if ((isNum(m.warnHi) && v > m.warnHi) || (isNum(m.warnLo) && v < m.warnLo)) fails.push({ param: k, decision: 'warn' }); });
    S.flags.forEach(k => { if (rec[k] === 'yes') fails.push({ param: k, decision: 'reject' }); });
    let target = null;
    if (st === 'cm_b1' && isNum(rec.moisture)) {   // alvo da B1: desvio; aviso fora da tolerância (se definida)
      const T = b1Target(cfgP); target = { value: T.moisture, dev: Math.round((rec.moisture - T.moisture) * 100) / 100, tol: T.tol };
      if (T.tol !== null && Math.abs(target.dev) > T.tol && !fails.some(f => f.param === 'moisture')) fails.push({ param: 'moisture', decision: 'warn', target: true });
    }
    const has = !!(Object.keys(L).length || S.flags.length || (target && target.tol !== null));
    return { decision: fails.some(f => f.decision === 'reject') ? 'reject' : fails.length ? 'warn' : has ? 'accept' : 'record', fails, target };
  }
  const PNEU_SECTIONS_DEFAULT = ['R1-1', 'R1-2', 'R2-1', 'R2-2', 'G2'];
  const pneuSections = cfgP => (cfgP && Array.isArray(cfgP.pneuSections) && cfgP.pneuSections.length ? cfgP.pneuSections : PNEU_SECTIONS_DEFAULT).slice();
  function validateMaizeQc(o, cfgP) {
    const S = MZQC_STAGES[o && o.stage], e = [];
    if (!S) return ['stage'];
    const dm = ((cfgP && cfgP.dirtyBins) || DEFAULT_DIRTY_BINS).map(b => b.id), cm = ((cfgP && cfgP.temperedBins) || DEFAULT_TEMPERED_BINS).map(b => b.id);
    const silos = (cfgP && cfgP.grainSilos && cfgP.grainSilos.length) ? cfgP.grainSilos : GRAIN_SILOS;
    const okId = { silo: v => silos.indexOf(v) >= 0, dmBin: v => dm.indexOf(v) >= 0, cmBin: v => cm.indexOf(v) >= 0 };
    S.ids.forEach(k => { if (!okId[k](o[k])) e.push(k); });
    if (Array.isArray(o.dmBins) && o.dmBins.some(b => !okId.dmBin(b)) && e.indexOf('dmBin') < 0) e.push('dmBin');   // mistura de bins D/M (15-12-2026)
    // Zhax 16-12-2026: na mistura, % de cada bin (soma 100 %, tolerância 0,5)
    if (Array.isArray(o.dmBins) && o.dmBins.length > 1) {
      const pc = o.dmBins.map(b => num(String(((o.dmPcts || {})[b]) == null ? '' : o.dmPcts[b]).trim()));
      if (pc.some(v => !isNum(v) || v <= 0 || v > 100) || Math.abs(pc.reduce((a, v) => a + (isNum(v) ? v : 0), 0) - 100) > 0.5) e.push('dmPct');
    }
    S.nums.forEach(k => {   // humidade obrigatória; os outros podem ficar vazios (não medidos), mas se escritos têm de ser válidos
      const raw = String(o[k] === undefined || o[k] === null ? '' : o[k]).trim();
      if (!raw) { if (k === 'moisture') e.push(k); return; }
      const v = num(raw); if (v === null || isNaN(v) || v < 0 || (MZQC_PCT[k] && v > 100)) e.push(k);
    });
    S.flags.forEach(k => { if (o[k] !== undefined && o[k] !== '' && ['yes', 'no'].indexOf(o[k]) < 0) e.push(k); });
    return e;
  }
  // amostras do dia de produção por etapa, com a média de cada valor
  function maizeQcDay(log, day) {
    const rows = effectiveLog(log).filter(x => x.kind === 'maizeQc' && x.prodDay === day).sort((a, b) => a.t - b.t);
    const out = {};
    Object.keys(MZQC_STAGES).forEach(st => {
      const R = rows.filter(r => r.stage === st), avg = {};
      MZQC_STAGES[st].nums.forEach(k => { const v = R.map(r => r[k]).filter(x => typeof x === 'number' && isFinite(x)); avg[k] = v.length ? Math.round(v.reduce((a, x) => a + x, 0) / v.length * 100) / 100 : null; });
      out[st] = { rows: R, avg };
    });
    return out;
  }
  function runState(log, day, period, atMs) {
    const eff = effectiveLog(log).filter(x => x.prodDay === day && x.period === period);
    const li = eff.filter(x => x.kind === 'login').sort((a, b) => b.t - a.t)[0] || null;
    const out = {};
    RUN_AREAS.forEach(a => { out[a] = { on: false, at: null, comment: '', set: false }; });
    if (!li) return { login: false, areas: out };
    RUN_AREAS.forEach(a => {
      const r = li.run && li.run[a];
      if (r) out[a] = { on: !!r.on, at: r.at || li.t, comment: r.comment || '', set: true };
      else if (a === 'production') out[a] = { on: li.state !== 'off', at: li.t, comment: '', set: true };   // logins antes da v2.16.0
    });
    eff.filter(x => x.kind === 'runState' && RUN_AREAS.indexOf(x.area) >= 0 && (x.at || x.t) <= atMs).sort((a, b) => (a.at || a.t) - (b.at || b.t) || (a.t || 0) - (b.t || 0) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
      .forEach(x => { out[x.area] = Object.assign({ on: !!x.on, at: x.at || x.t, comment: x.comment || '', set: true }, x.on && x.reprocStart ? { bagsAvail: x.bagsAvail, pneuSection: x.pneuSection, reprocStart: true } : {}); });
    return { login: true, areas: out };
  }

  // v2.16.0 (Zhax, 17-11-2026): reconciliação das bins de milho sujo (D/M) e temperado (C/M), em grupo, pelas balanças.
  // D/M: leitura de ontem + recebido dos silos − Limpeza − Impurezas = esperado; comparado com a leitura desta manhã.
  // C/M: leitura de ontem + Limpeza − B1 = esperado (a água da temperagem aparece na diferença). Nada é estimado: falta = null.
  const dayBefore = d => new Date(Date.parse(d + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10);
  const dayAfter = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + (n === undefined ? 1 : n) * 86400000).toISOString().slice(0, 10);
  function groupReading(stocks, day, ids) {
    const ok = (stocks || []).filter(s => s && s.prodDay === day && s.levels && ids.every(id => s.levels[id] && isNum(s.levels[id].kg))).sort((a, b) => b.t - a.t)[0];
    return ok ? { t: ok.t, kg: r3(ids.reduce((a, id) => a + ok.levels[id].kg, 0)), levels: ok.levels, by: ok.by } : null;
  }
  function reconcile(ctx) {
    const c = ctx || {}, day = c.day, prev = dayBefore(day);
    const dm = (c.cfgP.dirtyBins || []).map(b => b.id), cm = (c.cfgP.temperedBins || []).map(b => b.id);
    const lo = per => effectiveLog(c.log).filter(x => x.kind === 'logout' && x.prodDay === prev && x.period === per).sort((a, b) => b.t - a.t)[0] || null;
    const shifts = [lo('D'), lo('N')];
    const scale = k => shifts.every(x => x && x.shiftKg && isNum(x.shiftKg[k])) ? r3(shifts.reduce((a, x) => a + x.shiftKg[k], 0)) : null;
    const clean = scale('clean'), scr = scale('screenings'), b1 = scale('b1');
    const one = (ids, ins, outs) => {
      const y = groupReading(c.stocks, prev, ids), td = groupReading(c.stocks, day, ids);
      const add = ins.every(isNum) && outs.every(isNum) && y ? r3(y.kg + ins.reduce((a, v) => a + v, 0) - outs.reduce((a, v) => a + v, 0)) : null;
      const diff = isNum(add) && td ? r3(td.kg - add) : null;
      return { yesterday: y, today: td, expected: add, diff, diffPct: isNum(diff) && add ? Math.round(diff / add * 1000) / 10 : null };
    };
    const yD = groupReading(c.stocks, prev, dm), tD = groupReading(c.stocks, day, dm);
    const received = yD && tD ? r3((c.moves || []).filter(m => m && m.type === 'TRANSFER' && dm.indexOf(m.binId) >= 0 && m.t > yD.t && m.t <= tD.t && isNum(m.kg)).reduce((a, m) => a + m.kg, 0)) : null;
    // Zhax 16-12-2026: milho limpo (D/M → C/M) = leitura de ontem + recebido dos silos (Grain-Mgt) − leitura de hoje; comparado com a balança Limpeza
    const cleaned = yD && tD && isNum(received) ? r3(yD.kg + received - tD.kg) : null;
    return { day, prev, scales: { clean, screenings: scr, b1, shifts: shifts.map(x => !!x) },
      dm: Object.assign(one(dm, [received], [clean, scr]), { received, clean, screenings: scr, cleaned, vsClean: isNum(cleaned) && isNum(clean) ? r3(cleaned - clean) : null }),
      cm: Object.assign(one(cm, [clean], [b1]), { clean, b1 }) };
  }
  // Zhax 14-12-2026: reconciliação do TURNO das bins D/M e C/M (no logout), pelas leituras das bins mais perto do login e do logout.
  // início = leitura do grupo mais recente até ao login; fim = leitura mais recente até ao logout (ou agora), depois do início.
  // D/M: início + recebido dos silos − Limpeza − Impurezas = esperado; C/M: início + Limpeza − B1 = esperado (a água fica na diferença).
  // Balanças do turno: as do logout (ou as escritas no ecrã antes de gravar). Sem dados → null, nunca estimado.
  function readingAt(stocks, ids, tMax, tMin) {
    const ok = (stocks || []).filter(s => s && s.levels && isNum(s.t) && s.t <= tMax && (tMin === undefined || s.t > tMin) && ids.every(id => s.levels[id] && isNum(s.levels[id].kg))).sort((a, b) => b.t - a.t)[0];
    return ok ? { t: ok.t, kg: r3(ids.reduce((a, id) => a + ok.levels[id].kg, 0)), levels: ok.levels } : null;
  }
  function byTypeGrade(levels, ids) {
    const out = {};
    ids.forEach(id => { const L = levels && levels[id]; if (!L || !isNum(L.kg)) return; const k = (L.colour || '?') + '|' + (L.grade || '?'); out[k] = r3((out[k] || 0) + L.kg); });
    return out;
  }
  function shiftReconcile(ctx) {
    const c = ctx || {}, li = c.login, lo = c.logout, tEnd = lo ? lo.t : c.nowMs, sk = (lo && lo.shiftKg) || c.scalesKg || {};
    const dm = (c.cfgP.dirtyBins || []).map(b => b.id), cm = (c.cfgP.temperedBins || []).map(b => b.id);
    const sc = k => isNum(sk[k]) ? sk[k] : null;
    const one = (ids, insF, outs) => {
      const a = li ? readingAt(c.stocks, ids, li.t) : null, b = li && a ? readingAt(c.stocks, ids, tEnd, a.t) : null;
      const ins = insF(a, b);
      const exp = a && b && ins.every(isNum) && outs.every(isNum) ? r3(a.kg + ins.reduce((x, v) => x + v, 0) - outs.reduce((x, v) => x + v, 0)) : null;
      const diff = isNum(exp) ? r3(b.kg - exp) : null;
      const bins = ids.map(id => ({ id, start: a ? a.levels[id].kg : null, end: b ? b.levels[id].kg : null,
        received: a && b ? r3((c.moves || []).filter(m => m && m.type === 'TRANSFER' && m.binId === id && m.t > a.t && m.t <= b.t && isNum(m.kg)).reduce((x, m) => x + m.kg, 0)) : null,
        colour: ((b || a || {}).levels || {})[id] ? (b || a).levels[id].colour || '' : '', grade: ((b || a || {}).levels || {})[id] ? (b || a).levels[id].grade || '' : '' }));
      bins.forEach(x => { x.change = isNum(x.start) && isNum(x.end) ? r3(x.end - x.start) : null; });
      const ga = a ? byTypeGrade(a.levels, ids) : {}, gb = b ? byTypeGrade(b.levels, ids) : {};
      const groups = Object.keys(Object.assign({}, ga, gb)).sort().map(k => ({ colour: k.split('|')[0], grade: k.split('|')[1], start: a ? (ga[k] || 0) : null, end: b ? (gb[k] || 0) : null }));
      return { start: a, end: b, expected: exp, diff, diffPct: isNum(diff) && exp ? Math.round(diff / exp * 1000) / 10 : null, bins, groups };
    };
    const D = one(dm, (a, b) => [a && b ? r3((c.moves || []).filter(m => m && m.type === 'TRANSFER' && dm.indexOf(m.binId) >= 0 && m.t > a.t && m.t <= b.t && isNum(m.kg)).reduce((x, m) => x + m.kg, 0)) : null], [sc('clean'), sc('screenings')]);
    D.received = D.bins.every(x => isNum(x.received)) ? r3(D.bins.reduce((x, y) => x + y.received, 0)) : null;
    const M = one(cm, () => [sc('clean')], [sc('b1')]);
    return { dm: Object.assign(D, { clean: sc('clean'), screenings: sc('screenings') }), cm: Object.assign(M, { clean: sc('clean'), b1: sc('b1') }), final: !!lo };
  }
  // Zhax 16-12-2026 (substitui a regra de 15-12): fuba transferida no dia de produção D = abertura + produzido − fecho.
  // Abertura = primeira leitura do dia D de cada bin de produto (manhã); fecho = primeira leitura do dia seguinte (manhã de D+1).
  // Produzido = balanças Flour 1 + Flour 2 dos dois turnos de D (logout); no relatório, Fuba 1 + Fuba 2 do SCADA/OEE.
  // Comparada com as saídas registadas (OUT) com hora dentro do dia D. Sem leitura ou sem balança → null, nunca estimado.
  function fubaDay(ctx) {
    const c = ctx || {}, day = c.day, next = dayAfter(day), s0 = c.startMs, s1 = c.endMs;
    const first = (b, d) => (c.stocks || []).filter(x => x && x.prodDay === d && x.levels && x.levels[b] && isNum(x.levels[b].kg) && isNum(x.t)).sort((x, y) => x.t - y.t)[0] || null;
    const outs = (c.binEvents || []).filter(e => e && e.type === 'OUT' && !e.voidedBy && isNum(e.kg) && isNum(e.t) && e.t >= s0 && e.t < s1);
    const bins = (c.cfgP.bins || []).map(b => {
      const A = first(b.id, day), B = first(b.id, next), o = outs.filter(e => e.binId === b.id);
      const pid = (A && A.levels[b.id].productId) || (B && B.levels[b.id].productId) || (o[0] && o[0].productId) || binState(b.id, (c.binEvents || []).filter(e => e && e.t < s1)).productId || null;
      return { id: b.id, productId: pid, open: A ? r3(A.levels[b.id].kg) : null, close: B ? r3(B.levels[b.id].kg) : null, outKg: r3(o.reduce((x, e) => x + e.kg, 0)), outN: o.length };
    }).filter(x => isNum(x.open) || isNum(x.close) || x.outN);
    const missing = bins.filter(x => !isNum(x.open) || !isNum(x.close)).map(x => x.id);
    const open = bins.length && !missing.length ? r3(bins.reduce((a, x) => a + x.open, 0)) : null;
    const close = bins.length && !missing.length ? r3(bins.reduce((a, x) => a + x.close, 0)) : null;
    const los = ['D', 'N'].map(per => effectiveLog(c.log).filter(x => x.kind === 'logout' && x.prodDay === day && x.period === per).sort((a, b) => b.t - a.t)[0] || null);
    const fl = x => x && x.shiftKg && (isNum(x.shiftKg.flour1) || isNum(x.shiftKg.flour2)) ? (x.shiftKg.flour1 || 0) + (x.shiftKg.flour2 || 0) : null;
    const produced = isNum(c.producedKg) ? c.producedKg : (los.every(x => isNum(fl(x))) ? r3(los.reduce((a, x) => a + fl(x), 0)) : null);
    const transferred = isNum(open) && isNum(close) && isNum(produced) ? r3(open + produced - close) : null;
    const byDest = {}, byProduct = {};
    outs.forEach(e => { byDest[e.dest] = r3((byDest[e.dest] || 0) + e.kg); const k = e.productId || '?'; byProduct[k] = r3((byProduct[k] || 0) + e.kg); });
    const recorded = r3(outs.reduce((a, e) => a + e.kg, 0));
    return { day, next, bins, missing, open, close, produced, producedShifts: los.map(x => isNum(fl(x))), transferred, recorded, recordedN: outs.length,
      diff: isNum(transferred) ? r3(transferred - recorded) : null, byDest, byProduct, startMs: s0, endMs: s1 };
  }
  // Totais por tipo (cor) e grau, da leitura mais recente de cada bin no dia
  function maizeByGrade(stocks, day, ids) {
    const out = {};
    ids.forEach(id => {
      const s = (stocks || []).filter(x => x && x.prodDay === day && x.levels && x.levels[id] && isNum(x.levels[id].kg)).sort((a, b) => b.t - a.t)[0];
      if (!s) return;
      const L = s.levels[id], k = (L.colour || '?') + '|' + (L.grade || '?');
      out[k] = r3((out[k] || 0) + L.kg);
    });
    return Object.keys(out).sort().map(k => ({ colour: k.split('|')[0], grade: k.split('|')[1], kg: out[k] }));
  }

  const SHIFT_JOBS = ['hk0', 'hk1', 'hk2', 'hk3', 'hk4', 'hk5', 'hk6', 'reproc', 'fumig', 'warehouse', 'plansifter', 'sweepings', 'other'];
  function readScales(o) {
    const out = {}, bad = [];
    SCALES.forEach(k => {
      const raw = o && o[k] !== undefined && o[k] !== null ? String(o[k]).trim() : '';
      if (raw === '') { out[k] = null; return; }
      const v = scaleNum(raw);
      if (v === null || isNaN(v) || v < 0) bad.push(k); else out[k] = r3(v);
    });
    return { values: out, bad };
  }
  // Quantidade do turno por balança = fim − início (só com as duas leituras; negativa fica null e é assinalada)
  function shiftScaleKg(start, end) {
    const kg = {}, flags = [];
    SCALES.forEach(k => {
      const a = start && start[k], b = end && end[k];
      if (!isNum(a) || !isNum(b)) { kg[k] = null; return; }
      if (b < a) { kg[k] = null; flags.push(k); return; }
      kg[k] = r3(b - a);
    });
    return { kg, negative: flags };
  }
  // Plano do dia (production-plan.json do pipeline: OEE THROUGHPUT, coluna TARGET (kg)) para a linha
  function dayPlan(plan, day, lineId) {
    return ((plan && plan.days && plan.days[day]) || []).filter(r => !lineId || (r.line || 'C') === lineId);
  }
  // % do objectivo do dia: B1 do dia até agora (turnos com login e logout) ÷ objectivo. Sem objectivo ou sem B1 → null.
  function achievedPct(dayB1Kg, targetKg) {
    return isNum(dayB1Kg) && isNum(targetKg) && targetKg > 0 ? Math.round(dayB1Kg / targetKg * 1000) / 10 : null;
  }

  // Chefe de turno da turma (vazio se não definido)
  const crewLeader = (cfgP, crew) => ((cfgP && cfgP.leaders) || {})[crew] || '';
  const leaderNames = cfgP => ['A', 'B', 'C', 'D'].map(k => ({ crew: k, name: crewLeader(cfgP, k) })).filter(x => x.name);

  // ---------- identificadores (formato preparado para sincronização) ----------
  function uid(deviceId, now, rnd) {
    const r = rnd || Math.random().toString(36).slice(2, 8);
    return (deviceId || 'dev') + '-' + Number(now).toString(36) + '-' + r;
  }

  function validProdBackup(o) {
    const okArr = k => o[k] === undefined || Array.isArray(o[k]);
    if (!['jobs', 'binEvents', 'shiftLog', 'siloSnapshots', 'prodChanges', 'grainMoves', 'shiftReadings', 'maint', 'fssc', 'binStock'].every(okArr)) return false;
    if (!(o.binStock || []).every(s => s && typeof s.uid === 'string' && s.kind === 'stock' && s.levels && typeof s.levels === 'object')) return false;
    if (!(o.fssc || []).every(m => m && typeof m.uid === 'string' && ['doc', 'grade', 'actionDone', 'close', 'reopen', 'complaint', 'complaintUpd', 'void'].indexOf(m.kind) >= 0)) return false;   // = Fssc.KINDS
    const MAINT_KINDS = ['shift', 'stop', 'work', 'pmJob', 'pmUpdate', 'rollCheck', 'rollChange', 'rollMeasure', 'brushCheck', 'rollConfig', 'sensorAck', 'consumable', 'note', 'void'];   // = Maint.KINDS (js/maint.js)
    if (!(o.maint || []).every(m => m && typeof m.uid === 'string' && MAINT_KINDS.indexOf(m.kind) >= 0)) return false;
    const okSr = (o.shiftReadings || []).every(r => r && typeof r.uid === 'string' && SR_KINDS.indexOf(r.srKind) >= 0 && SR_POINTS.indexOf(r.point) >= 0 && isNum(r.valueKg));
    if (!okSr) return false;
    const okMoves = (o.grainMoves || []).every(m => m && typeof m.uid === 'string' && typeof m.binId === 'string' && ['TRANSFER', 'EMPTY'].indexOf(m.type) >= 0);
    if (!okMoves) return false;
    const okJobs = (o.jobs || []).every(j => j && typeof j.uid === 'string' && JOB_STATUS.indexOf(j.status) >= 0 && typeof j.lineId === 'string');
    const okBin = (o.binEvents || []).every(e => e && typeof e.uid === 'string' && typeof e.binId === 'string' && ['FILL', 'EMPTY', 'SET', 'VOID'].indexOf(e.type) >= 0);
    const okLog = (o.shiftLog || []).every(e => e && typeof e.uid === 'string' && ['issue', 'activity', 'void'].indexOf(e.kind) >= 0);
    return okJobs && okBin && okLog;
  }

  // ---------- leituras de balança por turno (v2.2.0) ----------
  // Totalizadores lidos no início e no fim de cada turno: grão moído (balança de fluxo B1, uma por linha)
  // e produto por produto e linha. Quantidade do turno = fim − início. Correcção = nova leitura com
  // replaces:<uid> e motivo (a original fica gravada). Nada é estimado: falta uma leitura → sem valor.
  const SR_KINDS = ['grain', 'product'];
  const SR_POINTS = ['start', 'end'];
  const SR_DAY = /^\d{4}-\d{2}-\d{2}$/;
  const srSlot = r => [r.prodDay, r.period, r.lineId, r.srKind, r.srKind === 'product' ? r.productId : '', r.point].join('|');
  // Leituras em vigor: sem as que foram substituídas por uma correcção
  function effectiveReadings(list) {
    const replaced = new Set((list || []).map(r => r.replaces).filter(Boolean));
    return (list || []).filter(r => !replaced.has(r.uid));
  }
  // o: {prodDay, period, lineId, srKind, productId, point, valueKg (texto ou número), by, replaces, reason}
  // ctx: {lineIds:[], productIds:[], readings:[]}. Devolve lista de códigos de erro (vazia = pode gravar).
  function validateShiftReading(o, ctx) {
    const e = [], c = ctx || {};
    if (!SR_DAY.test(String(o.prodDay || '')) || isNaN(Date.parse(o.prodDay))) e.push('sr_day');
    if (o.period !== 'D' && o.period !== 'N') e.push('sr_period');
    if ((c.lineIds || []).indexOf(o.lineId) < 0) e.push('sr_line');
    if (SR_KINDS.indexOf(o.srKind) < 0) e.push('sr_kind');
    if (o.srKind === 'product' && (c.productIds || []).indexOf(o.productId) < 0) e.push('sr_product');
    if (SR_POINTS.indexOf(o.point) < 0) e.push('sr_point');
    const v = num(o.valueKg, 'kg');
    if (v === null || isNaN(v) || v < 0) e.push('sr_value');
    if (!String(o.by || '').trim()) e.push('sr_by');
    const eff = effectiveReadings(c.readings);
    const slot = srSlot(o);
    if (o.replaces) {
      const tgt = eff.find(r => r.uid === o.replaces);
      if (!tgt) e.push('sr_replaces');
      else if (srSlot(tgt) !== slot) e.push('sr_replaces_slot');
      if (!String(o.reason || '').trim()) e.push('sr_reason');
    } else if (eff.some(r => srSlot(r) === slot)) e.push('sr_duplicate');
    return e;
  }
  // Totais de um turno por linha: {lineId: {grain:{start,end,kg,status}, products:{pid:{...}}, extraction:{pid: %}}}
  // status: ok | missing_start | missing_end | missing | negative (fim < início: totalizador reposto? verificar)
  function shiftTotals(readings, day, period) {
    const eff = effectiveReadings(readings).filter(r => r.prodDay === day && r.period === period);
    const out = {};
    const pair = (list) => {
      const s = list.find(r => r.point === 'start'), en = list.find(r => r.point === 'end');
      const res = { start: s ? s.valueKg : null, end: en ? en.valueKg : null, kg: null, status: 'ok' };
      if (!s && !en) res.status = 'missing';
      else if (!s) res.status = 'missing_start';
      else if (!en) res.status = 'missing_end';
      else if (en.valueKg < s.valueKg) res.status = 'negative';
      else res.kg = Math.round((en.valueKg - s.valueKg) * 1000) / 1000;
      return res;
    };
    [...new Set(eff.map(r => r.lineId))].sort().forEach(line => {
      const lr = eff.filter(r => r.lineId === line);
      const grain = pair(lr.filter(r => r.srKind === 'grain'));
      const products = {}, extraction = {};
      [...new Set(lr.filter(r => r.srKind === 'product').map(r => r.productId))].sort().forEach(pid => {
        products[pid] = pair(lr.filter(r => r.srKind === 'product' && r.productId === pid));
        if (products[pid].kg !== null && grain.kg !== null && grain.kg > 0) extraction[pid] = Math.round(products[pid].kg / grain.kg * 10000) / 100;
      });
      out[line] = { grain, products, extraction };
    });
    return out;
  }

  // wsl (Zhax, 03-12-2026): resumo do que foi medido no turno — por parâmetro: n.º de valores, média, mínimo, máximo
  function measureStats(samples, params) {
    const out = {};
    (params || []).forEach(p => {
      const v = (samples || []).map(s => s && s.values ? s.values[p] : null).filter(isNum);
      if (!v.length) return;
      out[p] = { n: v.length, avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 100) / 100, min: Math.min.apply(null, v), max: Math.max.apply(null, v) };
    });
    return out;
  }
  // wsl (Zhax, 03-12-2026): semana até hoje (segunda a domingo do dia de produção). Por dia: objectivo (plano do OEE),
  // B1 real (soma do B1 dos logouts do dia) e % — sem objectivo ou sem B1 fica null («sem dados»); paragens por categoria e por tratamento OEE.
  function weekDays(day) {
    const d = new Date(day + 'T12:00:00'), dow = (d.getDay() + 6) % 7, out = [];
    for (let i = 0; i < 7; i++) { const x = new Date(d.getTime() + (i - dow) * 86400000); out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0')); }
    return out;
  }
  function weekSummary(today, log, targetOf, codes) {
    const days = weekDays(today).filter(d => d <= today), L0 = effectiveLog(log || []);
    const rows = days.map(day => {
      const b1 = L0.filter(x => x.kind === 'logout' && x.prodDay === day && x.shiftKg && isNum(x.shiftKg.b1)).map(x => x.shiftKg.b1);
      const actual = b1.length ? Math.round(b1.reduce((a, b) => a + b, 0) * 1000) / 1000 : null, target = targetOf(day);
      return { day, targetKg: isNum(target) ? target : null, b1Kg: actual, pct: achievedPct(actual, target) };
    });
    const sum = k => { const v = rows.map(r => r[k]).filter(isNum); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) * 1000) / 1000 : null; };
    // % da semana só sobre os dias com objectivo e B1 (não se inventa o que falta)
    const both = rows.filter(r => isNum(r.targetKg) && isNum(r.b1Kg));
    const pct = both.length ? achievedPct(both.reduce((a, r) => a + r.b1Kg, 0), both.reduce((a, r) => a + r.targetKg, 0)) : null;
    const byCat = {}, byOee = {}; let downtimeMin = 0;
    L0.filter(x => x.kind === 'issue' && days.indexOf(x.prodDay) >= 0 && isNum(x.downtimeMin) && x.downtimeMin > 0).forEach(i => {
      const ck = STOP_CATS.indexOf(i.category) >= 0 ? i.category : 'other', c = i.codeInfo || findCode(i.code, codes) || {}, o = c.oee || '';
      byCat[ck] = (byCat[ck] || 0) + i.downtimeMin; byOee[o] = (byOee[o] || 0) + i.downtimeMin; downtimeMin += i.downtimeMin;
    });
    return { from: days[0], to: days[days.length - 1], rows, targetKg: sum('targetKg'), b1Kg: sum('b1Kg'), pct, pctDays: both.length, downtimeMin, byCat, byOee };
  }
  const api = { runningStops, finishStop, carryStop, fubaDay, shiftReconcile, readingAt, measureStats, weekDays, weekSummary, B1_TARGET_DEFAULT, b1Target, MZQC_LIMITS_DEFAULT, MZQC_LIM_KEYS, maizeQcLimits, maizeQcDecide, PNEU_SECTIONS_DEFAULT, pneuSections, MZQC_STAGES, validateMaizeQc, maizeQcDay, validateReprocStart, DIP_CM, dipSpec, reconcile, maizeByGrade, groupReading, dayBefore, RUN_AREAS, shiftTimeMs, runState, PROC_GROUPS, PROC_TASK_CODES, PROC_MAINT_DEFAULT, expandSections, procMaintCfg, validateProcMaint, procLast, readPct, HOLD_KINDS, holdableBins, binHolds, validateHold, readBinKg, productTotals, scaleNum, fmtScale, SHIFT_JOBS, CONTINUOUS_FEED, AUTO_FEED_FROM, autoFeedFromMs, gmEvMs, parseSilosStatus, grainMgtMoves, SCALES, SCALE_SCADA, STOP_CATS, STOP_ACTS, STOP_PREFIX, codeInCat, MZ_TYPES, codesForCat, validateStop, readScales, shiftScaleKg, dayPlan, achievedPct, DIP, dipKg, SOFT, soften, OUT_DESTS, validateDispatch, STOCK_KINDS, stockBins, validateBinStock, lastStock, binLevel, stockDone, SR_KINDS, SR_POINTS, effectiveReadings, validateShiftReading, shiftTotals, planQueue, planFeed, buildBinsStatus, BINS_STATUS_SCHEMA, VERSION, COLOURS, SILO_GRADES, GRAIN_SILOS, DEFAULT_DIRTY_BINS, DEFAULT_TEMPERED_BINS, MASTER_SOURCE, dirtyBinState, validateTransfer, crewLeader, leaderNames, transferredAfter, parseSiloList, nonCanonical, DOWNTIME_CODES, DOWNTIME_SOURCE, TIER3, OEE_TREAT, OEE_KEY, mergeCodes, migrateUnits, defaultCodes, findCode, validateCodes, ACT_TYPES, JOB_STATUS, DEFAULT_BINS, BIN_SOURCE,
    defaultProdConfig, addFinishedBins, num, waterFor, waterRate, defaultFeedKgh, feedKghOf, siloKg, snapshotFromSilosBackup,
    availableKg, allocate, jobOutputs, jobProducts, recipeSet, OLD_DOWNTIME_SOURCES, dampenerMax, recipeFit, binState, binCheck, validateJob, readingCalc, needsShiftReading, parseBins, binsText,
    validateProdConfig, prodConfigDiff, effectiveLog, validateIssue, validateActivity, reprocMins, reprocPct, REPROC_BAGS_PER_HOUR, shiftSummary, uid, validProdBackup };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Prod = api;
})(typeof window !== 'undefined' ? window : this);
