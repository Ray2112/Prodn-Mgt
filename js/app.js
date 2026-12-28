/* Moagem — Controlo de Qualidade. UI (vanilla JS). */
(function () {
  'use strict';
  const L = window.Logic, DB = window.DB, I = window.I18N;
  let PU = null;   // módulo de Produção (js/prod-ui.js)
  let MU = null;   // módulo de Manutenção (js/maint-ui.js, igual na Grain-Mgt)
  let FU = null;   // módulo de conformidade FSSC 22000 (js/fssc-ui.js, igual na Grain-Mgt)
  const $ = s => document.querySelector(s);
  const S = {
    view: 'home', lang: 'pt', session: null, cfg: null, crew: null, operator: '', lineState: {},
    samples: [], holds: [], alerts: [], limitChanges: [], reports: [],
    form: null, limitsProduct: null, limitsDraft: null, recDay: null, recLine: '', repDay: null, repShift: '',
    detailId: null, modal: null, notified: {}, pinLock: { fails: 0, until: 0 }
  };
  const DEC_OK = { record: 1, accept: 1, warn: 1, reject: 1 };
  const decCls = d => DEC_OK[d] ? 'd-' + d : 'd-record';

  // ---------- util ----------
  function t(k, vars) {
    let s = (I[S.lang] && I[S.lang][k]) || I.pt[k] || k;
    if (vars) Object.keys(vars).forEach(v => { s = s.split('{' + v + '}').join(vars[v]); });
    return s;
  }
  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  const pad = n => String(n).padStart(2, '0');
  const fmtTime = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const fmtDT = ms => { const d = new Date(ms); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + fmtTime(ms); };
  const fmtNum = v => (v === null || v === undefined || v === '') ? '' : (S.lang === 'pt' ? String(v).replace('.', ',') : String(v));
  const localInput = ms => { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + fmtTime(ms); };
  const products = () => (S.cfg.products[S.cfg.millType] || []);
  const product = id => L.findProduct(S.cfg, id);
  const lineName = id => { const l = S.cfg.lines.find(x => x.id === id); return l ? l.name : id; };
  const prodName = id => t('prod_' + id);
  // Zhax 22-12-2026: um só nome de produto com a cor em todas as listas e relatórios: «Fuba Amarela 2», «Super Fuba Branca»;
  // os outros produtos «Nome · cor». Lista = cada produto em cada cor (valor «produto|cor»).
  const PCOLS = ['Amarelo', 'Branco'], FUBA_COL = { Amarelo: 'Amarela', Branco: 'Branca' };
  // Zhax 22-12-2026 (15:31): todos os produtos com cor, também no OEE. Os mesmos nomes nos relatórios (fmip_consolidate PROD_PT).
  const COL_NAMES = { super: ['Super fuba Amarela', 'Super fuba Branca'], fuba1: ['Fuba Amarela 1', 'Fuba Branca 1'], fuba2: ['Fuba Amarela 2', 'Fuba Branca 2'],
    integral: ['Integral Amarela', 'Integral Branca'], animal: ['Ração Animal Amarela', 'Ração Animal Branca'], brew_grits: ['Grits Cervejeira Amarela', 'Grits Cervejeira Branca'],
    snack_grits: ['Grits Snack Amarela', 'Grits Snack Branca'], maize_rice: ['Arroz de Milho Amarelo', 'Arroz de Milho Branco'] };
  const prodCombo = (pid, col) => { const n = prodName(pid), k = col === 'Amarelo' ? 0 : col === 'Branco' ? 1 : -1;
    return k < 0 ? n : COL_NAMES[pid] ? COL_NAMES[pid][k] : /\bFuba\b/.test(n) && FUBA_COL[col] ? n.replace(/\bFuba\b/, 'Fuba ' + FUBA_COL[col]) : n + ' · ' + t('ty_' + col); };
  const comboOpts = (sel, onlyPid, filter) => products().filter(p => (!onlyPid || p.id === onlyPid) && (!filter || filter(p))).map(p => PCOLS.map(c => { const v = p.id + '|' + c;
    return `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(prodCombo(p.id, c))}</option>`; }).join('')).join('');
  const splitCombo = v => { const i = String(v || '').lastIndexOf('|'); return i < 0 ? { productId: v || '', colour: '' } : { productId: v.slice(0, i), colour: v.slice(i + 1) }; };
  const PHYS_SET = { odour: 1, colour: 1 };
  function anyLabel(p, prod) { return PHYS_SET[p] ? t('ph_' + p) : paramLabel(p, prod); }
  function paramLabel(p, prod) {
    if ((p === 'granA' || p === 'granB') && prod && prod.limits[p] && prod.limits[p].sieve)
      return t('p_gran', { mm: fmtNum(prod.limits[p].sieve) });
    return t('p_' + p);
  }
  function limitText(Lm) {
    if (!L.hasLimits(Lm)) return t('recordOnly');
    const parts = [];
    if (typeof Lm.lo === 'number') parts.push((Lm.loOp === 'gt' ? '> ' : '≥ ') + fmtNum(Lm.lo) + (Lm.loAct === 'reject' ? '' : ' ' + t('belowWarn')));
    if (typeof Lm.hi === 'number') parts.push((Lm.hiOp === 'lt' ? '< ' : '≤ ') + fmtNum(Lm.hi) + (Lm.hiAct === 'warn' ? ' ' + t('aboveWarn') : ''));
    if (typeof Lm.warnHi === 'number') parts.push(t('warnAbove', { v: fmtNum(Lm.warnHi) }));
    if (typeof Lm.warnLo === 'number') parts.push(t('warnBelow', { v: fmtNum(Lm.warnLo) }));
    return parts.join(' · ');
  }
  const decLabel = d => t('dec_' + (DEC_OK[d] ? d : 'record'));
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // ---------- PIN ----------
  async function sha(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  }
  // v2.16.0 (Zhax, 17-11-2026): um PIN de 4 caracteres por função. Os PIN antigos foram apagados uma vez; um PIN ainda não definido
  // grava-se livremente; mudar um PIN já definido exige o PIN do Chief Miller. Aprovações da app (limites, definições, retenções,
  // FSSC): PIN do Supervisor ou do Chief Miller (assumido). Os chefes de turno A–D usam o seu PIN no login e logout.
  // v2.18.0 (Zhax, 26-11-2026): cada separador só se altera com um PIN de quem tem direito; sem PIN é só leitura.
  // PM, Head Miller, Chief Miller e Supervisor alteram tudo; chefes de turno da produção (A–D) só Produção e CQ;
  // chefes de turno da manutenção (A–D) só Manutenção; FSSC 1 e 2 só FSSC; Definições só os quatro de cima; Relatórios ninguém.
  // Zhax 14-12-2026: Administrador — tudo o que os quatro de cima fazem e, sozinho, o quadro dos PIN (definir / repor qualquer PIN)
  const ADMIN_ROLES = ['admin'];
  const TOP_ROLES = ADMIN_ROLES.concat(['pm', 'head', 'chief', 'sup']);
  const LEAD_ROLES = ['A', 'B', 'C', 'D'], MLEAD_ROLES = ['MA', 'MB', 'MC', 'MD'], FSSC_ROLES = ['F1', 'F2'];
  const QC_ROLES = ['Q1', 'Q2', 'Q3', 'Q4'];   // Zhax 14-12-2026: o CQ tem 4 pessoas (CQ 1–4)   // wsl (Zhax, 03-12-2026): CQ 1 e CQ 2 — só Controlo de Qualidade (reter / libertar continua Supervisor ou acima)
  const PIN_ROLES = TOP_ROLES.concat(LEAD_ROLES, MLEAD_ROLES, QC_ROLES, FSSC_ROLES);
  const SCOPE_ROLES = { prod: TOP_ROLES.concat(LEAD_ROLES), sample: TOP_ROLES.concat(LEAD_ROLES, QC_ROLES), maint: TOP_ROLES.concat(MLEAD_ROLES),
    fssc: TOP_ROLES.concat(FSSC_ROLES), settings: TOP_ROLES, report: [] };
  const inScope = (roles, scope) => scope && SCOPE_ROLES[scope] ? roles.filter(k => SCOPE_ROLES[scope].indexOf(k) >= 0) : roles;
  const PIN_RE = /^[A-Za-z0-9]{4}$/;
  async function makePin(pin) {
    const salt = Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x => x.toString(16).padStart(2, '0')).join('');
    return { salt, hash: await sha(salt + pin), setAt: new Date().toISOString() };
  }
  const pinOk = async (p, pin) => !!p && (await sha(p.salt + String(pin || ''))) === p.hash;
  // v2.27.0 (Zhax, 27-11-2026): sem as notas «SA R.63» no ecrã (os valores dos limites ficam iguais)
  const srcShow = s => String(s || '').replace(/SA R\.63\s*(\(\d+(,\d+)?\))?\s*(\/\s*)?/g, '').replace(/^\s*\/\s*|\s*\/\s*$/g, '').trim();
  async function checkPin(pin, roles, scope) {
    const now = Date.now();
    if (!String(pin || '').trim()) return { ok: false, empty: true };   // v2.27.0 (Zhax, 27-11-2026): sem PIN → só «Introduza o PIN», não conta como tentativa
    if (S.pinLock.until > now) return { ok: false, locked: Math.ceil((S.pinLock.until - now) / 60000) };
    const R = inScope(roles || TOP_ROLES, scope).map(k => (S.rolePins || {})[k]).filter(Boolean);
    if (!R.length) return { ok: false, noPin: true };
    let ok = false;
    for (const p of R) if (await pinOk(p, pin)) ok = true;
    if (ok) S.pinLock = { fails: 0, until: 0 };
    else { S.pinLock.fails++; if (S.pinLock.fails >= 5) S.pinLock = { fails: 0, until: now + 5 * 60000 }; }
    await DB.setConfig('pinLock', S.pinLock);
    return { ok, left: 5 - S.pinLock.fails, locked: S.pinLock.until > now ? 5 : 0 };
  }
  // v2.17.0 (Zhax, 17-11-2026): sem nomes — cada registo pede só o PIN; a app grava o título da função (ex.: «Chefe de turno B»)
  const roleTitle = k => LEAD_ROLES.indexOf(k) >= 0 ? t('role_leader', { c: k }) : MLEAD_ROLES.indexOf(k) >= 0 ? t('role_mleader', { c: k.slice(1) })
    : FSSC_ROLES.indexOf(k) >= 0 ? t('role_fssc', { c: k.slice(1) }) : QC_ROLES.indexOf(k) >= 0 ? t('role_qc', { c: k.slice(1) }) : t('role_' + k);
  // Zhax 14-12-2026: «Gravar» pede sempre o PIN, mesmo com sessão em Início (a sessão só decide que secções se alteram)
  const PIN_EVERY_SAVE = true;
  async function who(pin, roles, scope, fresh) {
    const now = Date.now();
    // wsl (Zhax, 03-12-2026): com sessão iniciada em Início, o registo não pede PIN; grava o título da função da sessão
    if (!PIN_EVERY_SAVE && !fresh && !String(pin || '').trim() && sessionOk()) {
      const allowed0 = inScope(roles || PIN_ROLES, scope);
      if (allowed0.indexOf(S.session.role) < 0) return { err: t('pinNoRight', { r: S.session.title }) };
      touchSession(); S.operator = S.session.title; await DB.setConfig('operator', S.operator);
      return { role: S.session.role, title: S.session.title };
    }
    if (S.pinLock.until > now) return { err: t('pinLocked', { m: Math.ceil((S.pinLock.until - now) / 60000) }) };
    if (!String(pin || '').trim()) return { err: t('pinNeed') };   // v2.27.0: sem PIN → «Introduza o PIN» (sem falar do n.º de caracteres)
    if (!PIN_RE.test(String(pin || ''))) return { err: t('pinNeed') };
    const allowed = inScope(roles || PIN_ROLES, scope);
    for (const k of allowed) {
      if (await pinOk(S.rolePins[k], pin)) {
        S.pinLock = { fails: 0, until: 0 }; await DB.setConfig('pinLock', S.pinLock);
        const title = roleTitle(k); S.operator = title; await DB.setConfig('operator', title);
        return { role: k, title };
      }
    }
    // PIN certo mas de uma função sem direito aqui: não conta como tentativa falhada
    for (const k of PIN_ROLES) if (allowed.indexOf(k) < 0 && await pinOk(S.rolePins[k], pin)) return { err: t('pinNoRight', { r: roleTitle(k) }) };
    S.pinLock.fails++; if (S.pinLock.fails >= 5) S.pinLock = { fails: 0, until: now + 5 * 60000 };
    await DB.setConfig('pinLock', S.pinLock);
    return { err: PIN_ROLES.some(k => S.rolePins[k]) ? pinMsg({ left: 5 - S.pinLock.fails, locked: S.pinLock.until > now ? 5 : 0 }) : t('pinNotSet') };
  }
  // ----- sessão (Início): login com PIN; as secções da função ficam activas, as outras só leitura -----
  // Termina ao fim de 10 min sem uso (Zhax 16-12-2026; antes 30 min) ou na mudança de turno. Fica só neste telemóvel (localStorage).
  const SESSION_IDLE = 10 * 60000, SESSION_KEY = 'fmo.prodn.session';
  const ROLE_GROUPS = { mgmt: ['pm', 'head', 'chief'], sup: ['sup'], leader: LEAD_ROLES, maint: MLEAD_ROLES, qc: QC_ROLES, fssc: FSSC_ROLES, admin: ADMIN_ROLES };
  const VIEW_SCOPE = { prod: 'prod', sample: 'sample', maint: 'maint', fssc: 'fssc' };
  const shiftKey = ms => { const sh = L.shiftOf(ms); return sh.day + '/' + sh.period; };
  function loadSession() { try { S.session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { S.session = null; } }
  function saveSession() { try { if (S.session) localStorage.setItem(SESSION_KEY, JSON.stringify(S.session)); else localStorage.removeItem(SESSION_KEY); } catch (e) { /* só memória */ } }
  function sessionOk() {
    const x = S.session, n = Date.now();
    if (x && (n - x.last > SESSION_IDLE || x.shift !== shiftKey(n) || PIN_ROLES.indexOf(x.role) < 0 || !S.rolePins[x.role])) { S.session = null; saveSession(); }
    return !!S.session;
  }
  function touchSession() { if (S.session) { S.session.last = Date.now(); saveSession(); } }
  // Zhax 16-12-2026: escrever também conta como uso; ao fim de 10 min sem uso o ecrã volta a pedir o login
  document.addEventListener('input', function () { if (S.session && sessionOk()) touchSession(); });
  setInterval(function () { if (S.session && !sessionOk()) render(); }, 20000);
  const noPins = () => !PIN_ROLES.some(k => S.rolePins[k]);
  // pode alterar a secção? Sem nenhum PIN definido (telemóvel novo) tudo fica activo para se criarem os PIN
  function canEdit(view) {
    const sc = VIEW_SCOPE[view]; if (!sc) return true;
    if (noPins()) return true;
    return sessionOk() && SCOPE_ROLES[sc].indexOf(S.session.role) >= 0;
  }
  // Zhax 14-12-2026: Enter depois do PIN entra (Início), abre as Definições ou os PIN (Administrador)
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target) return;
    const go = { hm_pin: () => sessionLogin(), setPin: () => setUnlock(), pinAdminOpen: () => pinAdminOpen() }[e.target.id];
    if (go) { e.preventDefault(); go(); }
  });
  async function sessionLogin() {
    const grp = ($('#hm_grp') || {}).value, pin = ($('#hm_pin') || {}).value;
    if (!ROLE_GROUPS[grp]) return toast(t('hmPickRole'));
    const w = await who(pin, ROLE_GROUPS[grp], null, true); if (w.err) return toast(w.err);
    const n = Date.now(); S.session = { role: w.role, title: w.title, group: grp, at: n, last: n, shift: shiftKey(n) }; saveSession();
    toast(t('hmWelcome', { r: w.title })); render();
  }
  function sessionLogout() { S.session = null; saveSession(); toast(t('hmLoggedOut')); S.view = 'home'; render(); }
  // Depois de desenhar: campos de PIN dos registos escondidos com sessão; secções sem direito ficam só leitura
  const PIN_KEEP = '#hd_pin,#setPin,#hm_pin,#psPin,#cdPin,#limPin,#limMasterPin,#millPin,#pinChief,[data-rpin],[data-mf="pin"],[data-ff="pin"]';
  const RO_ALLOW = '#shDay,#shPeriod,[data-pact="shiftxlsx"],[data-nav],[data-ptab],[data-shsel],[data-mact="tab"],[data-fact="tab"],[data-detail],[data-reccat],[data-repday],#genXlsx,#sendXlsx,summary';
  function afterRender() {
    const main = $('#main'); if (!main) return;
    if (!PIN_EVERY_SAVE && sessionOk() && SET_VIEWS.indexOf(S.view) < 0) main.querySelectorAll('input[type="password"]').forEach(i => { if (!i.matches(PIN_KEEP)) { const l = i.closest('label') || i; l.style.display = 'none'; } });
    if (!canEdit(S.view)) main.querySelectorAll('input,select,textarea,button').forEach(e => { if (!e.matches(RO_ALLOW) && !e.closest('.robar')) e.disabled = true; });
    if (window.Drafts) window.Drafts.afterRender();
  }
  function roBar() {
    if (canEdit(S.view)) return '';
    return `<section class="card robar"><div class="banner b-warn">${esc(sessionOk() ? t('hmReadOnlyRole', { r: S.session.title }) : t('hmReadOnly'))} <button class="btn small" data-nav="home">${esc(t('nav_home'))}</button></div></section>`;
  }
  // ----- Início -----
  function viewStart() {   // (o antigo viewHome, sem uso desde v2.18.0, fica como estava)
    const ok = sessionOk(), secs = ['prod', 'sample', 'maint', 'fssc'];
    const sess = ok ? `<p><b>${esc(S.session.title)}</b> · ${esc(t('hmSince', { h: fmtTime(S.session.at) }))}</p>
        <p class="sub">${secs.map(v => canEdit(v) ? `<b class="ro-edit">${esc(t('nav_' + v))}</b>` : `<span class="ro-light">${esc(t('nav_' + v))}</span>`).join(' · ')}</p>
        <button class="btn" id="hmLogout">${esc(t('hmLogout'))}</button>`
      : `<label class="fld req">${esc(t('hmRole'))}<select id="hm_grp"><option value="">—</option>${Object.keys(ROLE_GROUPS).map(g => `<option value="${g}">${esc(t('hmg_' + g))}</option>`).join('')}</select></label>
        ${pinFld('hm_pin')}<button class="btn primary big" id="hmLogin">${esc(t('hmLogin'))}</button>
        ${noPins() ? `<p class="sub">${esc(t('setPinFirst'))}</p>` : ''}`;
    return PU.restoreCard() + `<section class="card"><h2>${esc(t('nav_home'))}</h2>
      <label class="fld">${esc(t('language'))}<select id="langSel"><option value="pt" ${S.lang === 'pt' ? 'selected' : ''}>Português</option><option value="en" ${S.lang === 'en' ? 'selected' : ''}>English</option></select></label></section>
      <section class="card"><h3>${esc(t('hmSession'))}</h3>${sess}<p class="sub">${esc(t('hmNote'))}</p></section>
      ${dashCard()}${PU.weekCard()}`;
  }
  // Zhax 18-12-2026 (tarde): painel na página inicial. Dados do pipeline diário (SCADA, senão OEE: production-plan.json → produced)
  // e das amostras de CQ deste telemóvel. Compara com o objectivo do plano (B1) e com a média dos 7 dias; sem médias mundiais.
  function dashCard() {
    const isN = x => typeof x === 'number' && isFinite(x), P0 = (S.plan && S.plan.produced) || {};
    const days = Object.keys(P0).sort().slice(-7), last = days[days.length - 1], D = last ? P0[last] : null;
    const pc = x => isN(x) ? (Math.round(x * 10) / 10).toFixed(1).replace('.', S.lang === 'pt' ? ',' : '.') + '%' : '—';
    const tn = x => isN(x) ? (Math.round(x / 100) / 10).toFixed(1).replace('.', S.lang === 'pt' ? ',' : '.') + ' t' : '—';
    const avg = k => { const v = days.map(d => P0[d][k]).filter(isN); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const ach = d => { const r = P0[d]; return r && isN(r.b1Kg) && isN(r.targetKg) && r.targetKg > 0 ? r.b1Kg / r.targetKg * 100 : null; };
    const from = Date.now() - 7 * 86400000, sm = L.effective(S.samples).filter(x => x.t >= from && x.decision);
    const okN = sm.filter(x => !(x.failures && x.failures.length)).length, qPct = sm.length ? okN / sm.length * 100 : null;
    const tile = (lab, val, sub, cls) => `<div class="db-tile ${cls || ''}"><span>${esc(lab)}</span><b>${val}</b><small>${sub}</small></div>`;
    const vs = (v, a) => isN(v) && isN(a) ? `${esc(t('dbAvg7'))} ${pc(a)} ${v >= a ? '▲' : '▼'}` : esc(t('dbAvg7')) + ' —';
    const dd = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '—';
    if (!days.length && !sm.length) return `<section class="card db"><h3>${esc(t('dbTitle'))}</h3><p class="sub">${esc(t('dbNone'))}</p></section>`;
    const a = last ? ach(last) : null;
    const tiles = tile(t('dbExtr'), pc(D && D.productExtractionPct), vs(D && D.productExtractionPct, avg('productExtractionPct')), 'c1') +
      tile(t('dbPlan'), pc(a), `B1 ${tn(D && D.b1Kg)} / ${tn(D && D.targetKg)}`, 'c2') +
      tile(t('dbRun'), pc(D && D.runEfficiencyPct), vs(D && D.runEfficiencyPct, avg('runEfficiencyPct')), 'c3') +
      tile(t('dbQc'), pc(qPct), esc(t('dbQcSub', { a: okN, n: sm.length })), 'c4');
    // barras: B1 por dia com o objectivo (traço)
    const W = 320, H = 130, pl = 40, pb = 18, ptp = 8, mx = Math.max(1, ...days.map(d => Math.max(P0[d].b1Kg || 0, P0[d].targetKg || 0)));
    const bw = days.length ? (W - pl - 6) / days.length : 1, Y = v => ptp + (H - ptp - pb) * (1 - v / mx);
    let bars = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t('dbB1Chart'))}"><line x1="${pl}" x2="${W - 6}" y1="${Y(0)}" y2="${Y(0)}" stroke="#4b5b73"/>
      <text x="${pl - 4}" y="${Y(mx) + 8}" font-size="9" text-anchor="end" fill="#a9b6c9">${esc(tn(mx))}</text>`;
    days.forEach((d, i) => { const r = P0[d], x0 = pl + i * bw;
      if (isN(r.b1Kg)) bars += `<rect x="${(x0 + bw * 0.2).toFixed(1)}" y="${Y(r.b1Kg).toFixed(1)}" width="${(bw * 0.6).toFixed(1)}" height="${(Y(0) - Y(r.b1Kg)).toFixed(1)}" rx="3" fill="#38bdf8"><title>${esc(dd(d) + ' · B1 ' + tn(r.b1Kg) + (isN(r.targetKg) ? ' · ' + t('dbTarget') + ' ' + tn(r.targetKg) : ''))}</title></rect>`;
      if (isN(r.targetKg)) bars += `<line x1="${(x0 + bw * 0.1).toFixed(1)}" x2="${(x0 + bw * 0.9).toFixed(1)}" y1="${Y(r.targetKg).toFixed(1)}" y2="${Y(r.targetKg).toFixed(1)}" stroke="#facc15" stroke-width="2.5"/>`;
      bars += `<text x="${(x0 + bw / 2).toFixed(1)}" y="${H - 5}" font-size="9" text-anchor="middle" fill="#a9b6c9">${dd(d)}</text>`; });
    bars += '</svg>';
    // linha: extracção (produto) por dia
    const ev = days.map(d => P0[d].productExtractionPct), evs = ev.filter(isN);
    let line = `<p class="sub">${esc(t('noData'))}</p>`;
    if (evs.length) {
      const lo = Math.floor(Math.min(...evs) - 2), hi = Math.ceil(Math.max(...evs) + 2), Y2 = v => ptp + (H - ptp - pb) * (1 - (v - lo) / Math.max(1, hi - lo)), X = i => pl + (i + 0.5) * bw;
      const pts = days.map((d, i) => isN(ev[i]) ? [X(i), Y2(ev[i]), ev[i], d] : null).filter(Boolean);
      line = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t('dbExtrChart'))}">${[lo, hi].map(v => `<line x1="${pl}" x2="${W - 6}" y1="${Y2(v)}" y2="${Y2(v)}" stroke="#2d3a4f"/><text x="${pl - 4}" y="${Y2(v) + 3}" font-size="9" text-anchor="end" fill="#a9b6c9">${v}</text>`).join('')}
        <polyline fill="none" stroke="#34d399" stroke-width="2" points="${pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/>
        ${pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="#34d399"><title>${esc(dd(p[3]) + ' · ' + pc(p[2]))}</title></circle><text x="${p[0].toFixed(1)}" y="${(p[1] - 7).toFixed(1)}" font-size="9" text-anchor="middle" fill="#e2e8f0">${esc(pc(p[2]))}</text>`).join('')}
        ${days.map((d, i) => `<text x="${X(i).toFixed(1)}" y="${H - 5}" font-size="9" text-anchor="middle" fill="#a9b6c9">${dd(d)}</text>`).join('')}</svg>`;
    }
    // anel: extracção global do último dia (produtos + subprodutos ÷ B1)
    const g = D && isN(D.globalExtractionPct) ? Math.max(0, Math.min(100, D.globalExtractionPct)) : null, pe = D && isN(D.productExtractionPct) ? Math.max(0, Math.min(100, D.productExtractionPct)) : null;
    const R = 38, arc = (v, col, r) => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="10" stroke-dasharray="${(v / 100 * 2 * Math.PI * r).toFixed(1)} ${(2 * Math.PI * r).toFixed(1)}" transform="rotate(-90 50 50)" stroke-linecap="round"/>`;
    const donut = pe !== null || g !== null ? `<div class="db-donut"><svg viewBox="0 0 100 100" width="120" role="img" aria-label="${esc(t('dbExtr'))}"><circle cx="50" cy="50" r="${R}" fill="none" stroke="#2d3a4f" stroke-width="10"/><circle cx="50" cy="50" r="24" fill="none" stroke="#2d3a4f" stroke-width="10"/>
        ${g !== null ? arc(g, '#38bdf8', R) : ''}${pe !== null ? arc(pe, '#34d399', 24) : ''}<text x="50" y="54" font-size="13" font-weight="700" text-anchor="middle" fill="#fff">${esc(pc(pe))}</text></svg>
        <div class="sub"><span style="color:#34d399">●</span> ${esc(t('dbExtrProd'))} ${esc(pc(pe))}<br><span style="color:#38bdf8">●</span> ${esc(t('dbExtrGlob'))} ${esc(pc(g))}<br>${esc(dd(last))}${D && D.source ? ' · ' + esc(D.source) : ''}</div></div>` : '';
    return `<section class="card db"><h3>${esc(t('dbTitle'))}</h3><p class="sub">${esc(t('dbNote', { d: dd(last) }))}</p>
      <div class="db-tiles">${tiles}</div>
      <div class="db-panel"><h4>${esc(t('dbB1Chart'))}</h4>${days.length ? bars : `<p class="sub">${esc(t('noData'))}</p>`}<p class="sub"><span style="color:#38bdf8">■</span> B1 · <span style="color:#facc15">━</span> ${esc(t('dbTarget'))}</p></div>
      <div class="db-panel"><h4>${esc(t('dbExtrChart'))}</h4>${line}</div>
      ${donut ? `<div class="db-panel"><h4>${esc(t('dbExtrLast'))}</h4>${donut}</div>` : ''}</section>`;
  }
  const pinFld = (id, lab) => `<label class="fld req">${esc(lab || t('pin'))}<input type="password" maxlength="4" autocomplete="off" id="${id}"></label>`;
  function pinMsg(r) {
    if (r.empty) return t('pinNeed');
    if (r.noPin) return t('pinNotSet');
    if (r.locked) return t('pinLocked', { m: r.locked });
    return t('pinWrong', { n: r.left });
  }

  // ---------- dados ----------
  async function load() {
    S.cfg = (await DB.getConfig('cfg')) || L.defaultConfig();
    S.lang = (await DB.getConfig('lang')) || 'pt';
    S.operator = (await DB.getConfig('operator')) || '';
    S.lineState = (await DB.getConfig('lineState')) || {};
    S.pinLock = (await DB.getConfig('pinLock')) || { fails: 0, until: 0 };
    if (!(await DB.getConfig('pinReset216'))) {   // v2.16.0: apagar todos os PIN antigos, uma vez (Zhax, 17-11-2026)
      await DB.setConfig('pin', null); await DB.setConfig('leaderPins', null); await DB.setConfig('rolePins', {});
      await DB.setConfig('pinLock', { fails: 0, until: 0 }); S.pinLock = { fails: 0, until: 0 };
      await DB.setConfig('pinReset216', new Date().toISOString());
    }
    S.rolePins = (await DB.getConfig('rolePins')) || {}; loadSession();
    S.pinSet = !!(S.rolePins.sup || S.rolePins.chief);
    await reloadData();
    await PU.load();
    await MU.reload();
    await FU.reload();
  }
  async function reloadData() {
    S.samples = await DB.all('samples');
    S.holds = await DB.all('holds');
    S.alerts = await DB.all('alerts');
    S.limitChanges = await DB.all('limitChanges');
    S.reports = await DB.all('reports');
  }
  const openHold = lineId => S.holds.find(h => h.lineId === lineId && h.status !== 'closed');
  // produtos em curso na linha (v1.5.0: uma ordem pode fazer vários; antes só productId)
  // produtos de uma retenção: rejeitados (v1.5.0) com ✓ para os já libertados por re-amostra
  const holdProds = h => (Array.isArray(h.rejectedProducts) && h.rejectedProducts.length ? h.rejectedProducts : [h.productId])
    .map(p => prodName(p) + ((h.clearedProducts || []).indexOf(p) >= 0 && h.status !== 'closed' ? ' ✓' : '')).join(' + ');
  const lineProds = st => st && Array.isArray(st.products) && st.products.length ? st.products : (st && st.productId ? [st.productId] : []);
  function lineSamples(lineId) { return L.effective(S.samples).filter(s => s.lineId === lineId); }
  // v2.6.0 (Zhax, 12-11-2026): a linha está em produção quando há uma ordem em curso — uma só fonte (sem "Arrancar / Parar linha").
  // Sem estado PARADA nem RETIDA: nada segura a produção; os resultados fora do limite são avisos.
  const runningJob = lineId => (S.jobs || []).find(j => j.lineId === lineId && j.status === 'running');
  function lineRun(lineId) {
    const j = runningJob(lineId);
    return j ? { running: true, since: j.startedAt, productId: j.productId, products: window.Prod.jobProducts(j), job: j } : { running: false, products: [] };
  }
  function lineStatus(lineId) {
    if (!lineRun(lineId).running) return 'idle';
    const sh = shiftFieldsFor(Date.now());
    const last = lineSamples(lineId).filter(s => L.recDay(s) === sh.prodDay && L.recPeriod(s) === sh.period).sort((a, b) => b.t - a.t)[0];
    if (!last) return 'nodata';
    return last.decision === 'warn' || last.decision === 'reject' ? 'warn' : 'ok';
  }
  // ---------- avisos (v2.6.0) ----------
  // Cada aviso com chave pode ser fechado por uma explicação (Chief Miller, supervisor de CQ ou Production Manager, com PIN),
  // gravada em prodChanges {kind: 'warnClear'} — vai nos ficheiros diários. Os restantes fecham-se onde nascem (link).
  const CLEAR_ROLES = ['chief', 'qc', 'pm'];
  // v2.9.1: uma explicação pode fechar vários avisos de uma vez (keys = lista, «Limpar todos os avisos»)
  const clears = () => new Set([].concat(...(S.prodChanges || []).filter(c => c.kind === 'warnClear').map(c => Array.isArray(c.keys) ? c.keys : [c.key])));
  const PU_reproc = r => { const v = window.Prod && window.Prod.reprocPct ? window.Prod.reprocPct(r.bags, r.durationMin) : null; return v == null ? '—' : String(v).replace('.', ',') + ' %'; };
  function issues() {
    const out = [], cl = clears(), nowMs = Date.now();
    if (!S.pinSet) out.push({ level: 'warn', text: t('setPinFirst'), nav: 'settings' });
    if (['A', 'B', 'C', 'D'].some(k => !S.rolePins[k])) out.push({ level: 'warn', text: t('leaderPinsMissing', { c: ['A', 'B', 'C', 'D'].filter(k => !S.rolePins[k]).join(', ') }), nav: 'settings' });
    const up = PU.uploadIssue(); if (up) out.push({ level: 'bad', text: '☁ ' + up, nav: 'settings', daily: true });
    const sf = PU.siloFeedIssue(); if (sf) out.push({ level: 'warn', text: '🌾 ' + sf, nav: 'settings', daily: true });
    const lo = PU.logoutIssue(); if (lo) out.push({ level: 'bad', text: '👷 ' + lo, nav: 'prod', ptab: 'shift', noClear: true, inView: true });   // v2.13.0: até ao logout
    const sl = PU.shiftIssue(); if (sl) out.push({ level: 'warn', text: '👷 ' + sl, nav: 'prod', ptab: 'shift', daily: true });
    if (PU.stockDue()) out.push({ level: 'warn', text: '📦 ' + t('stockDue'), nav: 'prod', ptab: 'bins', daily: true });
    const from = L.prodDayRange(L.prodDay(nowMs - 24 * 3600000))[0];
    L.openQcWarnings(S.samples, cl, from).forEach(s => out.push({ key: 'qc:' + s.id, level: s.decision === 'reject' ? 'bad' : 'warn',
      text: '🧪 ' + lineName(s.lineId) + ' · ' + prodName(s.productId) + ' · ' + fmtDT(s.t) + ': ' + s.failures.map(f => (f.param in { odour: 1, colour: 1, mould: 1, insects: 1, foreign: 1 } ? t('ph_' + f.param) : paramLabel(f.param, product(s.productId))) + ' ' + (f.value === 'abn' ? t('abnormal') : fmtNum(f.value))).join(', ') + ' → ' + decLabel(s.decision), detail: s.id }));
    overdueList().forEach(o => { const key = 'late:' + o.lineId + '|' + o.prod.id + '|' + o.param + '|' + o.due;
      if (!cl.has(key)) out.push({ key, level: 'warn', text: '⏰ ' + lineName(o.lineId) + ' · ' + prodName(o.prod.id) + ': ' + (o.param === 'physical' ? t('physical') : paramLabel(o.param, o.prod)) + ' — ' + t('dueAt', { h: fmtTime(o.due) }), newsample: o.lineId }); });
    (S.jobs || []).filter(j => j.status === 'running' && (j.startWarnings || []).length && !cl.has('job:' + j.uid))
      .forEach(j => out.push({ key: 'job:' + j.uid, level: 'warn', text: '▶ ' + lineName(j.lineId) + ': ' + j.startWarnings.map(w => w.text).join('; '), nav: 'prod' }));
    S.holds.filter(h => h.status !== 'closed' && !cl.has('hold:' + h.id))
      .forEach(h => out.push({ key: 'hold:' + h.id, level: 'bad', text: '⛔ ' + lineName(h.lineId) + ' · ' + holdProds(h) + ' — ' + t('oldHoldOpen', { h: fmtDT(h.openedAt) }) }));
    // v2.13.0: bins retidas pelo CQ — ficam até o supervisor de CQ as libertar (não se limpam aqui)
    PU.holdIssues().forEach(x => out.push({ level: 'bad', text: '⛔ ' + x, nav: 'prod', ptab: 'bins', noClear: true, inView: true }));
    // amostra rejeitada com uma ordem a encher bins nessa linha: o supervisor de CQ decide se retém essas bins
    L.openQcWarnings(S.samples, cl, from).filter(s => s.decision === 'reject').forEach(s => {
      const j = (S.jobs || []).find(x => x.lineId === s.lineId && x.startedAt <= s.t && (!x.closedAt || x.closedAt >= s.t));
      if (j && (j.bins || []).length) out.push({ key: 'holdsug:' + s.id, level: 'bad', text: '🧪 ' + t('holdSuggest', { b: j.bins.join(', '), p: prodName(s.productId), h: fmtDT(s.t) }), nav: 'prod', ptab: 'bins' });
    });
    MU.warnings().forEach(w => out.push({ level: 'bad', text: '🔧 ' + MU.warnText(w), nav: 'maint' }));
    FU.warnings().forEach(w => out.push({ level: w.level === 'bad' ? 'bad' : 'warn', text: '✔ ' + FU.warnText(w), nav: 'fssc' }));
    const rp = reportPendingDay(); if (rp) out.push({ level: 'info', text: t('reportReady', { d: rp }), repday: rp });
    // v2.9.1 (Zhax, 14-11-2026): todos os avisos têm chave, para poderem ser limpos. Os do dia (login, leitura da manhã, envio)
    // voltam no dia seguinte se continuarem; os outros só voltam se o texto mudar (ex.: mais tarefas em atraso).
    const day = L.prodDay(nowMs);
    out.forEach(i => { if (!i.key && i.level !== 'info' && !i.noClear) i.key = 'gen:' + (i.daily ? day + ':' : '') + i.text.replace(/^\S+\s/, ''); });
    return out.filter(i => !i.key || !cl.has(i.key));
  }
  const ISS_CLS = { bad: 'b-reject', warn: 'b-warn', info: 'b-info' };
  function issueRow(i) {
    const link = i.nav ? ` data-nav="${esc(i.nav)}"${i.ptab ? ` data-ptab="${esc(i.ptab)}"` : ''}` : i.repday ? ` data-repday="${esc(i.repday)}"` : i.newsample ? ` data-newsample="${esc(i.newsample)}"` : '';
    return `<div class="banner ${ISS_CLS[i.level] || 'b-warn'}"${link}>${esc(i.text)}</div>`;
  }

  // ---------- alertas ----------
  function beep() {
    try {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const ctx = new C();
      [0, 0.35, 0.7].forEach(o => {
        const os = ctx.createOscillator(), g = ctx.createGain();
        os.frequency.value = 880; os.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.25, ctx.currentTime + o); os.start(ctx.currentTime + o); os.stop(ctx.currentTime + o + 0.22);
      });
    } catch (e) { /* sem som */ }
  }
  async function notify(title, body, tag) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) reg.showNotification(title, { body, tag, renotify: true, icon: 'icons/icon-192.png' });
      else new Notification(title, { body, tag });
    } catch (e) { /* ignorar */ }
  }
  function alertText(s) {
    const prod = product(s.productId);
    const lines = s.failures.map(f => '• ' + paramLabel(f.param, prod) + ': ' + (f.value === 'abn' ? t('abnormal') : fmtNum(f.value)) +
      ' → ' + decLabel(f.decision) + (prod && prod.limits[f.param] ? ' (' + limitText(prod.limits[f.param]) + ')' : ''));
    return [t('waTitle', { dec: decLabel(s.decision).toUpperCase() }),
      lineName(s.lineId) + ' · ' + prodName(s.productId),
      fmtDT(s.t) + ' · ' + t('crew') + ' ' + s.crew + ' · ' + t('shift_' + L.shiftOf(s.t).period),
      ...lines,
      s.decision === 'reject' ? t('waHold') : t('waInvestigate'),
      t('operator') + ': ' + s.operator].join('\n');
  }
  const waLink = txt => 'https://wa.me/?text=' + encodeURIComponent(txt);
  function raiseAlert(s) {
    if (navigator.vibrate) navigator.vibrate(s.decision === 'reject' ? [400, 150, 400, 150, 400] : [300]);
    beep();
    notify(decLabel(s.decision) + ' — ' + lineName(s.lineId), prodName(s.productId) + ': ' + s.failures.map(f => paramLabel(f.param, product(s.productId))).join(', '), 'qc-' + s.id);
    S.modal = { type: 'alert', sampleId: s.id };
  }
  // verificação de atrasos (cada minuto)
  function overdueList() {
    const out = [];
    S.cfg.lines.forEach(l => {
      const st = lineRun(l.id);
      if (!st.running || !PU.prodOn()) return;   // v2.16.0: sem produção registada no turno, sem verificações horárias
      lineProds(st).forEach(pid => {
        const prod = product(pid); if (!prod) return;
        const d = L.dueStatus(prod, lineSamples(l.id), st.since, Date.now(), S.cfg.graceMin);
        d.hourly.filter(x => x.overdue).forEach(x => out.push({ lineId: l.id, param: x.param, due: x.due, prod }));
      });
    });
    return out;
  }
  function checkOverdue() {
    const od = overdueList();
    od.forEach(o => {
      const k = o.lineId + '|' + o.prod.id + '|' + o.param + '|' + o.due;
      if (S.notified[k]) return;
      S.notified[k] = 1;
      notify(t('overdueTitle'), lineName(o.lineId) + ' · ' + prodName(o.prod.id) + ': ' + (o.param === 'physical' ? t('physical') : paramLabel(o.param, o.prod)) + ' — ' + t('dueAt', { h: fmtTime(o.due) }), 'od-' + o.lineId);
    });
    if (S.view === 'home' && !S.modal) render();
  }

  // ---------- render ----------
  function render() {
    document.documentElement.lang = S.lang;
    const sh = L.shiftOf(Date.now());
    S._iss = null; S._iss = issues();   // calculados uma vez por desenho (avisos por secção)
    $('#app').innerHTML = `
      <header class="top">
        <div class="brand"><span class="row" style="gap:10px;align-items:center"><img class="logo" src="img/carrinho-logo.png" alt="Carrinho Indústria"><b>${esc(t('appTitle'))}</b></span><span class="mill">${esc(t('mill_' + S.cfg.millType))}</span></div>
        <div class="shiftbar">
          <label>${esc(t('crew'))}
            <b>${esc(L.crewOfTime(Date.now()))}</b>
          </label>
          <span class="pill">${esc(t('shift_' + sh.period))} ${sh.period === 'D' ? '07–19' : '19–07'}</span>
          <span class="clock" id="clock">${fmtTime(Date.now())}</span>${sessionOk() ? `<span class="pill">${esc(S.session.title)}</span>` : ''}
          <button type="button" class="pill upd" id="appUpdate" title="${esc(t('updNote'))}">⟳ ${esc(t('updBtn'))}</button>
        </div>
      </header>
      <main id="main">${view()}</main>
      <nav class="bottom">
        ${navBtn('home', '⌂', 0)}${navBtn('prod', '▶', secN('prod'))}${navBtn('sample', '＋', secN('sample'))}${navBtn('maint', '🔧', MU.warnings().length)}${navBtn('fssc', '✔', FU.warnings().length)}${navBtn('report', '▤', secN('report'))}${navBtn('settings', '⚙', secN('settings'))}
      </nav>
      ${S.modal ? modal() : ''}`;
    afterRender();
  }
  function navBtn(v, icon, badge) {
    return `<button class="nav ${S.view === v ? 'on' : ''}" data-nav="${v}"><span class="ic">${icon}</span><span>${esc(t('nav_' + v))}</span>${badge ? `<i class="badge">${badge}</i>` : ''}</button>`;
  }
  // v2.17.0 (Zhax, 17-11-2026): sem separador Avisos — cada aviso aparece na sua secção (e o número no botão da secção)
  const secOf = i => i.nav || (i.repday ? 'report' : 'sample');
  function secIssues(v, ptab) { return (S._iss || issues()).filter(i => secOf(i) === v && (v !== 'prod' || !ptab || ({ jobs: 'shift', log: 'shift', maize: 'grain' }[i.ptab || 'jobs'] || i.ptab) === ({ jobs: 'shift', log: 'shift', maize: 'grain' }[ptab] || ptab))); }
  const secN = v => ['maint', 'fssc'].indexOf(v) >= 0 ? 0 : secIssues(v).length;
  function secWarnings(v) {
    if (['sample', 'prod', 'settings', 'report'].indexOf(v) < 0) return '';
    const L0 = secIssues(v, v === 'prod' ? (S.prodTab || 'shift') : null).filter(i => !i.inView);   // os que a secção já mostra não se repetem
    return L0.length ? `<section class="card">${L0.map(i => i.key && !/^gen:/.test(i.key) ? warnCard(i) : issueRow(i)).join('')}</section>` : '';
  }
  function view() {
    if (['holds', 'records'].indexOf(S.view) >= 0) S.view = 'prod';   // wsl (Zhax, 03-12-2026): Início volta (substitui v2.18.0 «sem Início»)
    if (SET_VIEWS.indexOf(S.view) < 0) { S.setOpen = false; S.pinAdmin = false; }   // ao sair das Definições volta a fechar
    return roBar() + secWarnings(S.view) + (SET_VIEWS.indexOf(S.view) >= 0 && !settingsOpen() ? viewSetLock() : view0());
  }
  // wsl (Zhax, 03-12-2026): Definições só abrem com PIN (Supervisor, Chief Miller, Head Miller ou PM); sem nenhum PIN definido abrem livres
  const SET_VIEWS = ['settings', 'limits', 'prodset', 'codes'];
  // Zhax 22-12-2026: com a sessão de Início activa numa função com direito às Definições, abre sem voltar a pedir o PIN
  const setRoles = () => S.rolePins.admin ? ADMIN_ROLES : TOP_ROLES;
  const sessSettings = () => sessionOk() && setRoles().indexOf(S.session.role) >= 0;
  const settingsOpen = () => !!S.setOpen || !PIN_ROLES.some(k => S.rolePins[k]) || sessSettings();
  const viewSetLock = () => `<section class="card"><h2>${esc(t('nav_settings'))}</h2><p class="sub">${esc(t(S.rolePins.admin ? 'setAdminOnly' : 'setAdminFirst'))}</p>${pinFld('setPin')}
      <button class="btn primary" id="setUnlock">${esc(t('setOpen'))}</button></section>`;
  async function setUnlock() {
    // Zhax 18-12-2026: Definições só para o Administrador (enquanto não houver PIN de Administrador, abrem com os quatro de cima)
    const w = await who(($('#setPin') || {}).value, setRoles(), 'settings', true); if (w.err) return toast(w.err);
    S.setOpen = true; render(); window.scrollTo(0, 0);
  }
  function view0() {
    switch (S.view) {
      case 'home': return viewStart();
      case 'sample': return viewSample();
      case 'report': return viewReport();
      case 'settings': return viewSettings();
      case 'limits': return viewLimits();
      case 'prod': return PU.view();
      case 'maint': return MU.view();
      case 'fssc': return FU.view();
      case 'prodset': return PU.viewProdSet();
      case 'codes': return PU.viewCodes();
      case 'waimport': return viewWaImport();
      default: return PU.view();
    }
  }

  // ----- Início -----
  function reportPendingDay() {
    const prev = L.prodDay(Date.now() - 24 * 3600000);
    const [s, e] = L.prodDayRange(prev);
    const has = S.samples.some(x => x.t >= s && x.t < e);
    const done = S.reports.some(r => r.day === prev);
    return has && !done ? prev : null;
  }
  function viewHome() {
    if (!products().length) return `<section class="card warnbox"><h2>${esc(t('mill_' + S.cfg.millType))}</h2><p>${esc(t('notConfigured'))}</p></section>`;
    const iss = issues(), MAXH = 8;
    const summary = `<section class="card"><div class="row between"><h2>${esc(t('issuesTitle'))}</h2><span class="status ${iss.some(i => i.level === 'bad') ? 'd-reject' : iss.length ? 'd-warn' : 'd-accept'}">${iss.length}</span></div>
      ${'' ? iss.slice(0, MAXH).map(issueRow).join('') + (iss.length > MAXH ? `<button class="btn ghost small" data-nav="holds">${esc(t('seeAllN', { n: iss.length }))}</button>` : '') : `<p class="sub">${esc(t('noIssues'))}</p>`}</section>`;
    return S.cfg.lines.map(lineCard).join('');   // v2.17.0: os avisos estão em cada secção
  }
  function lineCard(l) {
    const st = lineRun(l.id);
    const status = lineStatus(l.id);
    const pids = lineProds(st), multi = pids.length > 1;
    let due = '';
    if (st.running && !PU.prodOn()) due = `<p class="sub">${esc(t('noProdNoChecks'))}</p>`;
    if (st.running && PU.prodOn()) pids.forEach(pid => {
      const prod = product(pid); if (!prod) return;
      const d = L.dueStatus(prod, lineSamples(l.id), st.since, Date.now(), S.cfg.graceMin);
      due += `${multi ? `<div class="sub"><b>▸ ${esc(prodName(pid))}</b></div>` : ''}<div class="due"><div class="sub">${esc(t('hourlyChecks'))}</div>${d.hourly.map(x =>
        `<span class="chip ${x.overdue ? 'd-reject' : x.dueNow ? 'd-warn' : 'd-accept'}">${esc(x.param === 'physical' ? t('physical') : paramLabel(x.param, prod))} ${x.overdue ? esc(t('late')) : esc(fmtTime(x.due))}</span>`).join('')}</div>
        ${d.shift.length ? `<div class="due"><div class="sub">${esc(t('shiftChecks'))}</div>${d.shift.map(x =>
        `<span class="chip ${x.done ? 'd-accept' : 'd-warn'}">${esc(paramLabel(x.param, prod))} ${x.done ? '✓' : esc(t('pending'))}</span>`).join('')}</div>` : ''}`;
    });
    const statusCls = { hold: 'd-reject', warn: 'd-warn', ok: 'd-accept', stopped: 'd-record', nodata: 'd-record' }[status];
    return `<section class="card line">
      <div class="row between"><h2>${esc(l.name)}</h2><span class="status ${statusCls}">${esc(t('st_' + status))}</span></div>
      ${PU.homeLine(l.id)}
      ${st.running ? `<div class="kv"><span>${esc(multi ? t('runningProducts') : t('runningProduct'))}</span><b>${esc(pids.map(prodName).join(' + '))}</b></div>`
        : `<p class="sub">${esc(t('noJobLine'))}</p>`}
      <div class="row">
        ${st.running ? '' : `<button class="btn" data-nav="prod" data-ptab="jobs">${esc(t('goProd'))}</button>`}
        <button class="btn primary" data-newsample="${esc(l.id)}">${esc(t('newSample'))}</button>
      </div>
      ${st.running ? `<div class="sub">${esc(t('runningSince', { h: fmtDT(st.since) }))}</div>` : ''}
      ${due}
    </section>`;
  }

  // ----- Amostra -----
  function newForm(lineId, correctsId) {
    const lid = lineId || (S.cfg.lines[0] && S.cfg.lines[0].id);
    const st = lineRun(lid);
    S.form = { lineId: lid, productId: st.productId || (products()[0] && products()[0].id), time: localInput(Date.now()),
      operator: S.operator, values: {}, physical: {}, notes: '', correctsId: correctsId || null, reason: '', fubaType: '', binIds: shiftBins(lid) };
    if (correctsId) {
      const o = S.samples.find(s => s.id === correctsId);
      if (o) {
        Object.assign(S.form, { lineId: o.lineId, productId: o.productId, time: localInput(o.t), binIds: sampleBins(o), fubaType: o.fubaType || '' });
        Object.keys(o.values || {}).forEach(k => { S.form.values[k] = fmtNum(o.values[k]); });
        S.form.physical = Object.assign({}, o.physical || {});
      }
    }
  }
  // wsl (Zhax, 03-12-2026): a amostra horária pode ir para várias bins; a lista cresce durante o turno
  // (cada amostra nova começa com as bins da última amostra da mesma linha no turno; «+ Juntar bin» acrescenta)
  const sampleBins = s => !s ? [] : (s.binIds && s.binIds.length ? s.binIds : s.binId ? [s.binId] : []).slice();
  // Zhax 18-12-2026: turno aberto (login sem logout) manda; sem turno aberto, pela hora
  const shiftFieldsFor = tms => PU && PU.shiftFields ? PU.shiftFields(tms) : { prodDay: L.prodDay(tms), period: L.shiftOf(tms).period, crew: L.crewOfTime(tms) };
  function shiftBins(lineId) {
    const sh = shiftFieldsFor(Date.now());
    const last = L.effective(S.samples).filter(s => s.lineId === lineId && s.prodDay === sh.prodDay && s.period === sh.period).sort((a, b) => b.t - a.t)[0];
    return sampleBins(last);
  }
  function formEval() {
    const prod = product(S.form.productId);
    return prod ? L.evaluateSample(prod, S.form.values, S.form.physical) : null;
  }
  function daySamples() {
    const day = shiftFieldsFor(Date.now()).prodDay;
    const superseded = new Set(S.samples.filter(x => x.correctsId).map(x => x.correctsId));
    const list = S.samples.filter(x => L.recDay(x) === day).sort((x, y) => y.t - x.t);
    return `<details class="card"><summary><b>${esc(t('samplesToday'))} (${list.length})</b></summary>${list.length ? list.map(x => recItem(x, superseded.has(x.id))).join('') : `<p class="sub">${esc(t('noRecords'))}</p>`}</details>`;
  }
  // v2.23.0 (Zhax, 26-11-2026): verificações horárias em baixo, a acumular, com a média acumulada de cada parâmetro (por produto)
  function hourlyTable() {
    const isNum = x => typeof x === 'number' && isFinite(x);
    const day = shiftFieldsFor(Date.now()).prodDay;
    const sup = new Set(S.samples.filter(x => x.correctsId).map(x => x.correctsId));
    const list = S.samples.filter(x => L.recDay(x) === day && !sup.has(x.id)).sort((x, y) => x.t - y.t);
    const byP = {}; list.forEach(x => { const k = x.productId + '|' + (x.fubaType || ''); (byP[k] = byP[k] || []).push(x); });   // 22-12-2026: por produto e cor
    const ids = Object.keys(byP);
    if (!ids.length) return `<section class="card"><h3>${esc(t('hourlyTitle'))}</h3><p class="sub">${esc(t('noRecords'))}</p></section>`;
    return `<section class="card"><h3>${esc(t('hourlyTitle'))}</h3>${ids.map(key => {
      const cb = splitCombo(key), pid = cb.productId, prod = product(pid), rows = byP[key];
      const ps = L.PARAMS.filter(p => rows.some(r => r.values && isNum(r.values[p])));
      const hasCol = rows.some(r => r.physical && isNum(r.physical.colour));
      const avg = p => { const v = rows.map(r => r.values && r.values[p]).filter(isNum); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
      const cAvg = (() => { const v = rows.map(r => r.physical && r.physical.colour).filter(isNum); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; })();
      const f2 = v => v === null ? '—' : fmtNum(Math.round(v * 100) / 100);
      return `<h4>${esc(prodCombo(pid, cb.colour))}</h4><div class="tablewrap"><table class="tbl"><tr><th>${esc(t('time'))}</th><th>${esc(t('bin'))}</th>${ps.map(p => `<th>${esc(paramLabel(p, prod))}</th>`).join('')}${hasCol ? `<th>${esc(t('ph_colour'))}</th>` : ''}<th></th></tr>
        ${rows.map(r => `<tr><td>${esc(fmtTime(r.t))}</td><td>${esc(sampleBins(r).join(', ') || '—')}</td>${ps.map(p => `<td class="${r.results && r.results[p] ? decCls(r.results[p].decision) : ''}">${r.values && isNum(r.values[p]) ? esc(fmtNum(r.values[p])) : '—'}</td>`).join('')}${hasCol ? `<td>${r.physical && isNum(r.physical.colour) ? r.physical.colour : '—'}</td>` : ''}<td><span class="chip ${decCls(r.decision)}">${esc(decLabel(r.decision))}</span></td></tr>`).join('')}
        <tr><td colspan="2"><b>${esc(t('cumAvg'))} (${rows.length})</b></td>${ps.map(p => `<td><b>${esc(f2(avg(p)))}</b></td>`).join('')}${hasCol ? `<td><b>${esc(f2(cAvg))}</b></td>` : ''}<td></td></tr></table></div>`; }).join('')}</section>`;
  }
  function viewSample() { return PU.holdsCard() + viewSample0() + hourlyTable() + PU.maizeQcCard() + daySamples(); }   // v2.23.0
  function viewSample0() {
    if (!products().length) return `<section class="card"><p>${esc(t('notConfigured'))}</p></section>`;
    if (!S.form) newForm();
    const f = S.form, prod = product(f.productId);
    const st = lineRun(f.lineId);
    const due = prod && st.running && lineProds(st).indexOf(prod.id) >= 0 ? L.dueStatus(prod, lineSamples(f.lineId), st.since, Date.now(), S.cfg.graceMin) : null;
    const pendingShift = due ? due.shift.filter(x => !x.done).map(x => x.param) : [];
    const byFreq = fr => L.PARAMS.filter(p => !L.EXTRA.includes(p) && prod.limits[p] && prod.limits[p].freq === fr && (p !== 'granB' || prod.limits.granB.sieve || L.hasLimits(prod.limits.granB)));
    const hourly = byFreq('hourly'), shift = byFreq('shift');
    const others = L.PARAMS.filter(p => !hourly.includes(p) && !shift.includes(p) && !((p === 'granA' || p === 'granB') && !(prod.limits[p] && prod.limits[p].sieve)));
    const ev = formEval();
    return `<section class="card">
      <div class="row between"><h2>${esc(f.correctsId ? t('correction') + ' #' + f.correctsId : t('newSample'))}</h2>${f.correctsId ? '' : `<button class="btn ghost small" data-nav="waimport">${esc(t('waOpen'))}</button>`}</div>
      ${f.correctsId ? `<label class="fld req">${esc(t('correctionReason'))}<input id="f_reason" value="${esc(f.reason)}"></label>` : ''}
      <div class="grid2">
        <label class="fld">${esc(t('line'))}<select id="f_line" ${f.correctsId ? 'disabled' : ''}>${S.cfg.lines.map(l => `<option value="${esc(l.id)}" ${l.id === f.lineId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
        <label class="fld req">${esc(t('product'))}<select id="f_prod"><option value="">—</option>${comboOpts(f.productId + '|' + (f.fubaType || ''), f.correctsId ? f.productId : null)}</select></label>
        <label class="fld">${esc(t('sampleTime'))}<input type="datetime-local" id="f_time" value="${esc(f.time)}"></label>
        <div class="fld req"><span>${esc(t('destBins'))}</span><div class="row">${(f.binIds || []).map(b => `<span class="chip">${esc(b)} <button class="btn ghost small" data-fbinrm="${esc(b)}" aria-label="x">✕</button></span>`).join(' ') || '—'}</div>
          <select id="f_binadd"><option value="">${esc(t('addBin'))}</option>${PU.productBinIds().filter(x => (f.binIds || []).indexOf(x) < 0).map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></div>
        ${pinFld('f_pin')}
      </div>
      <div class="sub">${esc(t('crew'))}: <b>${esc(L.crewOfTime(Date.now()))}</b></div>
    </section>
    <section class="card"><h3>${esc(t('hourlyChecks'))}</h3>${hourly.map(p => paramInput(p, prod, ev)).join('')}${physicalBlock(ev)}</section>
    ${shift.length ? `<section class="card"><h3>${esc(t('shiftChecks'))}</h3>${shift.map(p => paramInput(p, prod, ev, pendingShift.includes(p))).join('')}</section>` : ''}
    <details class="card" ${others.some(p => f.values[p]) ? 'open' : ''}><summary>${esc(t('otherTests'))}</summary>${others.map(p => paramInput(p, prod, ev)).join('')}</details>
    <section class="card">
      <label class="fld">${esc(t('notes'))}<textarea id="f_notes" rows="2">${esc(f.notes)}</textarea></label>
      <div id="liveDec">${liveDecision(ev)}</div>
      <button class="btn primary big" id="saveSample">${esc(t('save'))}</button>
    </section>`;
  }
  function paramInput(p, prod, ev, pending) {
    const Lm = prod.limits[p] || {};
    const r = ev && ev.results[p];
    const err = ev && ev.errors.some(e => e.field === p);
    return `<div class="param">
      <label class="fld">${esc(paramLabel(p, prod))} <small>(${esc(L.UNITS[p])})</small> ${pending ? `<span class="chip d-warn">${esc(t('pending'))}</span>` : ''}
        <input inputmode="decimal" data-val="${esc(p)}" value="${esc(S.form.values[p] || '')}" class="${err ? 'bad' : ''}"></label>
      <div class="lim"><span>${esc(limitText(Lm))}</span>${srcShow(Lm.src) ? `<em>${esc(srcShow(Lm.src))}</em>` : ''}
        <span class="chip ${err ? 'd-reject' : r ? decCls(r.decision) : 'd-none'}" data-chip="${esc(p)}">${err ? esc(t('invalid')) : r ? esc(decLabel(r.decision)) : ''}</span></div>
    </div>`;
  }
  function physicalBlock(ev) {
    const err = ev && ev.errors.some(e => e.field === 'physical');
    return `<div class="phys"><div class="sub">${esc(t('physical'))} ${err ? `<b class="txt-reject">${esc(t('physIncomplete'))}</b>` : ''}</div>
      <div class="physrow"><span>${esc(t('ph_odour'))}</span>
        <div class="seg"><button data-phys="odour" data-pv="ok" class="${S.form.physical.odour === 'ok' ? 'on ok' : ''}">${esc(t('normal'))}</button><button data-phys="odour" data-pv="abn" class="${S.form.physical.odour === 'abn' ? 'on abn' : ''}">${esc(t('abnormal'))}</button></div></div>
      <div class="physrow"><span>${esc(t('ph_colour'))}</span>
        <div class="seg">${L.COLOUR_SCALE.map(n => `<button data-phys="colour" data-pv="${n}" class="${S.form.physical.colour === n ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>`;
  }
  function liveDecision(ev) {
    if (!ev) return '';
    if (ev.errors.some(e => e.code === 'empty')) return `<div class="dec d-record">${esc(t('enterValues'))}</div>`;
    return `<div class="dec ${decCls(ev.decision)}"><b>${esc(decLabel(ev.decision))}</b>${ev.decision === 'reject' || ev.decision === 'warn' ? ' — ' + esc(t('warnWillShow')) : ''}</div>`;
  }
  function updateLive() {
    const ev = formEval(); const prod = product(S.form.productId);
    L.PARAMS.forEach(p => {
      const chip = document.querySelector(`[data-chip="${p}"]`); if (!chip) return;
      const err = ev.errors.some(e => e.field === p); const r = ev.results[p];
      chip.className = 'chip ' + (err ? 'd-reject' : r ? decCls(r.decision) : 'd-none');
      chip.textContent = err ? t('invalid') : r ? decLabel(r.decision) : '';
      const inp = document.querySelector(`[data-val="${p}"]`); if (inp) inp.classList.toggle('bad', err);
    });
    $('#liveDec').innerHTML = liveDecision(ev);
    void prod;
  }
  async function saveSample() {
    const f = S.form, prod = product(f.productId);
    const ev = formEval();
    const tms = new Date(f.time).getTime();
    const w0 = await who(($('#f_pin') || {}).value, null, 'sample'); if (w0.err) return toast(w0.err); f.operator = w0.title;
    if (!isFinite(tms)) return toast(t('badTime'));
    if (tms > Date.now() + 5 * 60000) return toast(t('futureTime'));
    if (tms < Date.now() - L.MAX_BACK_DAYS * 24 * 3600000) return toast(t('tooOld'));   // v2.6.0: resultados entram mais tarde, com a hora da amostragem
    if (f.correctsId && !String(f.reason).trim()) return toast(t('needReason'));
    const bins = (f.binIds || []).filter(Boolean);
    if (!f.fubaType || !bins.length) return toast(t('fillFields') + ': ' + [!f.fubaType ? t('fubaType') : '', !bins.length ? t('destBins') : ''].filter(Boolean).join(', '));
    if (ev.errors.length) return toast(ev.errors.some(e => e.code === 'empty') ? t('enterValues') : ev.errors.some(e => e.code === 'incomplete') ? t('physIncomplete') : t('fixInvalid'));
    const orig = f.correctsId ? S.samples.find(x => x.id === f.correctsId) : null;   // correcção fica no turno da amostra original
    const sf = orig && orig.prodDay && orig.period ? { prodDay: orig.prodDay, period: orig.period, crew: orig.crew } : shiftFieldsFor(tms);
    const sample = {
      t: tms, savedAt: Date.now(), lineId: f.lineId, productId: f.productId, crew: sf.crew, period: sf.period,
      prodDay: sf.prodDay, operator: String(f.operator).trim(), values: ev.values, physical: ev.physical,
      results: ev.results, decision: ev.decision, failures: ev.failures, notes: String(f.notes || '').trim(),
      limits: JSON.parse(JSON.stringify(prod.limits)), millType: S.cfg.millType, limitsVersion: S.cfg.limitsVersion || null,
      fubaType: f.fubaType, binId: bins[0], binIds: bins   // binId = a primeira (compatível com registos antigos)
    };
    if (f.correctsId) { sample.correctsId = f.correctsId; sample.correctionReason = String(f.reason).trim(); }
    if (L.isLateEntry(tms, sample.savedAt)) sample.late = true;
    // v2.6.0: sem novas retenções (Zhax: "Warning only"); uma retenção antiga ainda aberta continua a seguir as re-amostras
    const existing = openHold(f.lineId);
    const holdFn = s => existing ? [L.holdAfterSample(existing, s)] : [];
    const alertObj = (sample.decision === 'warn' || sample.decision === 'reject') ? { t: tms, lineId: f.lineId, productId: f.productId, decision: sample.decision, crew: L.crewOfTime(tms) } : null;
    try {
      await DB.saveSampleBundle(sample, holdFn, alertObj);
    } catch (e) { return toast(t('saveFailed')); }
    S.operator = sample.operator; await DB.setConfig('operator', S.operator);
    // v2.23.0: não conforme (rejeitar) → bin de destino retida automaticamente
    if (sample.decision === 'reject') for (const b of sampleBins(sample)) { try { await PU.autoHold(b, sample); } catch (e) { console.warn('autoHold', e); } }
    await reloadData();
    const after = S.holds.find(h => h.openedBySample === sample.id || (h.samples || []).includes(sample.id));
    S.form = null;
    if (alertObj) raiseAlert(sample);
    else toast(t('saved') + (after && after.status === 'closed' ? ' — ' + t('holdClosed') : ''));
    if (after && after.status === 'closed' && alertObj) S.modal.holdClosed = true;
    S.view = 'sample'; render();
  }

  // ----- Importação do WhatsApp (v2.3.0) -----
  // Colar → Analisar (pré-visualização com a decisão de cada amostra) → Importar. Cada amostra é gravada como a
  // amostra manual (mesmos limites, retenções e alertas), com a origem e o texto original. Humidade do milho vai
  // para a ordem em curso na linha à hora da mensagem; sem ordem, não é gravada.
  function waState() {
    if (!S.wa) { const lid = (S.cfg.lines[0] && S.cfg.lines[0].id) || ''; S.wa = { text: '', lineId: lid, day: L.prodDay(Date.now()), operator: S.operator, rows: null, binIds: shiftBins(lid) }; }
    return S.wa;
  }
  const jobAt = (lineId, tms) => (S.jobs || []).find(j => j.lineId === lineId && j.startedAt <= tms && (j.closedAt || Infinity) >= tms && j.status !== 'cancelled');
  function waAnalyse() {
    const w = waState(), now = Date.now();
    const rows = [];
    window.WaImport.parse(w.text).forEach(m => {
      const tms = window.WaImport.timeOf(w.day, m.hour, m.minute);
      const timeErr = tms > now + 5 * 60000 ? 'futureTime' : tms < now - L.MAX_BACK_DAYS * 24 * 3600000 ? 'tooOld' : null;
      const base = { msg: m, t: tms, timeErr };
      m.errors.forEach(e => rows.push(Object.assign({}, base, { kind: 'error', code: e.code, text: e.text, ok: false })));
      m.samples.forEach(s => {
        // Zhax 22-12-2026: cor e grau da fuba (ex.: «Fuba Amarela 1») — da mensagem quando lá estão, senão escolhidos no ecrã
        const fromMsg = s.productLabel && /^fuba\b/.test(window.WaImport.norm(s.productLabel));
        const pid = s.productId || (fromMsg ? w.productId : null), colour = s.colour || (fromMsg ? w.fubaType : '') || '';
        const prod = product(pid);
        const ev = prod ? L.evaluateSample(prod, s.values, {}) : null;
        const dup = S.samples.some(x => x.lineId === w.lineId && x.productId === pid && x.t === tms);
        const why = timeErr || (!pid && fromMsg ? 'wa_pick_grade' : !prod ? 'wa_product_missing' : fromMsg && !colour ? 'wa_pick_colour' : ev.errors.length ? 'fixInvalid' : dup ? 'wa_dup' : null);
        rows.push(Object.assign({}, base, { kind: 'sample', productId: pid, fubaType: colour, ev, ok: !why, why }));
      });
      if (m.maize.dry != null || m.maize.wet != null) {
        const j = jobAt(w.lineId, tms);
        const dry = m.maize.dry != null ? L.num(m.maize.dry) : null, wet = m.maize.wet != null ? L.num(m.maize.wet) : null;
        const bad = [dry, wet].some(v => v !== null && (isNaN(v) || v < 0 || v >= 100));
        const dup = j && (j.readings || []).some(r => r.kind === 'lab' && r.t === tms);
        if (!j) {   // Zhax 22-12-2026: sem trabalho aberto, a humidade do milho grava-se como amostra de grão (etapas D/M→C/M e C/M→B1)
          const needs = (dry !== null && (!w.dmBin || !w.cmBin)) || (wet !== null && !w.cmBin);
          const dupQ = (S.shiftLog || []).some(x => x.kind === 'maizeQc' && x.source === 'whatsapp' && x.t === tms);
          const whyQ = timeErr || (bad ? 'fixInvalid' : needs ? 'wa_pick_mzbins' : dupQ ? 'wa_dup' : null);
          rows.push(Object.assign({}, base, { kind: 'maizeQc', dry, wet, ok: !whyQ, why: whyQ }));
          return;
        }
        const why = timeErr || (bad ? 'fixInvalid' : j.status !== 'running' && dry !== null ? 'wa_job_closed' : dup ? 'wa_dup' : null);
        rows.push(Object.assign({}, base, { kind: 'maize', dry, wet, jobUid: j.uid, ok: !why, why }));
      }
    });
    w.rows = rows;
  }
  function viewWaImport() {
    const w = waState();
    const rows = w.rows || [];
    const okN = rows.filter(r => r.ok).length;
    const rowHtml = r => {
      const when = esc(fmtTime(r.t)) + (r.msg.header ? ` <small>(${esc(r.msg.header.sender)} ${esc(r.msg.header.time)})</small>` : '');
      if (r.kind === 'error') return `<div class="rowitem"><b>${when}</b> · <span class="chip d-reject">${esc(t(r.code))}</span> <small>${esc(r.text || '')}</small></div>`;
      const status = r.ok ? `<span class="chip d-accept">${esc(t('waWillImport'))}</span>` : `<span class="chip ${r.why === 'wa_dup' ? 'd-record' : 'd-warn'}">${esc(t(r.why))}</span>`;
      if (r.kind === 'maizeQc') return `<div class="rowitem"><b>${when}</b> · ${esc(t('waMaizeQc'))}: ${r.dry !== null ? esc(t('mqs_dm_cm')) + ' ' + esc(fmtNum(r.dry)) + ' %' : ''}${r.dry !== null && r.wet !== null ? ' · ' : ''}${r.wet !== null ? esc(t('mqs_cm_b1')) + ' ' + esc(fmtNum(r.wet)) + ' %' : ''} ${status}</div>`;
      if (r.kind === 'maize') return `<div class="rowitem"><b>${when}</b> · ${esc(t('waMaize'))}: ${esc(t('waDry'))} ${r.dry !== null ? esc(fmtNum(r.dry)) + ' %' : '—'} · ${esc(t('waWet'))} ${r.wet !== null ? esc(fmtNum(r.wet)) + ' %' : '—'} ${status}</div>`;
      const vals = r.ev ? Object.keys(r.ev.values).map(p => `${esc(paramLabel(p, product(r.productId)))} ${esc(fmtNum(r.ev.values[p]))}${r.ev.results[p] ? ` <span class="chip ${decCls(r.ev.results[p].decision)}">${esc(decLabel(r.ev.results[p].decision))}</span>` : ''}`).join(' · ') : '';
      return `<div class="rowitem"><div class="row between"><span><b>${when}</b> · ${esc(r.productId ? prodCombo(r.productId, r.fubaType) : t('waFubaNoGrade') + (r.fubaType ? ' · ' + t('ty_' + r.fubaType) : ''))}${r.ev ? ` · <span class="chip ${decCls(r.ev.decision)}">${esc(decLabel(r.ev.decision))}</span>` : ''}</span>${status}</div><small>${vals}</small></div>`;
    };
    return `<section class="card"><h2>${esc(t('waTitle'))}</h2>
      <div class="grid2">
        <label class="fld">${esc(t('line'))}<select id="waLine">${S.cfg.lines.map(l => `<option value="${esc(l.id)}" ${l.id === w.lineId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
        <label class="fld">${esc(t('prodDay'))}<input type="date" id="waDay" value="${esc(w.day)}"></label>
        ${pinFld('waPin')}</div>
      <div class="fld req"><span>${esc(t('destBins'))}</span><div class="row">${(w.binIds || []).map(b => `<span class="chip">${esc(b)} <button class="btn ghost small" data-wabinrm="${esc(b)}" aria-label="x">✕</button></span>`).join(' ') || '—'}</div>
        <select id="wabinAdd"><option value="">${esc(t('addBin'))}</option>${PU.productBinIds().filter(x => (w.binIds || []).indexOf(x) < 0).map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select></div>
      <p class="sub">${esc(t('waFubaNote'))}</p>
      <div class="grid2">
        <label class="fld">${esc(t('product'))}<select id="waProd"><option value="">—</option>${comboOpts((w.productId || '') + '|' + (w.fubaType || ''), null, p => /^fuba/.test(p.id))}</select></label></div>
      <p class="sub">${esc(t('waMzNote'))}</p>
      <div class="grid2">
        <label class="fld">${esc(t('mq_dmBin'))}<select id="waDm"><option value="">—</option>${((S.cfgP && S.cfgP.dirtyBins) || []).map(b => `<option ${w.dmBin === b.id ? 'selected' : ''}>${esc(b.id)}</option>`).join('')}</select></label>
        <label class="fld">${esc(t('mq_cmBin'))}<select id="waCm"><option value="">—</option>${((S.cfgP && S.cfgP.temperedBins) || []).map(b => `<option ${w.cmBin === b.id ? 'selected' : ''}>${esc(b.id)}</option>`).join('')}</select></label></div>
      <label class="fld">${esc(t('waPasteHere'))}<textarea id="waText" rows="10">${esc(w.text)}</textarea></label>
      <button class="btn primary" id="waParse">${esc(t('waAnalyse'))}</button> <button class="btn ghost" data-nav="sample">${esc(t('cancel'))}</button></section>
      ${w.rows ? `<section class="card"><h3>${esc(t('waPreview'))}</h3>${rows.map(rowHtml).join('') || `<p class="sub">${esc(t('waNothing'))}</p>`}
        ${okN ? `<button class="btn primary big" id="waImport" data-wsave>${esc(t('waImportN', { n: okN }))}</button>` : ''}</section>` : ''}`;
  }
  async function waImport() {
    const w = waState();
    const w0 = await who(($('#waPin') || {}).value, null, 'sample'); if (w0.err) return toast(w0.err); w.operator = w0.title;
    waAnalyse();                                         // revalida com os dados actuais (evita duplicados)
    const ok = w.rows.filter(r => r.ok);
    const bins = (w.binIds || []).filter(Boolean);   // Zhax 16-12-2026: bins das amostras coladas do WhatsApp
    if (ok.some(r => r.kind === 'sample') && !bins.length) return toast(t('fillFields') + ': ' + t('destBins'));
    let nS = 0, nM = 0, lastBad = null;
    for (const r of ok) {
      const m = r.msg;
      try {
        if (r.kind === 'sample') {
          const prod = product(r.productId), ev = r.ev, tms = r.t, sfw = shiftFieldsFor(tms);
          const sample = {
            t: tms, savedAt: Date.now(), lineId: w.lineId, productId: r.productId, crew: sfw.crew, period: sfw.period,
            prodDay: sfw.prodDay, operator: String(w.operator).trim(), values: ev.values, physical: ev.physical,
            results: ev.results, decision: ev.decision, failures: ev.failures, notes: '',
            limits: JSON.parse(JSON.stringify(prod.limits)), millType: S.cfg.millType, limitsVersion: S.cfg.limitsVersion || null,
            source: 'whatsapp', sourceText: m.raw, instrument: m.equipment || null, sourceSender: m.header ? m.header.sender : null,
            binId: bins[0], binIds: bins, fubaType: r.fubaType || ''
          };
          const existing = openHold(w.lineId);
          const holdFn = s => existing ? [L.holdAfterSample(existing, s)] : [];   // v2.6.0: sem novas retenções
          if (L.isLateEntry(tms, sample.savedAt)) sample.late = true;
          const alertObj = (sample.decision === 'warn' || sample.decision === 'reject') ? { t: tms, lineId: w.lineId, productId: r.productId, decision: sample.decision, crew: L.crewOfTime(tms) } : null;
          await DB.saveSampleBundle(sample, holdFn, alertObj);
          await reloadData();
          nS++; if (alertObj) lastBad = sample;
        } else if (r.kind === 'maizeQc') {
          const ex = { source: 'whatsapp', sourceText: m.raw, instrument: m.equipment || null, sourceSender: m.header ? m.header.sender : null, lineId: w.lineId };
          const wq = { title: String(w.operator).trim(), role: w0.role || null };
          let e = [];
          if (r.dry !== null) e = e.concat(await PU.saveMaizeQcRec('dm_cm', { dmBin: w.dmBin, cmBin: w.cmBin, moisture: r.dry }, r.t, wq, ex));
          if (r.wet !== null) e = e.concat(await PU.saveMaizeQcRec('cm_b1', { cmBin: w.cmBin, moisture: r.wet }, r.t, wq, ex));
          if (e.length) { toast(t('fixInvalid') + ': ' + e.map(k => t('mq_' + k)).join(', ')); break; }
          await PU.reload();
          nM++;
        } else if (r.kind === 'maize') {
          const j = (S.jobs || []).find(x => x.uid === r.jobUid);
          const calc = r.dry !== null && j.status === 'running' ? window.Prod.readingCalc(j, r.dry, S.cfgP) : null;
          const sh = shiftFieldsFor(r.t);
          const rd = { uid: crypto.randomUUID(), deviceId: S.deviceId, createdAt: new Date().toISOString(), t: r.t, crew: sh.crew, period: sh.period, prodDay: sh.prodDay,
            m0: r.dry, mTempered: r.wet, waterLh: calc && !calc.error ? calc.waterLh : null, over: !!(calc && calc.over), by: String(w.operator).trim(),
            kind: 'lab', source: 'whatsapp', sourceText: m.raw, instrument: m.equipment || null };
          await DB.put('jobs', Object.assign({}, j, { readings: (j.readings || []).concat([rd]) }));
          await PU.reload();
          nM++;
        }
      } catch (e) { console.warn('wa import', e); toast(t('saveFailed')); break; }
    }
    S.operator = String(w.operator).trim(); await DB.setConfig('operator', S.operator);
    S.wa = null;
    if (lastBad) raiseAlert(lastBad);
    toast(t('waDone', { s: nS, m: nM }));
    S.view = 'sample'; render();
  }

  // ----- Retenções -----
  function viewHolds() {
    const iss = issues();
    const keyed = iss.filter(i => i.key && !/^gen:/.test(i.key)), other = iss.filter(i => !i.key || /^gen:/.test(i.key));
    const done = (S.prodChanges || []).filter(c => c.kind === 'warnClear').sort((a, b) => b.t - a.t).slice(0, 20);
    const closed = S.holds.filter(h => h.status === 'closed').sort((a, b) => b.closedAt - a.closedAt).slice(0, 20);
    const all = iss.filter(i => i.key);
    const clearAll = !all.length ? '' : S.clearKey === '*' ? `<div class="holdform"><p class="sub">${esc(t('clearAllNote', { n: all.length }))}</p>
        <label class="fld req">${esc(t('clearRole'))}<select id="wc_role">${CLEAR_ROLES.map(r => `<option value="${r}">${esc(t('role_' + r))}</option>`).join('')}</select></label>
        <label class="fld req">${esc(t('name'))}<input id="wc_by" value="${esc(S.operator)}"></label>
        <label class="fld req">${esc(t('clearReason'))}<textarea rows="2" id="wc_reason"></textarea></label>
        <label class="fld req">${esc(t('pin'))}<input type="password" maxlength="4" id="wc_pin"></label>
        <button class="btn primary" data-wsave="*">${esc(t('clearAllBtn', { n: all.length }))}</button> <button class="btn ghost" data-wopen="">${esc(t('cancel'))}</button></div>`
      : `<button class="btn" data-wopen="*">${esc(t('clearAllBtn', { n: all.length }))}</button>`;
    return `<section class="card"><h2>${esc(t('issuesTitle'))}</h2>${clearAll}
        ${keyed.length ? keyed.map(warnCard).join('') : `<p class="sub">${esc(t('noIssues'))}</p>`}</section>
      ${other.length ? `<section class="card"><h3>${esc(t('otherIssues'))}</h3>${other.map(issueRow).join('')}</section>` : ''}
      <section class="card"><h3>${esc(t('clearedTitle'))}</h3>${done.map(c => `<div class="rowitem"><small>${esc(fmtDT(c.t))} · ${esc(t('role_' + c.role))} ${esc(c.by)}: ${esc(c.reason)}</small><br><small class="sub">${esc(c.text || c.key)}</small></div>`).join('') || '<p class="sub">—</p>'}</section>
      <section class="card"><h3>${esc(t('closedHolds'))}</h3>${closed.map(h => `<div class="rowitem"><b>${esc(lineName(h.lineId))}</b> · ${esc(holdProds(h))}<br><small>${esc(fmtDT(h.openedAt))} → ${esc(fmtDT(h.closedAt))} · ${esc(h.reasons.map(r => paramLabel(r, product(h.productId))).join(', '))}</small>
        ${(h.actions || []).map(a => `<div class="act"><small>${esc(fmtDT(a.at))} · ${esc(a.by)}: ${esc(a.text)}</small></div>`).join('')}</div>`).join('') || `<p class="sub">—</p>`}</section>`;
  }
  function warnCard(i) {
    const k = esc(i.key), open = S.clearKey === i.key;
    return `<div class="hold"><div class="${ISS_CLS[i.level] === 'b-reject' ? 'txt-reject' : ''}"><b>${esc(i.text)}</b></div>
      ${open ? `<div class="holdform">
        <label class="fld req">${esc(t('clearReason'))}<textarea rows="2" id="wc_reason"></textarea></label>
        ${pinFld('wc_pin')}
        <button class="btn primary" data-wsave="${k}">${esc(t('clearBtn'))}</button> <button class="btn ghost" data-wopen="">${esc(t('cancel'))}</button></div>`
      : `<div class="row">${i.newsample ? `<button class="btn small" data-newsample="${esc(i.newsample)}">${esc(t('newSample'))}</button>` : ''}${i.detail ? `<button class="btn small" data-correct="${esc(i.detail)}">${esc(t('correct'))}</button>` : ''}<button class="btn ghost small" data-wopen="${k}">${esc(t('explainBtn'))}</button></div>`}</div>`;
  }
  async function clearWarning(key) {
    const list = issues().filter(x => x.key && (key === '*' || x.key === key));
    const i = key === '*' ? { text: t('clearedAllN', { n: list.length }) } : list[0];
    if (!i || !list.length) { S.clearKey = null; return render(); }
    const reason = $('#wc_reason').value.trim();
    if (!reason) return toast(t('needClear'));
    const w = await who($('#wc_pin').value, ['chief', 'sup', 'pm', 'head', 'admin']); if (w.err) return toast(w.err);
    const role = w.role, by = w.title;
    const tms = Date.now();
    try { await DB.add('prodChanges', Object.assign(PU.newRec(tms), { kind: 'warnClear', key, keys: list.map(x => x.key), role, by, reason, text: i.text, t: tms })); }
    catch (e) { return toast(t('saveFailed')); }
    S.operator = by; await DB.setConfig('operator', S.operator);
    S.clearKey = null; await PU.reload(); toast(t('clearSaved')); render();
  }
  function holdCard(h) {
    const prod = product(h.productId);
    return `<div class="hold">
      <div class="row between"><b>${esc(lineName(h.lineId))} · ${esc(holdProds(h))}</b><span class="status d-reject">${esc(t('hs_' + h.status))}</span></div>
      <small>${esc(t('openedAt'))}: ${esc(fmtDT(h.openedAt))} · ${esc(t('reasons'))}: ${esc([...new Set(h.reasons)].map(r => r in { odour: 1, colour: 1, mould: 1, insects: 1, foreign: 1 } ? t('ph_' + r) : paramLabel(r, prod)).join(', '))}</small>
      ${(h.actions || []).map(a => `<div class="act"><small>${esc(fmtDT(a.at))} · ${esc(a.by)}: ${esc(a.text)}</small></div>`).join('')}
      ${h.status === 'action' ? `<p class="sub">${esc(t('awaitResample'))}</p>` : ''}
      <div class="holdform">

        <label class="fld">${esc(t('correctiveAction'))}<textarea rows="2" data-htext="${h.id}"></textarea></label>
        <label class="fld">${esc(t('pin'))}<input type="password" maxlength="4" data-hpin="${h.id}"></label>
        <button class="btn primary" data-haction="${h.id}">${esc(t('recordAction'))}</button>
      </div></div>`;
  }
  async function recordHoldAction(id) {
    const h = S.holds.find(x => x.id === id);
    const text = document.querySelector(`[data-htext="${id}"]`).value, pin = document.querySelector(`[data-hpin="${id}"]`).value;
    if (!text.trim()) return toast(t('needActionBy'));
    const wh = await who(pin, TOP_ROLES); if (wh.err) return toast(wh.err); const by = wh.title;
    let nh;
    try { nh = L.addHoldAction(h, { at: Date.now(), by, text }); } catch (e) { return toast(t('saveFailed')); }
    await DB.put('holds', nh); await reloadData();
    toast(t('actionSaved')); render();
  }

  // ----- Registos -----
  // v2.9.0 (Zhax, 14-11-2026): Registos = tudo o que foi registado no dia de produção, por categoria e hora (js/day-book.js)
  const bookData = () => ({ samples: S.samples, jobs: S.jobs, shiftLog: S.shiftLog, moves: S.moves, stocks: S.stocks, binEvents: S.binEvents, prodChanges: S.prodChanges, maint: S.maintRecs });
  function viewRecords() {
    const day = S.recDay || L.prodDay(Date.now());
    const range = L.prodDayRange(day);
    const superseded = new Set(S.samples.filter(x => x.correctsId).map(x => x.correctsId));
    const all = window.DayBook.items(bookData(), range).filter(x => !(x.cat === 'qc' && S.recLine && x.rec.lineId !== S.recLine));
    const cat = S.recCat || '';
    const counts = {}; all.forEach(x => { counts[x.cat] = (counts[x.cat] || 0) + 1; });
    const list = all.filter(x => !cat || x.cat === cat).slice().reverse();
    return `<section class="card"><h2>${esc(t('nav_records'))}</h2>${PU.goneNote(day)}
      <div class="grid2"><label class="fld">${esc(t('prodDay'))}<input type="date" id="recDay" value="${esc(day)}"></label>
      <label class="fld">${esc(t('line'))}<select id="recLine"><option value="">${esc(t('all'))}</option>${S.cfg.lines.map(l => `<option value="${esc(l.id)}" ${S.recLine === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label></div>
      
      <div class="row">${[''].concat(window.DayBook.CATS).filter(c => !c || counts[c]).map(c => `<button class="btn small ${cat === c ? 'primary' : 'ghost'}" data-reccat="${c}">${esc(c ? t('rc_' + c) : t('all'))} ${c ? counts[c] : all.length}</button>`).join(' ')}</div></section>
      <section class="card">${list.length ? list.map(x => x.cat === 'qc' ? recItem(x.rec, superseded.has(x.rec.id)) : bookItem(x)).join('') : `<p class="sub">${esc(t('noRecords'))}</p>`}</section>`;
  }
  const kgS = v => (typeof v === 'number' && isFinite(v)) ? Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' kg' : '—';
  function bookText(x) {
    const r = x.rec;
    switch (x.kind) {
      case 'login': return t('bk_login', { s: t('shift_' + r.period), by: r.leader }) + ((r.shiftJobs || []).length || (r.planJobs || []).length ? ' · ' + (r.planJobs || []).map(j => j.product || '').concat((r.shiftJobs || []).map(j => j.code === 'other' ? (j.note || '') : t('sj_' + j.code))).filter(Boolean).join(', ') : '');
      case 'logout': return t('bk_logout', { s: t('shift_' + r.period), by: r.by }) + (r.shiftKg && typeof r.shiftKg.b1 === 'number' ? ' · B1 ' + kgS(r.shiftKg.b1) : '') + (typeof r.achievedPct === 'number' ? ' · ' + r.achievedPct + ' %' : '');
      case 'jobStart': return t('bk_jobStart', { l: lineName(r.lineId), p: (r.outputs || []).map(o => prodName(o.productId)).join(' + ') || prodName(r.productId), kg: kgS(r.grainKg) });
      case 'jobClose': return t('bk_jobClose', { l: lineName(r.lineId), by: r.closedBy || '' }) + (typeof r.actualKg === 'number' ? ' · ' + kgS(r.actualKg) : '');
      case 'transfer': return t('bk_transfer', { b: r.binId, kg: kgS(r.kg), s: (r.parts || []).map(p => p.silo).join(', ') }) + (r.source === 'grain-mgt' ? ' · ' + (S.lang === 'en' ? 'Grain Silos' : 'Silo Cereais') : '');
      case 'binEmptied': return t('bk_binEmptied', { b: r.binId });
      case 'stock': return (r.scope === 'dips' ? t('bk_dips') : t('bk_stock')) + ': ' + Object.keys(r.levels || {}).map(b => b + ' ' + kgS(r.levels[b].kg)).join(' · ') + ' · ' + (r.by || '');
      case 'binFILL': return t('bk_fill', { b: r.binId, p: prodName(r.productId) });
      case 'binSET': return t('bk_set', { b: r.binId, p: prodName(r.productId) });
      case 'binEMPTY': return t('bk_empty', { b: r.binId });
      case 'binOUT': return t('bk_out', { b: r.binId, kg: kgS(r.kg), d: t('dest_' + (r.dest || 'other')), p: prodName(r.productId) });
      case 'issue': return (r.code || t('noStopCode')) + (typeof r.downtimeMin === 'number' ? ' · ' + r.downtimeMin + ' min' : '') + ' · ' + (r.description || '');
      case 'activity': return t('at_' + r.type) + (r.floor ? ' · ' + r.floor : '') + (typeof r.qtyKg === 'number' ? ' · ' + kgS(r.qtyKg) : '') + (typeof r.bags === 'number' ? ' · ' + t('bagsN', { n: r.bags, h: (r.startTime || '') + '–' + (r.endTime || ''), p: PU_reproc(r) }) : '') + (r.description ? ' · ' + r.description : '');
      case 'safety': return t('sf_' + r.sType) + ': ' + r.description + (r.injured ? ' · ' + t('sfInjured') + ': ' + r.injured : '') + (r.action ? ' · ' + r.action : '');
      case 'warnClear': return t('bk_warnClear', { by: r.by }) + ': ' + (r.reason || '');
      case 'm_stop': return (r.code || '') + ' · ' + (r.durationMin || '') + ' min · ' + (r.description || '') + (r.action ? ' · ' + r.action : '');
      case 'm_work': return t('bk_work') + ': ' + (r.equipment || '') + ' · ' + (r.description || '');
      case 'm_pmUpdate': return t('bk_pm') + ': ' + (r.status || '') + (r.note ? ' · ' + r.note : '');
      case 'm_consumable': return t('bk_cons') + ': ' + (r.item || '') + ' ' + (r.qty || '') + ' ' + (r.unit || '');
      default: return r.notes || r.text || r.technicians || x.kind;
    }
  }
  function bookItem(x) {
    return `<div class="rowitem"><div class="row between"><span><b>${esc(fmtTime(x.t))}</b> · ${esc(bookText(x))}</span><span class="chip d-record">${esc(t('rc_' + x.cat))}</span></div>
      <small>${esc(x.rec.crew ? t('crew') + ' ' + x.rec.crew : '')}${x.rec.by ? ' · ' + esc(x.rec.by) : x.rec.operator ? ' · ' + esc(x.rec.operator) : ''}</small></div>`;
  }
  function recItem(x, sup) {
    const prod = product(x.productId);
    const vals = Object.keys(x.values || {}).map(p => `${paramLabel(p, prod)}: ${fmtNum(x.values[p])}`).join(' · ');
    const open = S.detailId === x.id;
    return `<div class="rowitem ${sup ? 'superseded' : ''}" data-detail="${x.id}">
      <div class="row between"><span><b>${esc(fmtTime(x.t))}</b> · ${esc(lineName(x.lineId))} · ${esc(prodName(x.productId))}</span><span class="chip ${decCls(x.decision)}">${esc(decLabel(x.decision))}</span></div>
      <small>#${esc(L.shortId(x.id))} · ${esc(t('crew'))} ${esc(x.crew)} · ${esc(x.operator)}${x.correctsId ? ' · ' + esc(t('corrects', { id: L.shortId(x.correctsId) })) : ''}${x.late ? ' · ' + esc(t('lateTag')) : ''}${sup ? ' · ' + esc(t('supersededTag')) : ''}</small>
      <div><small>${esc(vals)}${x.physical ? ' · ' + esc(t('physical')) + ': ' + esc(Object.values(x.physical).includes('abn') ? t('abnormal') : t('normal')) : ''}</small></div>
      ${open ? `<div class="detail">${x.failures.length ? x.failures.map(f => `<div class="${decCls(f.decision)} pad">${esc(f.param in { odour: 1, colour: 1, mould: 1, insects: 1, foreign: 1 } ? t('ph_' + f.param) : paramLabel(f.param, prod))}: ${esc(f.value === 'abn' ? t('abnormal') : fmtNum(f.value))} — ${esc(decLabel(f.decision))}</div>`).join('') : ''}
        ${x.notes ? `<p><small>${esc(x.notes)}</small></p>` : ''}${x.correctionReason ? `<p><small>${esc(t('correctionReason'))}: ${esc(x.correctionReason)}</small></p>` : ''}
        ${!sup ? `<button class="btn ghost small" data-correct="${x.id}">${esc(t('correct'))}</button>` : ''}
        ${x.decision === 'warn' || x.decision === 'reject' ? `<a class="btn ghost small" target="_blank" rel="noopener" href="${esc(waLink(alertText(x)))}">${esc(t('sendWa'))}</a>` : ''}</div>` : ''}
    </div>`;
  }

  // ----- Relatório -----
  function viewReport() {
    const day = S.repDay || L.prodDay(Date.now() - 24 * 3600000);
    const r = L.shiftReport(L.dayReport(day, S.samples, S.holds, S.cfg), S.repShift);   // v2.10.0: dia inteiro ou um turno
    const gen = S.reports.filter(x => x.day === day);
    const bk = window.DayBook.summary(bookData(), [r.start, r.end]); if (S.repShift) bk.prod = bk.prod.filter(p => p.period === S.repShift);   // v2.9.0: produção, grão, produtos, paragens, segurança, actividades
    return `<section class="card"><h2>${esc(t('nav_report'))} · ${esc(t('rt_' + repType()))}</h2>${PU.goneNote(day)}
      <div class="grid2"><label class="fld">${esc(t('prodDay'))}<input type="date" id="repDay" value="${esc(day)}"></label>
        <label class="fld">${esc(t('shift'))}<select id="repShift"><option value="">${esc(t('wholeDay'))}</option><option value="D" ${S.repShift === 'D' ? 'selected' : ''}>${esc(t('shift_D'))} 07–19</option><option value="N" ${S.repShift === 'N' ? 'selected' : ''}>${esc(t('shift_N'))} 19–07</option></select></label></div>
      <p class="sub">${esc(t('periodFromTo', { a: fmtDT(r.start), b: fmtDT(r.end) }))}</p>
      ${repType() === 'qc' ? `<div class="kpis"><div><b>${r.totals.n}</b><span>${esc(t('samples'))}</span></div><div class="d-accept"><b>${r.totals.accept}</b><span>${esc(t('dec_accept'))}</span></div>
      <div class="d-warn"><b>${r.totals.warn}</b><span>${esc(t('dec_warn'))}</span></div><div class="d-reject"><b>${r.totals.reject}</b><span>${esc(t('dec_reject'))}</span></div><div><b>${r.holds.length}</b><span>${esc(t('holds'))}</span></div></div>` : ''}
      ${r.end > Date.now() ? `<p class="banner b-warn">${esc(t('dayNotFinished'))}</p>` : ''}
      <label class="fld">${esc(t('repType'))}<select id="repType">${REP_TYPES.map(k => `<option value="${k}" ${repType() === k ? 'selected' : ''}>${esc(t('rt_' + k))}</option>`).join('')}</select></label>
      <button class="btn primary big" id="sendXlsx">${esc(t('sendExcel'))}</button>
      <button class="btn" id="genXlsx">${esc(t('genExcel'))}</button>
      <a class="btn ghost" target="_blank" rel="noopener" href="${esc(waLink(reportText(r)))}">${esc(t('sendSummaryWa'))}</a></section>
      ${repSummary(repType(), r, bk, day)}
      ${weekSummary(repType(), day)}`;
  }
  // v2.25.0 (Zhax, 26-11-2026): no fim de cada relatório, o resumo dos últimos 7 dias de produção (até ao dia escolhido)
  function weekSummary(ty, day) {
    const days = []; for (let i = 6; i >= 0; i--) days.push(new Date(Date.parse(day + 'T12:00:00Z') - i * 86400000).toISOString().slice(0, 10));
    const pc = v => typeof v === 'number' && isFinite(v) ? String(Math.round(v * 10) / 10).replace('.', ',') + ' %' : '—';
    const tbl = (head, rows, foot) => `<div class="tablewrap"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}${foot ? `<tr>${foot.map(c => `<td><b>${c}</b></td>`).join('')}</tr>` : ''}</tbody></table></div>`;
    const dd = d => esc(d.slice(8, 10) + '/' + d.slice(5, 7));
    const tot = (rows, i) => rows.reduce((a, r) => a + (typeof r[i] === 'number' ? r[i] : 0), 0);
    const title = `<h3>${esc(t('wk7Title'))} · ${dd(days[0])}–${dd(days[6])}</h3>`;
    if (ty === 'prod') {
      const R = days.map(d => { const bk = window.DayBook.summary(bookData(), L.prodDayRange(d)), s = f => bk.prod.reduce((a, p) => a + (typeof p[f] === 'number' ? p[f] : 0), 0);
        return { d, b1: s('b1'), fu: s('flour1') + s('flour2'), stop: bk.stops.min, gr: bk.grain.n, grKg: bk.grain.kg }; });
      const B = R.reduce((a, x) => a + x.b1, 0), FU = R.reduce((a, x) => a + x.fu, 0);
      const [a, b] = [L.prodDayRange(days[0])[0], L.prodDayRange(days[6])[1]];
      const jobs = (S.jobs || []).filter(j => j.closedAt && j.closedAt >= a && j.closedAt < b).sort((x, y) => y.closedAt - x.closedAt);
      return `<section class="card">${title}${tbl([t('prodDay'), 'B1', 'Fuba 1 + 2', t('srExtraction'), t('rp_stops') + ' (min)', t('wk7Moves')],
        R.map(x => [dd(x.d), kgS(x.b1), kgS(x.fu), x.b1 ? pc(x.fu / x.b1 * 100) : '—', x.stop, x.gr + (x.gr ? ' · ' + kgS(x.grKg) + ' kg' : '')]),
        [esc(t('total')), kgS(B), kgS(FU), B ? pc(FU / B * 100) : '—', R.reduce((s, x) => s + x.stop, 0), R.reduce((s, x) => s + x.gr, 0)])}
        <h4>${esc(t('wk7Jobs'))} (${jobs.length})</h4>${jobs.map(j => `<div class="rowitem"><small>${esc(fmtDT(j.startedAt))} → ${esc(fmtDT(j.closedAt))} · ${esc(lineName(j.lineId))}</small><div>${esc(((j.outputs || []).map(o => prodName(o.productId)).filter(Boolean).join(', ')) || prodName(j.productId) || '—')} · ${esc(j.leader || '')}</div></div>`).join('') || `<p class="sub">—</p>`}</section>`;
    }
    if (ty === 'qc') {
      const R = days.map(d => { const r = L.dayReport(d, S.samples, S.holds, S.cfg); return [dd(d), r.totals.n, r.totals.accept, r.totals.warn, r.totals.reject, r.holds.length]; });
      return `<section class="card">${title}${tbl([t('prodDay'), t('samples'), t('dec_accept'), t('dec_warn'), t('dec_reject'), t('holds')], R, [esc(t('total')), tot(R, 1), tot(R, 2), tot(R, 3), tot(R, 4), tot(R, 5)])}</section>`;
    }
    if (ty === 'maint') {
      const E = window.Maint.effective(MU.entries()), mt = MU.t;
      const R = days.map(d => { const x = E.filter(e => e.prodDay === d), of = k => x.filter(e => e.kind === k);
        return [dd(d), of('stop').length, of('stop').reduce((a, e) => a + (Number(e.durationMin) || 0), 0), of('pmUpdate').filter(e => e.status === 'done').length, of('consumable').length, of('rollCare').length + of('rcDone').length]; });
      return `<section class="card">${title}${tbl([t('prodDay'), mt('t_stops'), 'min', mt('t_pm') + ' ✔', mt('t_cons'), mt('t_rolls')], R, [esc(t('total')), tot(R, 1), tot(R, 2), tot(R, 3), tot(R, 4), tot(R, 5)])}</section>`;
    }
    if (ty === 'fssc') {
      const F = window.Fssc, E = F.effective(FU.entries ? FU.entries() : []);
      const R = days.map(d => { const outs = E.filter(e => e.kind === 'oaLogout' && e.day === d), ps = [].concat(...outs.map(o => (o.items || []).map(i => Number(i.pct)).filter(isFinite)));
        return [dd(d), E.some(e => e.kind === 'oaLogin' && e.day === d) ? '✔' : '—', ps.length ? pc(ps.reduce((a, v) => a + v, 0) / ps.length) : '—', E.filter(e => e.kind === 'actionDone' && String(e.date || e.prodDay || '').slice(0, 10) === d).length,
          E.filter(e => e.kind === 'complaint' && e.received === d).length, E.filter(e => e.kind === 'trainingAtt' && e.heldOn === d).length]; });
      return `<section class="card">${title}${tbl([t('prodDay'), t('wk7Login'), t('wk7Done'), t('fs_actions') + ' ✔', t('fs_complaints'), t('fs_training')], R, [esc(t('total')), '', '', tot(R, 3), tot(R, 4), tot(R, 5)])}</section>`;
    }
    return '';
  }
  // v2.17.0 (Zhax, 17-11-2026): cada relatório com um resumo de alto nível (como o CQ) e exportação para Excel
  function repSummary(ty, r, bk, day) {
    const k = (v, lab, cls) => `<div class="${cls || ''}"><b>${v}</b><span>${esc(lab)}</span></div>`;
    const pc = v => typeof v === 'number' && isFinite(v) ? String(Math.round(v * 10) / 10).replace('.', ',') + ' %' : '—';
    const sum = f => bk.prod.reduce((a, p) => a + (typeof p[f] === 'number' ? p[f] : 0), 0), has = f => bk.prod.some(p => typeof p[f] === 'number');
    const prod = () => { const b1 = has('b1') ? sum('b1') : null, fu = has('flour1') || has('flour2') ? sum('flour1') + sum('flour2') : null;
      return `<section class="card"><h3>${esc(t('rt_prod'))}</h3><div class="kpis">${k(b1 === null ? '—' : kgS(b1), 'B1')}${k(fu === null ? '—' : kgS(fu), 'Fuba 1 + 2')}
        ${k(b1 && fu !== null ? pc(fu / b1 * 100) : '—', t('srExtraction'))}${k(bk.jobs.started.length + ' / ' + bk.jobs.closed.length, t('rp_jobsShort'))}${k(bk.stops.min + ' min', t('rp_stops'))}</div>
        <div class="tablewrap"><table><thead><tr><th>${esc(t('shift'))}</th><th>B1</th><th>Fuba 1</th><th>Fuba 2</th><th>${esc(t('srExtraction'))}</th><th>${esc(t('targetAchieved'))}</th></tr></thead><tbody>
        ${bk.prod.map(p => `<tr><td>${esc(t('shift_' + p.period))}</td><td>${kgS(p.b1)}</td><td>${kgS(p.flour1)}</td><td>${kgS(p.flour2)}</td><td>${pc(p.extraction)}</td><td>${pc(p.pct)}</td></tr>`).join('') || `<tr><td colspan="6">—</td></tr>`}</tbody></table></div></section>`; };
    const maint = () => { const E = window.Maint.effective(MU.entries()).filter(e => e.prodDay === day && (!S.repShift || e.period === S.repShift));
      const of = x => E.filter(e => e.kind === x), stopMin = of('stop').reduce((a, e) => a + (Number(e.durationMin) || 0), 0), mt = MU.t;
      return `<section class="card"><h3>${esc(t('rt_maint'))}</h3><div class="kpis">${k(of('stop').length + ' · ' + stopMin + ' min', mt('t_stops'))}${k(of('work').length, mt('t_work'))}
        ${k(of('pmJob').length + ' / ' + of('pmUpdate').filter(e => e.status === 'done').length, mt('t_pm'))}${k(of('consumable').length, mt('t_cons'))}</div>
        ${of('shift').map(e => `<div class="rowitem"><small>${esc(t('shift_' + e.period))} · ${esc(e.by || '')}</small><div>${esc((e.tasks || []).map(x => mt('tk_' + x.type) + (x.description ? ': ' + x.description : '')).join(' | ') || '—')}</div></div>`).join('')}
        ${of('mLogin').map(e => `<div class="rowitem"><small>${esc(t('shift_' + e.period))} · ${esc(e.by || '')}</small><div>${esc((e.pm || []).map(x => x.label).concat((e.bds || []).map(b => mt('mill' + b.mill) + ': ' + b.description)).join(' | ') || '—')}</div></div>`).join('')}
        ${of('mLogout').map(e => `<div class="rowitem"><small>${esc(mt('slogout'))} · ${esc(t('shift_' + e.period))}</small><div>${esc((e.items || []).map(x => x.label + ': ' + x.pct + ' %').join(' | ') || '—')}</div></div>`).join('')}</section>`; };   // v2.20.0: login/logout do turno de manutenção
    const fssc = () => { const F = window.Fssc, R = (window.FsscReqs || {}).REQS || [], E = FU.entries ? FU.entries() : [], mo = day.slice(0, 7), today = L.prodDay(Date.now());
      const sc = F.score(R, 'mill', F.grades(E, mo)), tr = F.trainingMonth(F.trainings(E, today), mo);
      return `<section class="card"><h3>${esc(t('rt_fssc'))} · ${esc(mo)}</h3><div class="kpis">${k(pc(sc.score), t('fs_score'))}${k(sc.graded + '/' + sc.applicable, t('fs_graded'))}
        ${k(F.monthState(E, mo).closed ? t('yes') : t('no'), t('fs_closed'))}${k(F.actions(E, today).filter(a => !a.done).length, t('fs_actions'))}
        ${k(F.complaints(E, today).filter(c => c.open).length, t('fs_complaints'))}${k(tr.held + '/' + tr.planned, t('fs_training'))}</div></section>`; };
    return ty === 'prod' ? prod() : ty === 'maint' ? maint() : ty === 'fssc' ? fssc() : '';
  }
  // v2.9.0: secções do relatório além do CQ (Zhax, 14-11-2026)
  function bookReport(bk) {
    const tbl = (head, rows) => rows.length ? `<div class="tablewrap"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c == null ? '—' : String(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="sub">—</p>`;
    const kv = o => Object.keys(o).map(k => [k, o[k]]);
    return `<section class="card"><h3>${esc(t('rp_prod'))}</h3>${tbl([t('shift'), 'B1', 'Fuba 1', 'Fuba 2', t('scale_germ'), t('scale_zf'), t('srExtraction'), t('targetAchieved')],
        bk.prod.map(p => [t('shift_' + p.period), kgS(p.b1), kgS(p.flour1), kgS(p.flour2), kgS(p.germ), kgS(p.zf), p.extraction == null ? '—' : p.extraction + ' %', p.pct == null ? '—' : p.pct + ' %']))}
        <p class="sub">${esc(t('rp_jobs', { a: bk.jobs.started.length, b: bk.jobs.closed.length }))}</p></section>
      <section class="card"><h3>${esc(t('rp_grain'))}</h3><p class="sub">${esc(t('rp_grainTot', { n: bk.grain.n, kg: kgS(bk.grain.kg), g: bk.grain.fromGrainMgt }))}</p>
        ${tbl([t('dirtyBin'), 'kg'], kv(bk.grain.byBin).map(([b, v]) => [b, kgS(v)]))}${tbl([t('silo'), 'kg'], kv(bk.grain.bySilo).map(([b, v]) => [b, kgS(v)]))}</section>
      <section class="card"><h3>${esc(t('rp_products'))}</h3>${tbl([t('outDest'), 'kg'], kv(bk.products.byDest).map(([d, v]) => [t('dest_' + d), kgS(v)]))}
        ${tbl([t('product'), 'kg'], kv(bk.products.outByProd).map(([p, v]) => [p === '?' ? '—' : prodName(p), kgS(v)]))}
        <p class="sub">${esc(t('rp_fills'))}: ${esc(bk.products.fills.map(f => f.bin + ' ' + prodName(f.productId)).join(', ') || '—')}</p></section>
      <section class="card"><h3>${esc(t('rp_stops'))} · ${bk.stops.min} min</h3>${tbl(['Tier', 'min'], kv(bk.stops.byTier).map(([k, v]) => [k, v]))}
        ${tbl([t('downtimeCode'), 'min'], bk.stops.list.map(x => [x.code || '—', x.min == null ? '—' : x.min]))}</section>
      <section class="card"><h3>${esc(t('rp_safety'))} · ${bk.safety.list.length}</h3>${tbl([t('sfType'), t('description'), t('sfInjured'), t('actionTaken')],
        bk.safety.list.map(x => [t('sf_' + x.sType), x.description, x.injured || '—', x.action || '—']))}</section>
      <section class="card"><h3>${esc(t('rp_acts'))}</h3>${tbl([t('activityType'), 'n'], kv(bk.acts.byType).map(([k, v]) => [t('at_' + k), v]))}
        <p class="sub">${esc(t('rp_reproc', { kg: kgS(bk.acts.reprocKg) }))}</p></section>`;
  }
  function reportText(r) {
    return [t('waReportTitle', { d: r.day }), t('samples') + ': ' + r.totals.n + ' · ' + t('dec_accept') + ' ' + r.totals.accept + ' · ' + t('dec_warn') + ' ' + r.totals.warn + ' · ' + t('dec_reject') + ' ' + r.totals.reject,
      t('holds') + ': ' + r.holds.length,
      ...r.summary.map(g => `${lineName(g.lineId)} ${prodName(g.productId)} ${t('shift_' + g.period)} (${g.crews}): ${t('p_moisture')} ${fmtNum(g.moisture.avg)} · ${t('p_fat')} ${fmtNum(g.fat.avg)} · ✗${g.reject}`)].join('\n');
  }
  function buildWorkbook(r) {
    const XLSX = window.XLSX, wb = XLSX.utils.book_new();
    const add = (name, rows) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name.slice(0, 31));
    add(t('x_summary'), [[t('dailyReport') + ' — ' + t('prodDay') + ' ' + r.day], [t('periodFromTo', { a: fmtDT(r.start), b: fmtDT(r.end) })], [],
      [t('line'), t('product'), t('shift'), t('crew'), t('samples'), t('dec_accept'), t('dec_warn'), t('dec_reject'), t('dec_record'),
        t('p_moisture') + ' ' + t('avg'), t('p_moisture') + ' min', t('p_moisture') + ' max', t('p_fat') + ' ' + t('avg'), t('p_fat') + ' min', t('p_fat') + ' max',
        t('p_fibre') + ' ' + t('avg'), t('hoursChecked')],
      ...r.summary.map(g => [lineName(g.lineId), prodName(g.productId), t('shift_' + g.period), g.crews, g.n, g.accept, g.warn, g.reject, g.record,
        g.moisture.avg, g.moisture.min, g.moisture.max, g.fat.avg, g.fat.min, g.fat.max, g.fibre.avg, g.hoursWithMoisture + '/12'])]);
    const P = L.PARAMS;
    add(t('x_samples'), [['#', t('dateTime'), t('shift'), t('crew'), t('line'), t('product'), t('operator'), ...P.map(p => t('p_' + p)), t('physical'), t('decision'), t('failures'), t('notes'), t('correctionOf'), t('correctionReason')],
      ...r.samples.map(x => [L.shortId(x.id), fmtDT(x.t), t('shift_' + L.shiftOf(x.t).period), x.crew, lineName(x.lineId), prodName(x.productId), x.operator,
        ...P.map(p => x.values && x.values[p] !== undefined ? x.values[p] : ''),
        x.physical ? (Object.values(x.physical).includes('abn') ? t('abnormal') + ': ' + Object.keys(x.physical).filter(k => x.physical[k] === 'abn').map(k => t('ph_' + k)).join(', ') : t('normal')) : '',
        decLabel(x.decision), x.failures.map(f => (f.value === 'abn' ? t('ph_' + f.param) : paramLabel(f.param, product(x.productId)) + '=' + f.value) + ' (' + decLabel(f.decision) + ')').join('; '),
        x.notes || '', x.correctsId || '', x.correctionReason || ''])]);
    add(t('x_alerts'), [[t('dateTime'), t('line'), t('product'), t('crew'), t('decision'), t('failures')],
      ...r.alerts.map(x => [fmtDT(x.t), lineName(x.lineId), prodName(x.productId), x.crew, decLabel(x.decision), x.failures.map(f => anyLabel(f.param, product(x.productId)) + '=' + (f.value === 'abn' ? t('abnormal') : f.value)).join('; ')])]);
    add(t('x_holds'), [[t('line'), t('product'), t('openedAt'), t('closedAt'), t('durationMin'), t('status'), t('reasons'), t('actions')],
      ...r.holds.map(h => [lineName(h.lineId), holdProds(h), fmtDT(h.openedAt), h.closedAt ? fmtDT(h.closedAt) : '', h.durationMin, t('hs_' + h.status),
        [...new Set(h.reasons)].map(r => anyLabel(r, product(h.productId))).join(', '), (h.actions || []).map(a => fmtDT(a.at) + ' ' + a.by + ': ' + a.text).join(' | ')])]);
    const lim = [[t('product'), t('parameter'), t('limits'), t('frequency'), t('source')]];
    products().forEach(p => L.PARAMS.forEach(k => { const m = p.limits[k]; if (m && (L.hasLimits(m) || m.freq !== 'optional')) lim.push([prodName(p.id), paramLabel(k, p), limitText(m), t('fr_' + m.freq), srcShow(m.src)]); }));
    add(t('x_limits'), lim);
    const ch = S.limitChanges.filter(c => c.t >= r.start && c.t < r.end);
    add(t('x_limitChanges'), [[t('dateTime'), t('supervisor'), t('product'), t('parameter'), t('field'), t('oldValue'), t('newValue'), t('reason')],
      ...ch.map(c => [fmtDT(c.t), c.by, prodName(c.productId), anyLabel(c.param, product(c.productId)), c.field, c.old === null ? '' : c.old, c.new === null ? '' : c.new, c.reason])]);
    return wb;
  }
  // v2.15.0 (Zhax, 16-11-2026): escolher o relatório; enviar = menu de partilha do telemóvel + cópia no Dropbox
  const REP_TYPES = ['prod', 'qc', 'maint', 'fssc'];   // v2.18.0 (Zhax, 26-11-2026): sem «Diário completo»
  const repType = () => REP_TYPES.indexOf(S.repType) >= 0 ? S.repType : 'prod';
  function maintSheets(wb, day, per) {
    const XL = window.XLSX, add = (n, rows) => XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), n.slice(0, 31)), mt = MU.t;
    const E = window.Maint.effective(MU.entries()).filter(e => e.prodDay === day && (!per || e.period === per)).sort((a, b) => a.t - b.t);
    const of = k => E.filter(e => e.kind === k), when = e => fmtDT(e.t), sh = e => t('shift_' + e.period);
    add(mt('tasks'), [[t('dateTime'), t('shift'), mt('tasks'), mt('notes'), mt('by')], ...of('shift').map(e => [when(e), sh(e), (e.tasks || []).map(x => mt('tk_' + x.type) + (x.description ? ': ' + x.description : '')).join(' | ') || e.technicians || '', e.notes || '', e.by])]);
    add(mt('t_stops'), [[t('dateTime'), t('shift'), mt('category'), mt('code'), t('line'), mt('equipment'), 'min', t('description'), mt('stopAction'), mt('by')],
      ...of('stop').map(e => [when(e), sh(e), mt('c_' + e.category), e.code || '', e.lineId || '', e.equipment || '', e.durationMin == null ? '' : e.durationMin, e.description || '', e.action || '', e.by])]);
    add(mt('t_work'), [[t('dateTime'), t('shift'), mt('workType'), t('line'), mt('equipment'), 'min', t('description'), mt('parts'), mt('doneBy'), mt('by')],
      ...of('work').map(e => [when(e), sh(e), mt('w_' + e.workType), e.lineId || '', e.equipment || '', e.durationMin == null ? '' : e.durationMin, e.description || '', (e.parts || []).map(p => p.item + ' ' + p.qty + ' ' + mt('u_' + p.unit)).join('; '), e.doneBy || '', e.by])]);
    add(mt('t_pm'), [[t('dateTime'), t('shift'), mt('equipment'), mt('task'), t('status'), mt('note'), mt('by')],
      ...E.filter(e => e.kind === 'pmJob' || e.kind === 'pmUpdate').map(e => [when(e), sh(e), e.equipment || '', e.task || '', e.kind === 'pmJob' ? mt('ps_planned') : (e.status || ''), e.note || '', e.by])]);
    add(mt('t_cons'), [[t('dateTime'), t('shift'), mt('item'), mt('dims'), mt('qty'), mt('unit'), t('line'), mt('purpose'), mt('by')],
      ...of('consumable').map(e => [when(e), sh(e), e.item, e.dims || '', e.qty, mt('u_' + e.unit), e.lineId || '', e.purpose || '', e.by])]);
    add(mt('t_notes'), [[t('dateTime'), t('shift'), t('description'), mt('by')], ...of('note').map(e => [when(e), sh(e), e.text || '', e.by])]);
  }
  async function fsscSheets(wb, day) {
    const XL = window.XLSX, add = (n, rows) => XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), n.slice(0, 31));
    const F = window.Fssc, REQS = (window.FsscReqs || {}).REQS || [], E = (await DB.all('fssc')) || [], month = day.slice(0, 7), today = L.prodDay(Date.now());
    const G = F.grades(E, month), sc = F.score(REQS, 'mill', G), ms = F.monthState(E, month), en = S.lang === 'en';
    add(t('rt_fssc'), [[t('rt_fssc') + ' — ' + month], [t('fs_score'), sc.score == null ? '' : sc.score + ' %'], [t('fs_graded'), sc.graded + '/' + sc.applicable],
      [t('fs_closed'), ms.closed ? t('yes') : t('no')], ...['C', 'MI', 'MA', 'CR', 'NA'].map(k => [t('fs_g_' + k), sc.counts[k]])]);
    add(t('fs_reqs'), [[t('fs_ref'), t('fs_req'), t('fs_grade'), t('fs_evidence'), t('fs_action'), t('fs_due')], ...F.applicable(REQS, 'mill').map(r => { const g = G[r.id]; return [r.ref, en ? r.en : r.pt, g ? t('fs_g_' + g.grade) : '', g ? g.evidence || '' : '', g ? g.action || '' : '', g ? g.due || '' : '']; })]);
    add(t('fs_actions'), [[t('fs_month'), t('fs_ref'), t('fs_grade'), t('fs_action'), t('fs_due'), t('status')], ...F.actions(E, today).map(a => [a.grade.month, a.grade.reqId, t('fs_g_' + a.grade.grade), a.grade.action || '', a.grade.due || '', a.done ? t('fs_done') : a.overdue ? t('fs_late') : t('fs_open')])]);
    add(t('fs_complaints'), [['ID', t('fs_received'), t('product'), t('description'), t('status')], ...F.complaints(E, today).filter(c => String(c.complaint.received || '').slice(0, 7) === month || c.open).map(c => [c.id, c.complaint.received || '', c.complaint.product || '', c.complaint.description || '', c.open ? t('fs_open') : t('fs_done')])]);
    const tr = F.trainings(E, today).filter(x => String(x.training.date || '').slice(0, 7) === month);
    add(t('fs_training'), [[t('date'), t('fs_topic'), t('status'), t('fs_present'), '%'], ...tr.map(x => [x.training.date, x.training.topic || '', t('fs_tr_' + x.state), x.present == null ? '' : x.present, x.attendancePct == null ? '' : x.attendancePct])]);
  }
  async function repFile() {
    const day = S.repDay || L.prodDay(Date.now() - 24 * 3600000), ty = repType();
    const r = L.shiftReport(L.dayReport(day, S.samples, S.holds, S.cfg), S.repShift);
    const XL = window.XLSX;
    let wb;
    if (ty === 'qc') wb = buildWorkbook(r); else wb = XL.utils.book_new();
    if (ty === 'prod') prodSheets(wb, r, day);
    if (ty === 'maint') maintSheets(wb, day, S.repShift);
    if (ty === 'fssc') await fsscSheets(wb, day);
    const sh = S.repShift && ty !== 'fssc' ? '_' + (S.lang === 'en' ? (S.repShift === 'D' ? 'Day' : 'Night') : (S.repShift === 'D' ? 'Dia' : 'Noite')) : '';
    const name = (ty === 'fssc' ? day.slice(0, 7) : day) + sh + '_' + t('rf_' + ty).replace(/\s+/g, '-') + '_' + (S.lang === 'en' ? 'Mill-' : 'Moagem-') + S.cfg.millType + '.xlsx';
    return { wb, name, day };
  }
  async function genExcel() {
    const { wb, name, day } = await repFile();
    window.XLSX.writeFile(wb, name);
    await DB.add('reports', { day, t: Date.now() }); await reloadData(); render();
  }
  async function sendExcel() {
    const { wb, name, day } = await repFile();
    const buf = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    // cópia no Dropbox (se ligado em Definições)
    const up = (async () => {
      try {
        const c = window.DropboxConfig, tok = c && window.DropboxUpload ? await PU.dropboxToken() : null;
        if (!tok) return 'off';
        const req = window.DropboxUpload.buildUploadRequest({ accessToken: tok, path: (c.reportsDir || '/reports') + '/' + name, content: buf });
        const res = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body });
        return res.ok ? 'ok' : 'fail';
      } catch (e) { console.warn('report upload', e); return 'fail'; }
    })();
    let shared = false;
    try {
      const file = new File([buf], name, { type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); shared = true; }
    } catch (e) { if (e && e.name === 'AbortError') shared = true; else console.warn('share', e); }
    if (!shared) window.XLSX.writeFile(wb, name);
    const u = await up;
    toast(t(u === 'ok' ? 'repDbOk' : u === 'off' ? 'repDbOff' : 'repDbFail'));
    await DB.add('reports', { day, t: Date.now() }); await reloadData(); render();
  }
  function prodSheets(wb, r, day) {
    const bk = window.DayBook.summary(bookData(), [r.start, r.end]), XL = window.XLSX, add = (n, rows) => XL.utils.book_append_sheet(wb, XL.utils.aoa_to_sheet(rows), n.slice(0, 31));
    add(t('rp_prod'), [[t('shift'), 'B1 (kg)', 'Fuba 1 (kg)', 'Fuba 2 (kg)', t('scale_germ') + ' (kg)', t('scale_zf') + ' (kg)', t('scale_clean') + ' (kg)', t('scale_screenings') + ' (kg)', t('srExtraction') + ' (%)', t('targetT') + ' (kg)', t('targetAchieved') + ' (%)'],
      ...bk.prod.filter(p => !S.repShift || p.period === S.repShift).map(p => [t('shift_' + p.period), p.b1, p.flour1, p.flour2, p.germ, p.zf, p.clean, p.screenings, p.extraction, p.target, p.pct])]);
    add(t('rp_grain'), [[t('dateTime'), t('dirtyBin'), t('silo'), 'kg', t('rcSource')], ...bk.items.filter(x => x.kind === 'transfer').map(x => [fmtDT(x.t), x.rec.binId, (x.rec.parts || []).map(p => p.silo).join(', '), x.rec.kg, x.rec.source === 'grain-mgt' ? (S.lang === 'en' ? 'Grain Silos' : 'Silo Cereais') : (S.lang === 'en' ? 'Maize Mill' : 'Moagem de Milho')])]);
    add(t('rp_products'), [[t('dateTime'), t('bin'), t('product'), t('type'), 'kg', t('outDest')], ...bk.items.filter(x => x.cat === 'products').map(x => [fmtDT(x.t), x.rec.binId, prodName(x.rec.productId), x.rec.type, x.rec.kg == null ? '' : x.rec.kg, x.rec.dest ? t('dest_' + x.rec.dest) : ''])]);
    add(t('rp_stops'), [[t('downtimeCode'), 'Tier', 'min', t('rcSource')], ...bk.stops.list.map(x => [x.code || '', x.tier || '', x.min == null ? '' : x.min, x.src])]);
    add(t('rp_safety'), [[t('dateTime'), t('sfType'), t('description'), t('sfInjured'), t('actionTaken'), t('reportedBy')], ...bk.safety.list.map(x => [fmtDT(x.t), t('sf_' + x.sType), x.description, x.injured || '', x.action || '', x.by])]);
    add(t('rp_acts'), [[t('dateTime'), t('activityType'), t('floor'), 'kg', t('description'), t('doneBy')], ...bk.acts.list.map(a => [fmtDT(a.t), t('at_' + a.type), a.floor || '', a.qtyKg == null ? '' : a.qtyKg, a.description || '', a.by])]);
    add(t('rp_all'), [[t('dateTime'), t('rcCategory'), t('description')], ...bk.items.map(x => [fmtDT(x.t), t('rc_' + x.cat), x.cat === 'qc' ? prodName(x.rec.productId) + ' · ' + decLabel(x.rec.decision) : bookText(x)])]);
  }

  // ----- Definições -----
  function viewSettings() {
    return `<section class="card"><h2>${esc(t('nav_settings'))}</h2>
      <label class="fld">${esc(t('language'))}<select id="langSel"><option value="pt" ${S.lang === 'pt' ? 'selected' : ''}>Português</option><option value="en" ${S.lang === 'en' ? 'selected' : ''}>English</option></select></label>
      <label class="fld">${esc(t('millType'))}<select id="millSel">${L.MILL_TYPES.map(m => `<option value="${m}" ${S.cfg.millType === m ? 'selected' : ''}>${esc(t('mill_' + m))}${S.cfg.products[m] && S.cfg.products[m].length ? '' : ' — ' + esc(t('notConfiguredShort'))}</option>`).join('')}</select></label>
      <label class="fld">${esc(t('pin'))} (${esc(t('millType'))})<input type="password" autocomplete="off" maxlength="4" id="millPin" style="max-width:110px"></label>
      </section>
      <section class="card"><h3>${esc(t('rollSet'))}</h3>
        <button class="btn" data-nav="maint" data-mact="tab" data-v="rollset">${esc(t('rollSet'))}</button></section>
      ${pinSection()}
      
      <section class="card"><h3>${esc(t('qualityLimits'))}</h3>
        <button class="btn" id="openLimits">${esc(t('editLimits'))}</button></section>
      <section class="card"><h3>${esc(t('limMasterTitle'))}</h3>
        <p class="sub"><b>${esc(S.cfg.limitsVersion ? t('limMasterVersion', { v: S.cfg.limitsVersion }) : t('limMasterNone'))}</b></p>
        <label class="fld">${esc(t('pin'))}<input type="password" maxlength="4" id="limMasterPin"></label>
        <button class="btn" id="exportLim">${esc(t('limMasterExport'))}</button>
        <label class="btn ghost">${esc(t('limMasterImport'))}<input type="file" id="importLim" accept="application/json" hidden></label></section>
      ${PU.settingsCard()}
      <section class="card"><h3>${esc(t('lines'))}</h3>
        ${S.cfg.lines.map(l => `<label class="fld">${esc(l.id)}<input data-linename="${esc(l.id)}" value="${esc(l.name)}"></label>`).join('')}
        <label class="fld">${esc(t('graceMin'))}<input inputmode="numeric" id="graceMin" value="${esc(S.cfg.graceMin)}"></label>
        <label class="fld">${esc(t('pin'))}<input type="password" maxlength="4" id="linesPin"></label>
        <button class="btn" id="saveLines">${esc(t('save'))}</button></section>
      <section class="card"><h3>${esc(t('alerts'))}</h3>
        <p class="sub">${esc(t('notifStatus'))}: <b>${esc('Notification' in window ? Notification.permission : t('unsupported'))}</b></p>
        <button class="btn" id="askNotif">${esc(t('enableNotif'))}</button> <button class="btn ghost" id="testAlert">${esc(t('testAlert'))}</button></section>
      <section class="card"><h3>${esc(t('backup'))}</h3>
        <button class="btn" id="exportBk">${esc(t('exportBackup'))}</button>
        <label class="btn ghost">${esc(t('importBackup'))}<input type="file" id="importBk" accept="application/json" hidden></label></section>
      <section class="card"><p class="sub">v${esc(L.VERSION)}</p></section>`;   // Zhax 22-12-2026: só o número da versão
  }
  function viewLimits() {
    const pid = S.limitsProduct || products()[0].id;
    const prod = product(pid);
    if (!S.limitsDraft || S.limitsDraft.pid !== pid) S.limitsDraft = { pid, lim: JSON.parse(JSON.stringify(prod.limits)) };
    const D = S.limitsDraft.lim;
    const show = L.PARAMS.filter(p => !((p === 'granA' || p === 'granB') && !(prod.limits[p] && prod.limits[p].sieve)));
    return `<section class="card"><h2>${esc(t('qualityLimits'))}</h2>
      <label class="fld">${esc(t('product'))}<select id="limProd">${products().map(p => `<option value="${esc(p.id)}" ${p.id === pid ? 'selected' : ''}>${esc(prodName(p.id))}</option>`).join('')}</select></label>
      </section>
      ${show.map(p => { const m = D[p] || {}; return `<details class="card lim-ed" ${L.hasLimits(prod.limits[p]) ? 'open' : ''}><summary><b>${esc(paramLabel(p, prod))}</b> <small>${esc(L.UNITS[p])} · ${esc(limitText(prod.limits[p]))}</small></summary>
        <p class="sub">${esc(t('now'))}: ${esc(limitText(prod.limits[p]))}${srcShow(prod.limits[p].src) ? ' · ' + esc(srcShow(prod.limits[p].src)) : ''}</p>
        <div class="grid3">
          <label class="fld">${esc(t('min'))}<span class="row"><select data-lim="${p}|loOp" aria-label="${esc(t('min'))}"><option value="ge" ${m.loOp !== 'gt' ? 'selected' : ''}>≥</option><option value="gt" ${m.loOp === 'gt' ? 'selected' : ''}>&gt;</option></select><input inputmode="decimal" data-lim="${p}|lo" value="${esc(fmtNum(m.lo))}"></span></label>
          <label class="fld">${esc(t('ifBelow'))}<select data-lim="${p}|loAct"><option value="warn" ${m.loAct !== 'reject' ? 'selected' : ''}>${esc(t('dec_warn'))}</option><option value="reject" ${m.loAct === 'reject' ? 'selected' : ''}>${esc(t('dec_reject'))}</option></select></label>
          <label class="fld">${esc(t('warnBelowLbl'))}<input inputmode="decimal" data-lim="${p}|warnLo" value="${esc(fmtNum(m.warnLo))}"></label>
          <label class="fld">${esc(t('max'))}<span class="row"><select data-lim="${p}|hiOp" aria-label="${esc(t('max'))}"><option value="le" ${m.hiOp !== 'lt' ? 'selected' : ''}>≤</option><option value="lt" ${m.hiOp === 'lt' ? 'selected' : ''}>&lt;</option></select><input inputmode="decimal" data-lim="${p}|hi" value="${esc(fmtNum(m.hi))}"></span></label>
          <label class="fld">${esc(t('ifAbove'))}<select data-lim="${p}|hiAct"><option value="reject" ${m.hiAct !== 'warn' ? 'selected' : ''}>${esc(t('dec_reject'))}</option><option value="warn" ${m.hiAct === 'warn' ? 'selected' : ''}>${esc(t('dec_warn'))}</option></select></label>
          <label class="fld">${esc(t('warnAboveLbl'))}<input inputmode="decimal" data-lim="${p}|warnHi" value="${esc(fmtNum(m.warnHi))}"></label>
          <label class="fld">${esc(t('frequency'))}<select data-lim="${p}|freq">${L.FREQS.map(fr => `<option value="${fr}" ${m.freq === fr ? 'selected' : ''}>${esc(t('fr_' + fr))}</option>`).join('')}</select></label>
        </div></details>`; }).join('')}
      <section class="card">
        <label class="fld req">${esc(t('reason'))}<input id="limReason"></label>
        <label class="fld req">${esc(t('pin'))}<input type="password" maxlength="4" id="limPin"></label>
        <button class="btn primary big" id="saveLimits">${esc(t('saveLimits'))}</button>
        <button class="btn ghost" data-nav="settings">${esc(t('cancel'))}</button></section>`;
  }
  // ----- mestre partilhado de limites: exportar / importar (PIN de supervisor) -----
  async function exportLimitsMaster() {
    const r = await checkPin($('#limMasterPin').value);
    if (!r.ok) return toast(pinMsg(r));
    if (!S.cfg.limitsVersion) { S.cfg = Object.assign({}, S.cfg, { limitsVersion: new Date().toISOString() }); await DB.setConfig('cfg', S.cfg); }
    const m = L.limitsMasterFile(S.cfg, S.cfg.limitsVersion, new Date().toISOString());
    const url = URL.createObjectURL(new Blob([JSON.stringify(m, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'limites-mestre-' + S.cfg.limitsVersion.replace(/[:.]/g, '-') + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast(t('limMasterExported'));
  }
  async function importLimitsMaster(file) {
    if (!file) return;
    const r = await checkPin($('#limMasterPin').value);
    if (!r.ok) return toast(pinMsg(r));
    let m, res;
    try { m = JSON.parse(await file.text()); res = L.applyLimitsMaster(S.cfg, m); }
    catch (e) { return toast(t('limMasterBad')); }
    if (res.status === 'older') return toast(t('limMasterOlder'));
    if (res.status === 'same') return toast(t('limMasterSame'));
    if (!confirm(t('limMasterConfirm', { v: m.version, n: res.changes.length }))) return;
    const now = Date.now(), by = S.operator || 'mestre', reason = t('limMasterReason', { v: m.version });
    for (const c of res.changes) await DB.add('limitChanges', Object.assign({ t: now, by: by, reason: reason }, c));
    await DB.setConfig('cfg', res.cfg); S.cfg = res.cfg; S.limitsDraft = null; await reloadData();
    toast(t('limMasterApplied', { v: m.version, n: res.changes.length })); render();
  }
  async function saveLimits() {
    const pid = S.limitsDraft.pid, prod = product(pid);
    const reason = $('#limReason').value.trim();
    if (!reason) return toast(t('needByReason'));
    const wl = await who($('#limPin').value, TOP_ROLES); if (wl.err) return toast(wl.err); const by = wl.title;
    const newLim = JSON.parse(JSON.stringify(prod.limits));
    const errs = [];
    document.querySelectorAll('[data-lim]').forEach(el => {
      const [p, f] = el.dataset.lim.split('|');
      if (f === 'loAct' || f === 'hiAct' || f === 'freq' || f === 'loOp' || f === 'hiOp') { newLim[p][f] = el.value; return; }
      const n = L.num(el.value);
      if (n !== null && isNaN(n)) { errs.push(p); el.classList.add('bad'); return; }
      newLim[p][f] = n;
      if (f === 'lo' && n !== null && !newLim[p].loOp) newLim[p].loOp = 'ge';
      if (f === 'hi' && n !== null && !newLim[p].hiOp) newLim[p].hiOp = 'le';
    });
    L.PARAMS.forEach(p => { const e = L.validateLimit(newLim[p]); if (e.length) errs.push(p + ' (' + e.join(', ') + ')'); });
    if (errs.length) return toast(t('limitErrors') + ': ' + errs.map(e => e.replace(/^(\w+)/, m => t('p_' + m))).join('; '));
    const changes = [];
    L.PARAMS.forEach(p => L.limitDiff(prod.limits[p], newLim[p]).forEach(d => changes.push({ productId: pid, param: p, field: d.field, old: d.old, new: d.new })));
    if (!changes.length) return toast(t('noChanges'));
    const r = await checkPin($('#limPin').value);
    if (!r.ok) return toast(pinMsg(r));
    const now = Date.now();
    L.PARAMS.forEach(p => { if (L.limitDiff(prod.limits[p], newLim[p]).length) newLim[p].src = t('changedBy', { by, d: fmtDT(now).slice(0, 10) }); });
    const cfg = JSON.parse(JSON.stringify(S.cfg));
    cfg.products[cfg.millType].find(p => p.id === pid).limits = newLim;
    cfg.limitsVersion = new Date().toISOString();                  // nova versão dos limites (ordenável)
    for (const c of changes) await DB.add('limitChanges', Object.assign({ t: now, by, reason }, c));
    await DB.setConfig('cfg', cfg); S.cfg = cfg; S.limitsDraft = null; await reloadData();
    toast(t('limitsSaved', { n: changes.length })); S.view = 'settings'; render();
  }

  // ---------- modal ----------
  function modal() {
    if (S.modal.type === 'alert') {
      const s = S.samples.find(x => x.id === S.modal.sampleId); if (!s) return '';
      const prod = product(s.productId);
      return `<div class="overlay"><div class="modal ${decCls(s.decision)}-border">
        <h2 class="${decCls(s.decision)} pad">${esc(decLabel(s.decision).toUpperCase())}</h2>
        <p><b>${esc(lineName(s.lineId))}</b> · ${esc(prodName(s.productId))} · ${esc(fmtTime(s.t))}</p>
        ${s.failures.map(f => `<div>• ${esc(f.value === 'abn' ? t('ph_' + f.param) + ': ' + t('abnormal') : paramLabel(f.param, prod) + ': ' + fmtNum(f.value))} — ${esc(decLabel(f.decision))}${f.value !== 'abn' ? ' <small>(' + esc(limitText(prod.limits[f.param])) + ')</small>' : ''}</div>`).join('')}
        <p class="${s.decision === 'reject' ? 'txt-reject' : ''}"><b>${esc(s.decision === 'reject' ? t('holdMsg') : t('warnMsg'))}</b></p>
        ${S.modal.holdClosed ? `<p>${esc(t('holdClosed'))}</p>` : ''}
        <a class="btn primary big" target="_blank" rel="noopener" href="${esc(waLink(alertText(s)))}">${esc(t('sendWa'))}</a>
        <button class="btn ghost" id="closeModal">${esc(t('close'))}</button></div></div>`;
    }
    return '';
  }

  // ---------- eventos ----------
  document.addEventListener('click', async e => {
    if (sessionOk()) touchSession();   // 10 min sem uso → fim da sessão
    const rmb = e.target.closest('[data-fbinrm]');
    const wrm = e.target.closest('[data-wabinrm]');
    if (wrm && S.wa) { S.wa.binIds = (S.wa.binIds || []).filter(b => b !== wrm.dataset.wabinrm); render(); return; }
    if (rmb && S.form) { S.form.binIds = (S.form.binIds || []).filter(b => b !== rmb.dataset.fbinrm); render(); return; }
    const pel = e.target.closest(PU.CLICK_SEL);
    if (pel) return PU.onClick(pel);
    const rc = e.target.closest('[data-reccat]');
    if (rc) { S.recCat = rc.dataset.reccat || ''; render(); return; }
    const el = e.target.closest('[data-nav],[data-newsample],[data-wopen],[data-wsave],[data-phys],[data-haction],[data-detail],[data-correct],[data-repday],#saveSample,#waParse,#waImport,#closeModal,#genXlsx,#sendXlsx,#savePin,#openLimits,#saveLimits,#saveLines,#askNotif,#testAlert,#exportBk,#exportLim,#setUnlock,#hmLogin,#appUpdate,#hmLogout,#pinAdminOpenBtn,#pinAdminClose');
    if (!el) return;
    if (el.dataset.nav) { S.view = el.dataset.nav; S.modal = null; if (S.view === 'prodset') S.prodDraft = null; if (S.view === 'sample' && !S.form) newForm(); render(); window.scrollTo(0, 0); return; }
    if (el.dataset.repday) { S.repDay = el.dataset.repday; S.view = 'report'; render(); return; }
    if (el.dataset.newsample) { newForm(el.dataset.newsample); S.view = 'sample'; render(); window.scrollTo(0, 0); return; }
    if (el.dataset.wopen !== undefined) { S.clearKey = el.dataset.wopen || null; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    if (el.dataset.wsave) return clearWarning(el.dataset.wsave);
    if (el.dataset.phys) { S.form.physical[el.dataset.phys] = el.dataset.phys === 'colour' ? Number(el.dataset.pv) : el.dataset.pv; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    if (el.dataset.haction) return recordHoldAction(el.dataset.haction);
    if (el.dataset.correct) { e.stopPropagation(); newForm(null, el.dataset.correct); S.view = 'sample'; render(); window.scrollTo(0, 0); return; }
    if (el.dataset.detail) { if (e.target.closest('a,button')) return; const id = el.dataset.detail; S.detailId = S.detailId === id ? null : id; render(); return; }
    switch (el.id) {
      case 'saveSample': return saveSample();
      case 'waParse': waAnalyse(); render(); return;
      case 'waImport': return waImport();
      case 'closeModal': S.modal = null; render(); return;
      case 'genXlsx': return genExcel();
      case 'sendXlsx': return sendExcel();
      case 'savePin': return savePin();
      case 'setUnlock': return setUnlock();
      case 'pinAdminOpenBtn': return pinAdminOpen();
      case 'pinAdminClose': S.pinAdmin = false; render(); return;
      case 'hmLogin': return sessionLogin();
      case 'appUpdate': return appUpdate();
      case 'hmLogout': return sessionLogout();
      case 'openLimits': if (!products().length) return toast(t('notConfigured')); S.view = 'limits'; S.limitsDraft = null; render(); return;
      case 'saveLimits': return saveLimits();
      case 'saveLines': return saveLines();
      case 'askNotif': if ('Notification' in window) { await Notification.requestPermission(); render(); } else toast(t('unsupported')); return;
      case 'testAlert': beep(); if (navigator.vibrate) navigator.vibrate([300]); notify(t('appTitle'), t('testAlert'), 'test'); return;
      case 'exportBk': return exportBackup();
      case 'exportLim': return exportLimitsMaster();
    }
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (PU.onInput(el)) return;
    if (el.dataset.val && S.form) { S.form.values[el.dataset.val] = el.value; updateLive(); return; }
    if (el.id === 'waText' || el.id === 'waOp') { const w = waState(); if (el.id === 'waText') { w.text = el.value; w.rows = null; } else w.operator = el.value; return; }
    if (!S.form) return;
    if (el.id === 'f_notes') S.form.notes = el.value;
    if (el.id === 'f_reason') S.form.reason = el.value;
    if (el.id === 'f_time') S.form.time = el.value;
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (PU.onChange(el)) return;
    if (['waProd', 'waDm', 'waCm'].indexOf(el.id) >= 0) { const w = waState(); if (el.id === 'waProd') { const c = splitCombo(el.value); w.productId = c.productId; w.fubaType = c.colour; } else w[{ waDm: 'dmBin', waCm: 'cmBin' }[el.id]] = el.value; if (w.rows) waAnalyse(); render(); return; }
    if (el.id === 'waLine' || el.id === 'waDay') { const w = waState(); if (el.id === 'waLine') w.lineId = el.value; else if (el.value) w.day = el.value; if (w.rows) waAnalyse(); render(); return; }
    if (el.id === 'wabinAdd') { const w = waState(); if (el.value && w.binIds.indexOf(el.value) < 0) w.binIds.push(el.value); render(); return; }
    if (el.id === 'f_binadd') { if (el.value && S.form.binIds.indexOf(el.value) < 0) S.form.binIds.push(el.value); render(); return; }
    if (el.id === 'f_line') { S.form.lineId = el.value; const st = lineRun(el.value); if (st.productId) S.form.productId = st.productId; render(); return; }
    if (el.id === 'f_prod') { const c = splitCombo(el.value); if (c.productId) S.form.productId = c.productId; S.form.fubaType = c.colour; render(); return; }
    if (el.id === 'recDay') { S.recDay = el.value; render(); return; }
    if (el.id === 'recLine') { S.recLine = el.value; render(); return; }
    if (el.id === 'repDay') { S.repDay = el.value; render(); return; }
    if (el.id === 'repShift') { S.repShift = el.value; render(); return; }
    if (el.id === 'repType') { S.repType = el.value; render(); return; }
    if (el.id === 'limProd') { S.limitsProduct = el.value; S.limitsDraft = null; render(); return; }
    if (el.id === 'langSel') { S.lang = el.value; await DB.setConfig('lang', S.lang); render(); return; }
    if (el.id === 'millSel') { const r = await checkPin(($('#millPin') || {}).value); if (!r.ok) { toast(r.noPin ? t('pinNotSet') : pinMsg(r)); render(); return; }   // v2.18.0: Definições só com PIN
      const cfg = Object.assign({}, S.cfg, { millType: el.value }); await DB.setConfig('cfg', cfg); S.cfg = cfg; S.form = null; render(); return; }
    if (el.id === 'importBk') return importBackup(el.files[0]);
    if (el.id === 'importLim') { const f = el.files[0]; el.value = ''; return importLimitsMaster(f); }   // limpa para poder escolher o mesmo ficheiro de novo (ex.: após PIN errado)
  });

  // Zhax 14-12-2026: com PIN de Administrador definido, o quadro dos PIN só abre com esse PIN (nem os quatro de cima o vêem).
  // Sem PIN de Administrador (telemóveis já em uso) fica como antes, para ninguém ficar bloqueado; definir o do Administrador
  // pela primeira vez pede o PIN do Chief Miller (como mudar um PIN já definido).
  function pinSection() {
    if (S.rolePins.admin && !S.pinAdmin && sessSettings() && S.session.role === 'admin') S.pinAdmin = true;   // 22-12-2026: sessão do Administrador
    const adm = !!(S.rolePins.admin && S.pinAdmin);
    if (S.rolePins.admin && !S.pinAdmin) return `<section class="card"><h3>🔒 ${esc(t('pinsTitle'))}</h3>
        ${pinFld('pinAdminOpen', t('pinAdmin'))}<button class="btn primary" id="pinAdminOpenBtn">${esc(t('setOpen'))}</button></section>`;
    return `<section class="card"><h3>${esc(t('pinsTitle'))}</h3>
        <p class="sub">${esc(adm ? t('pinAdminNote') : t('pinsNote'))}</p>${S.rolePins.admin ? '' : `<p class="sub"><b>${esc(t('pinAdminFirst'))}</b></p>`}
        <div class="tablewrap"><table class="tbl"><tr><th></th><th>${esc(t('status'))}</th><th>${esc(t('newPin'))}</th></tr>${PIN_ROLES.map(k => `<tr><td>${esc(roleName(k))}</td>
          <td><span class="chip ${S.rolePins[k] ? 'd-accept' : 'd-warn'}">${esc(S.rolePins[k] ? t('pinIsSet') : t('pinNotSet'))}</span></td>
          <td><input type="password" autocomplete="off" maxlength="4" data-rpin="${k}" style="max-width:110px"></td></tr>`).join('')}</table></div>
        ${PIN_ROLES.some(k => S.rolePins[k]) && !adm ? `<label class="fld">${esc(t('pinChiefToChange'))}<input type="password" autocomplete="off" maxlength="4" id="pinChief"></label>` : ''}
        <button class="btn primary" id="savePin">${esc(t('savePin'))}</button>
        ${adm ? `<button class="btn" id="pinAdminClose">${esc(t('pinAdminClose'))}</button>` : ''}</section>`;
  }
  async function pinAdminOpen() {
    const w = await who(($('#pinAdminOpen') || {}).value, ADMIN_ROLES, null, true); if (w.err) return toast(w.err);
    S.pinAdmin = true; render();
  }
  function roleName(k) { return roleTitle(k) + (LEAD_ROLES.indexOf(k) >= 0 && S.cfgP && S.cfgP.leaders && S.cfgP.leaders[k] ? ' · ' + S.cfgP.leaders[k] : ''); }
  async function savePin() {
    const nw = [...document.querySelectorAll('[data-rpin]')].filter(el => el.value !== '').map(el => ({ role: el.dataset.rpin, pin: el.value }));
    if (!nw.length) return toast(t('noChanges'));
    if (nw.some(x => !PIN_RE.test(x.pin))) return toast(t('pinFormat'));
    // v2.18.0: um PIN por função — o mesmo PIN em duas funções daria direitos errados
    if (new Set(nw.map(x => x.pin)).size < nw.length) return toast(t('pinDup'));
    for (const x of nw) for (const k of PIN_ROLES) if (k !== x.role && !nw.some(y => y.role === k) && await pinOk(S.rolePins[k], x.pin)) return toast(t('pinDup'));
    if (S.rolePins.admin && !S.pinAdmin) return toast(t('pinAdminOnly'));   // Zhax 14-12-2026: só o Administrador
    const anySet = PIN_ROLES.some(k => S.rolePins[k]);
    if (!S.rolePins.admin && nw.some(x => S.rolePins[x.role] || (x.role === 'admin' && anySet))) {   // mudar um PIN já definido (ou o 1.º de Administrador): PIN do Chief Miller
      const r = await checkPin(($('#pinChief') || {}).value, ['chief']);
      if (!r.ok) return toast(r.noPin && !r.empty ? t('pinChiefNone') : pinMsg(r));
    }
    const rp = Object.assign({}, S.rolePins);
    for (const x of nw) rp[x.role] = await makePin(x.pin);
    await DB.setConfig('rolePins', rp); S.rolePins = rp; S.leaderPins = rp; S.pinSet = !!(rp.sup || rp.chief);
    toast(t('pinSaved')); render();
  }
  async function saveLines() {
    const r = await checkPin($('#linesPin').value);
    if (!r.ok) return toast(pinMsg(r));
    const g = L.num($('#graceMin').value);
    if (g === null || isNaN(g) || g < 0 || g > 60) return toast(t('graceInvalid'));
    const cfg = JSON.parse(JSON.stringify(S.cfg));
    cfg.lines.forEach(l => { const v = document.querySelector(`[data-linename="${l.id}"]`).value.trim(); if (v) l.name = v; });
    cfg.graceMin = g;
    await DB.setConfig('cfg', cfg); S.cfg = cfg; toast(t('saved')); render();
  }
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  async function exportBackup() {
    const o = await DB.exportAll();
    download(L.ymd(new Date()) + '_CQ-Moagem_Copia-Seguranca.json', JSON.stringify(o), 'application/json');
  }
  async function importBackup(file) {
    if (!file) return;
    let o;
    try { o = JSON.parse(await file.text()); } catch (e) { return toast(t('invalidBackup')); }
    if (!L.validBackup(o) || !window.Prod.validProdBackup(o)) return toast(t('invalidBackup'));
    if (!confirm(t('confirmImport'))) return;
    await exportBackup();                 // cópia de segurança antes de restaurar
    try { await DB.importAll(o); } catch (e) { return toast(t('invalidBackup')); }
    await load(); toast(t('imported')); render();
  }

  // v2.18.0: who / checkPin limitados às funções com direito a alterar o separador
  const whoIn = scope => (pin, roles) => who(pin, roles, scope);
  const checkIn = scope => (pin, roles) => checkPin(pin, roles, scope);

  // ---------- arranque ----------
  async function start() {
    PU = window.ProdUI({ S, t, esc, DB, L, render, toast, reloadAll: load, checkPin: checkIn('prod'), pinMsg, who: whoIn('prod'), pinFld, fmtDT, fmtTime, fmtNum, localInput, products, product, prodName, prodCombo, comboOpts, splitCombo,
      lineName, lineStatus, anyLabel, decLabel, decCls, waLink, plan: () => S.plan, maintEntries: () => (MU ? MU.entries() : []), fsscEntries: () => (FU ? FU.entries() : []) });
    // Manutenção: registos na loja 'maint'; passagens de rolos = dados mestre js/roll-passages.js (tabelas de estriagem C e D)
    const crewOf = (day, period) => L.crewOfTime(L.prodDayRange(day)[0] + (period === 'N' ? 12 : 0) * 3600000 + 60000);
    const mUid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    MU = window.MaintUI({ lang: () => S.lang, esc, toast, render,
      load: () => DB.all('maint'), add: rec => DB.add('maint', Object.assign({ uid: mUid(), deviceId: S.deviceId || null }, rec)),
      codes: () => (S.cfgP && S.cfgP.downtimeCodes) || [], codesSource: () => (S.cfgP && S.cfgP.codesSource) || null, lines: () => S.cfg.lines, passages: () => (window.RollPassages && window.RollPassages.PASSAGES) || [], rolls: true, kpiNote: true,
      shiftNow: () => { const f = shiftFieldsFor(Date.now()); return { day: f.prodDay, period: f.period }; }, crewOf,   // Zhax 18-12-2026: turno aberto manda
      operator: () => S.operator, setOperator: n => { S.operator = n; DB.setConfig('operator', n); },
      pmTasks: () => (window.PmList && window.PmList.TASKS) || [],   // lista de preventiva da Linha C (Mill C - Preventative.xlsx)
      rollDefaults: () => (window.RollPassages && window.RollPassages.DEFAULT_HOURS) || {}, rollHours: () => S.rollHours, rollHoursRefresh: refreshRollHours,
      checkPin: checkIn('maint'), pinMsg, who: whoIn('maint') });
    // Conformidade FSSC 22000: área da moagem; scores separados da Grain-Mgt (Zhax, 28-10-2026)
    FU = window.FsscUI({ lang: () => S.lang, esc, toast, render, area: 'mill', training: true,
      load: () => DB.all('fssc'), add: rec => { const f = shiftFieldsFor(Date.now()); return DB.add('fssc', Object.assign({ uid: mUid(), deviceId: S.deviceId || null, prodDay: f.prodDay, period: f.period, shift: f.prodDay + '/' + f.period, crew: f.crew }, rec)); },   // Zhax 18-12-2026: registo FSSC fica no turno aberto
      addBack: recs => { PU.joinDays(recs.map(r => r.prodDay)); return DB.batch(recs.map(r => ({ store: 'fssc', op: 'add', obj: Object.assign({}, r) }))); },
      operator: () => S.operator, pin: pin => checkPin(pin, null, 'fssc').then(r => ({ ok: !!r.ok, msg: r.ok ? '' : pinMsg(r) })),
      complaints: true, products: () => [].concat(...products().map(p => PCOLS.map(c => prodCombo(p.id, c)))) /* 22-12-2026: «Fuba Amarela 2» */, who: whoIn('fssc'), roleTitles: () => PIN_ROLES.map(roleTitle) });
    // Zhax 14-12-2026: o que se escreve fica até «Cancelar» ou gravar com sucesso (js/drafts.js)
    if (window.Drafts) { window.Drafts.init({ roots: ['#main'], view: () => S.view, render, cancelText: () => t('cancel'), skip: RO_ALLOW });
      DB.onWrite(stores => { if ([].concat(stores).some(x => x !== 'config')) window.Drafts.written(); }); }
    S.rollHours = readRollHours(); S.plan = readPlan();
    await load(); await PU.initArchive(); render();
    refreshRollHours().then(ok => { if (ok) render(); });
    refreshPlan().then(ok => { if (ok) render(); });
    setInterval(() => refreshPlan(), 3600000);
    setInterval(() => refreshRollHours().then(ok => { if (ok && S.view === 'maint') render(); }), 3600000);
    setInterval(() => { const c = $('#clock'); if (c) c.textContent = fmtTime(Date.now()); }, 15000);
    setInterval(checkOverdue, 60000);
    // Pede ao browser que não apague os dados desta app (registos e ligação ao Dropbox) quando faltar espaço
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  // Horas de marcha das linhas para os rolos: roll-hours.json que o pipeline põe em /Apps/Mill-CD/ (coluna "Hours Run" do OEE).
  // Guardado neste dispositivo para funcionar sem rede; sem ligação ao Dropbox fica a última cópia (ou nenhuma).
  const RH_KEY = 'mill-qc.rollHours.v1';
  const okHours = h => !!(h && h.kind === 'roll-hours' && h.lines && typeof h.lines === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(h.lastDay || ''));
  function readRollHours() { try { const h = JSON.parse(localStorage.getItem(RH_KEY) || 'null'); return okHours(h) ? h : null; } catch (e) { return null; } }
  async function refreshRollHours() {
    try {
      const tok = await PU.dropboxToken();
      if (!tok) return false;
      const r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST',
        headers: { Authorization: 'Bearer ' + tok, 'Dropbox-API-Arg': JSON.stringify({ path: '/roll-hours.json' }) } });
      if (!r.ok) return false;
      const h = await r.json();
      if (!okHours(h)) return false;
      S.rollHours = h;
      try { localStorage.setItem(RH_KEY, JSON.stringify(h)); } catch (e) { /* sem espaço: fica só em memória */ }
      return true;
    } catch (e) { return false; }
  }
  // v2.7.0: plano de produção (production-plan.json do pipeline: OEE THROUGHPUT, TARGET (kg)) para o login de turno
  const PLAN_KEY = 'mill-qc.plan.v1';
  const okPlan = p => !!(p && p.kind === 'production-plan' && p.days && typeof p.days === 'object');
  function readPlan() { try { const p = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null'); return okPlan(p) ? p : null; } catch (e) { return null; } }
  // Zhax 18-12-2026: botão «Actualizar» no topo — envia os registos deste telemóvel, traz os dados mais recentes da Dropbox
  // (plano, horas dos rolos, silos) e carrega a versão nova da app se houver
  let updating = false;
  async function appUpdate() {
    if (updating) return; updating = true; const b = $('#appUpdate'); if (b) b.disabled = true;
    toast(t('updRunning'));
    const res = [];
    const step = async (k, fn) => { try { const r = await fn(); res.push((r === false ? '– ' : '✓ ') + t(k)); } catch (e) { res.push('✗ ' + t(k)); } };
    let tok = null; try { tok = await PU.dropboxToken(); } catch (e) { tok = null; }
    if (!tok) { res.push('✗ ' + t(PU.dropboxLinked() ? 'updNoNet' : 'updOff')); } else {
      await step('updSend', () => PU.syncDays ? PU.syncDays(false) : null);
      await step('updPlan', () => refreshPlan());
    await step('updRolls', () => refreshRollHours());
    await step('updSilos', () => PU.refreshSilos ? PU.refreshSilos() : null); }
    let newer = null;
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (reg) await reg.update();
      const sw = await (await fetch('sw.js?u=' + Date.now(), { cache: 'no-store' })).text(), m = /moagem-cq-v([\d.]+)/.exec(sw);
      if (m && m[1] !== L.VERSION) newer = m[1];
    } catch (e) { /* sem rede: fica a versão actual */ }
    try { localStorage.setItem('fmo.prodn.lastUpdate', String(Date.now())); } catch (e) { /* */ }
    updating = false;
    if (newer) { toast(t('updNew', { v: newer })); setTimeout(() => location.reload(), 1500); return; }
    await load(); render(); toast(res.join(' · ') + ' · v' + L.VERSION);
  }
  async function refreshPlan() {
    try {
      const tok = await PU.dropboxToken();
      if (!tok) return false;
      const r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST',
        headers: { Authorization: 'Bearer ' + tok, 'Dropbox-API-Arg': JSON.stringify({ path: '/production-plan.json' }) } });
      if (!r.ok) return false;
      const p = await r.json();
      if (!okPlan(p)) return false;
      S.plan = p;
      try { localStorage.setItem(PLAN_KEY, JSON.stringify(p)); } catch (e) { /* sem espaço: fica só em memória */ }
      return true;
    } catch (e) { return false; }
  }
  window.QCApp = { S, render, reload: async () => { await load(); render(); } };
  start();
})();
