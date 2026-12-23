/* IndexedDB — base de dados própria da app de CQ (separada da app de Silos).
 * v4 (sem versão de app atribuída): amostras, retenções, alertas, alterações de limites e relatórios passam a chave 'id' = UUID (texto);
 *   registos antigos são migrados na abertura, na mesma transação, com reescrita das referências.
 * v3 (app 1.3.0): + grainMoves (transferências para silos de milho sujo). v2 (app 1.1.0): lojas de produção com chave 'uid' (texto, único por dispositivo) para sincronização futura. */
(function (root) {
  'use strict';
  const DB_NAME = 'moagem-cq';
  const DB_VERSION = 8;   // v6 (app 2.4.0): + maint (manutenção); v7: + fssc (conformidade FSSC 22000); v8: + binStock (totais das bins de manhã)
  const FORMAT = 4;
  const STORES = ['samples', 'holds', 'alerts', 'limitChanges', 'reports'];   // chave: id (UUID)
  const PSTORES = ['jobs', 'binEvents', 'shiftLog', 'siloSnapshots', 'prodChanges', 'grainMoves', 'shiftReadings', 'maint', 'fssc', 'binStock'];   // shiftReadings: v5 (app 2.2.0); maint: v6, fssc: v7, binStock: v8 (app 2.4.0)   // chave: uid
  const ALL = STORES.concat(PSTORES);
  const LOCAL_KEYS = ['pin', 'pinLock', 'deviceId', 'ctx'];        // ficam só neste dispositivo (ctx = operador e modo de teste)
  let dbp = null;

  function createKeyedStore(db, s) {
    const os = db.createObjectStore(s, { keyPath: 'id' });
    if (s !== 'reports') os.createIndex('t', s === 'holds' ? 'openedAt' : 't');
    return os;
  }

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, DB_VERSION);
      r.onupgradeneeded = () => {
        const db = r.result;
        const tx = r.transaction;
        // Lojas antigas (v1–v3) têm chave numérica autoincrement: são lidas, recriadas com chave UUID e reescritas.
        const legacy = STORES.filter(s => db.objectStoreNames.contains(s) && tx.objectStore(s).autoIncrement);
        const read = {};
        let left = legacy.length;
        const build = () => {
          const up = legacy.length ? root.Logic.qcUpgradeKeys(read) : { data: {}, warnings: [] };
          legacy.forEach(s => db.deleteObjectStore(s));
          if (!db.objectStoreNames.contains('config')) db.createObjectStore('config', { keyPath: 'key' });
          STORES.forEach(s => { if (!db.objectStoreNames.contains(s)) createKeyedStore(db, s); });
          PSTORES.forEach(s => { if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'uid' }); });
          STORES.forEach(s => (up.data[s] || []).forEach(rec => tx.objectStore(s).put(rec)));
          if (legacy.length) {
            const counts = {};
            legacy.forEach(s => { counts[s] = read[s].length; });
            tx.objectStore('config').put({ key: 'migrationV4', value: { at: new Date().toISOString(), counts, warnings: up.warnings } });
          }
        };
        if (!left) build();
        legacy.forEach(s => {
          const q = tx.objectStore(s).getAll();
          q.onsuccess = () => { read[s] = q.result; if (--left === 0) build(); };
        });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  // Avisos de gravação (v2.1.0): chamados depois de cada transacção de escrita concluída (envio dos ficheiros diários)
  const writeListeners = [];
  function onWrite(fn) { writeListeners.push(fn); }
  function tx(stores, mode, fn) {
    return open().then(db => new Promise((res, rej) => {
      const t = db.transaction(stores, mode);
      let out;
      Promise.resolve(fn(t)).then(v => { out = v; });
      t.oncomplete = () => {
        res(out);
        if (mode === 'readwrite') writeListeners.forEach(f => { try { f(stores); } catch (e) { console.warn('onWrite', e); } });
      };
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('abort'));
    }));
  }
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  // Registos de CQ recebem UUID ao ser criados (nunca reutilizam uma chave apagada)
  const needsId = (store, obj) => STORES.indexOf(store) >= 0 && obj && (obj.id === undefined || obj.id === null);
  const withId = (store, obj) => { if (needsId(store, obj)) obj.id = root.Logic.newId(); return obj; };
  // Contexto de registo (dispositivo, operador, modo de teste), definido pela app. Não é guardado na base de dados.
  let CTX = { deviceId: null, operatorId: null, test: false, crew: null };
  function setContext(c) { CTX = Object.assign({}, CTX, c || {}); }
  // Todo o registo gravado passa aqui: atribui chave e campos do contrato v1 (createdAt só em registos novos)
  function prepare(store, obj) {
    if (!obj || ALL.indexOf(store) < 0) return obj;
    const isNew = STORES.indexOf(store) >= 0 ? needsId(store, obj) : !obj.createdAt;
    withId(store, obj);
    Object.assign(obj, root.Logic.stampContract(obj, CTX, isNew));
    return obj;
  }

  // add: só cria (nunca sobrescreve)
  function add(store, obj) {
    prepare(store, obj);
    return tx([store], 'readwrite', t => req(t.objectStore(store).add(obj)));
  }
  // put: actualização intencional (retenções, configuração)
  function put(store, obj) {
    prepare(store, obj);
    return tx([store], 'readwrite', t => req(t.objectStore(store).put(obj)));
  }
  function all(store) {
    return tx([store], 'readonly', t => req(t.objectStore(store).getAll()));
  }
  function getConfig(key) {
    return tx(['config'], 'readonly', t => req(t.objectStore('config').get(key))).then(r => r ? r.value : undefined);
  }
  function setConfig(key, value) {
    return tx(['config'], 'readwrite', t => req(t.objectStore('config').put({ key, value })));
  }
  // Grava amostra + (opcional) retenção nova/actualizada + alerta, tudo-ou-nada. Ids gerados antes da escrita,
  // para que a retenção e o alerta referenciem o UUID da amostra.
  function saveSampleBundle(sample, holdFn, alertObj) {
    prepare('samples', sample);
    return tx(['samples', 'holds', 'alerts'], 'readwrite', async t => {
      await req(t.objectStore('samples').add(sample));
      const holdOps = holdFn ? holdFn(sample) : [];
      for (const h of holdOps) { prepare('holds', h); await req(t.objectStore('holds').put(h)); }
      if (alertObj) { prepare('alerts', alertObj); alertObj.sampleId = sample.id; await req(t.objectStore('alerts').add(alertObj)); }
      return sample.id;
    });
  }
  // Vários registos em várias lojas, tudo-ou-nada. ops: [{store, op:'add'|'put', obj}]
  function batch(ops) {
    ops.forEach(o => prepare(o.store, o.obj));
    const stores = [...new Set(ops.map(o => o.store))];
    return tx(stores, 'readwrite', async t => {
      for (const o of ops) await req(t.objectStore(o.store)[o.op === 'put' ? 'put' : 'add'](o.obj));
    });
  }
  async function exportAll() {
    const o = { app: 'mill-qc', format: FORMAT, exportedAt: new Date().toISOString() };
    for (const s of ALL) o[s] = await all(s);
    o.config = (await tx(['config'], 'readonly', t => req(t.objectStore('config').getAll()))).filter(c => LOCAL_KEYS.indexOf(c.key) < 0);
    return o;
  }
  // Cópias de formato ≤3 têm ids numéricos: passam pela mesma migração de chaves antes de serem gravadas.
  async function importAll(o) {
    if (!root.Logic.validBackup(o) || !root.Prod.validProdBackup(o)) throw new Error('invalid-backup');
    let src = o, warnings = [];
    if (!(o.format >= 4)) {
      const up = root.Logic.qcUpgradeKeys(o);
      src = Object.assign({}, o, up.data);
      warnings = up.warnings;
    }
    const stores = ALL.concat(['config']);
    await tx(stores, 'readwrite', async t => {
      const keep = [];
      for (const k of LOCAL_KEYS) { const v = await req(t.objectStore('config').get(k)); if (v) keep.push(v); }
      for (const s of stores) {
        await req(t.objectStore(s).clear());
        if (s === 'config') for (const v of keep) await req(t.objectStore('config').put(v));
        for (const r of (src[s] || [])) {
          if (s === 'config' && LOCAL_KEYS.indexOf(r.key) >= 0) continue;    // PIN e identidade do dispositivo nunca são importados
          await req(t.objectStore(s).put(r));
        }
      }
    });
    return { warnings };
  }
  // cópia semanal confirmada: apaga só os registos que ainda estão exactamente como na cópia (sem aviso de gravação: não é o operador a gravar)
  function clearCopied(list) {
    if (!list.length) return Promise.resolve(0);
    return open().then(db => new Promise((res, rej) => {
      const t = db.transaction([...new Set(list.map(x => x.store))], 'readwrite'); let n = 0;
      list.forEach(x => { const s = t.objectStore(x.store), g = s.get(x.key); g.onsuccess = () => { if (g.result && JSON.stringify(g.result) === x.json) { s.delete(x.key); n++; } }; });
      t.oncomplete = () => res(n); t.onerror = t.onabort = () => rej(t.error);
    }));
  }
  root.DB = { open, add, put, all, batch, getConfig, setConfig, setContext, saveSampleBundle, exportAll, importAll, clearCopied, onWrite, DB_NAME, DB_VERSION, FORMAT };
})(window);
