// Importação de resultados do CQ colados do WhatsApp (v2.3.0). Regras puras: não lê a base de dados.
// Formato das mensagens (grupo "Controlo de Qualidade", 24-10-2026):
//   9h / Milho Seco- / Milho Húmido-16.8% / Fuba Amarela / Humidade -13.16% / Proteínas -9.12% /
//   Cinzas-1.07% / Gorduras- 2.84% / Fibras -0.48% / Equipamento em uso: PFEUFFER e perten
// Aceita também o cabeçalho que o WhatsApp acrescenta ao copiar várias mensagens:
//   "[09:39, 24/10/2026] Abel LC: 9h"
// Nada é adivinhado: valor vazio = não medido; linha não reconhecida = assinalada; produto desconhecido = erro.
(function (root) {
  // Rótulos → parâmetro da app (sem acentos, minúsculas, singular ou plural)
  const PARAM_ALIASES = {
    humidade: 'moisture', proteina: 'protein', proteinas: 'protein', cinza: 'ash', cinzas: 'ash',
    gordura: 'fat', gorduras: 'fat', fibra: 'fibre', fibras: 'fibre', amido: 'starch'
  };
  const IGNORED_LABELS = ['temperatura'];
  const MAIZE_ALIASES = { 'milho seco': 'dry', 'milho humido': 'wet' };
  // Produto nas mensagens → id do produto na app. Até 22-12-2026 «Fuba Amarela» era sempre Fuba 2 (D11); agora a cor e o grau
  // escolhem-se no ecrã (Zhax 22-12-2026: «Fuba Amarela 1», etc.) quando a mensagem não diz o grau.
  const PRODUCT_ALIASES = {};

  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const HEADER_RE = /^\[(\d{1,2}):(\d{2}),\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\]\s*([^:]+):\s*(.*)$/;
  const HOUR_RE = /^(\d{1,2})\s*h(?:\s*(\d{2}))?$/i;
  const PAIR_RE = /^(.+?)\s*[-–—:]\s*(.*)$/;
  const VALUE_RE = /^([0-9]+(?:[.,][0-9]+)?)\s*%?$/;
  const EQUIP_RE = /^equipamento(?:s)? em uso\s*:?\s*(.*)$/i;

  // Separa o texto colado em mensagens. Cada mensagem começa numa linha de hora ("9h", "10 h", "9h30").
  function parse(text, opts) {
    const o = opts || {};
    const pAlias = Object.assign({}, PRODUCT_ALIASES, o.productAliases || {});
    const msgs = [];
    let cur = null, header = null;
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const start = (hour, minute, raw) => {
      cur = { hour, minute, header, maize: {}, samples: [], equipment: null, ignored: [], errors: [], raw: [raw] };
      header = null;
      msgs.push(cur);
    };
    lines.forEach(rawLine => {
      let line = rawLine.trim();
      if (!line) { if (cur) cur.raw.push(''); return; }
      const h = line.match(HEADER_RE);
      if (h) {
        header = { time: h[1].padStart(2, '0') + ':' + h[2], date: h[5] + '-' + h[4].padStart(2, '0') + '-' + h[3].padStart(2, '0'), sender: h[6].trim() };
        line = h[7].trim();
        if (!line) return;
      }
      const hm = line.match(HOUR_RE);
      if (hm && +hm[1] <= 23 && (!hm[2] || +hm[2] <= 59)) { start(+hm[1], hm[2] ? +hm[2] : 0, rawLine); return; }
      if (!cur) return;                                   // texto antes da primeira hora (ex.: "Abaixo vão os resultados…") é ignorado
      cur.raw.push(rawLine);
      const eq = line.match(EQUIP_RE);
      if (eq) { cur.equipment = eq[1].trim() || null; return; }
      const key = norm(line);
      // Zhax 22-12-2026: «Fuba», «Fuba Amarela», «Fuba Branca 1», «Fuba Amarela 2»… → amostra de fuba; a cor e o grau vêm da mensagem
      // quando estão lá, senão da escolha feita no ecrã (productId null = escolher). Sem «-» na linha (senão é um valor).
      const fm = /^fuba(?:\s+(amarel[ao]|branc[ao]))?(?:\s+(\d))?$/.exec(key);
      if (fm) { cur.samples.push({ productId: fm[2] ? 'fuba' + fm[2] : null, colour: fm[1] ? (/^amarel/.test(fm[1]) ? 'Amarelo' : 'Branco') : null, productLabel: line, values: {} }); return; }
      if (pAlias[key]) { cur.samples.push({ productId: pAlias[key], productLabel: line, values: {} }); return; }
      const pr = line.match(PAIR_RE);
      if (!pr) {
        if (/^fuba\b|^farinha\b|^semea\b/.test(key)) cur.errors.push({ code: 'wa_product_unknown', text: line });
        else cur.ignored.push(line);
        return;
      }
      const label = norm(pr[1]), valTxt = pr[2].trim();
      let value = null;
      if (valTxt !== '') {
        const vm = valTxt.match(VALUE_RE);
        if (!vm) { cur.errors.push({ code: 'wa_value_bad', text: line }); return; }
        value = valTxt.replace('%', '').trim();
      }
      if (MAIZE_ALIASES[label]) {
        const k = MAIZE_ALIASES[label];
        if (cur.maize[k] !== undefined && cur.maize[k] !== null && value !== null) cur.errors.push({ code: 'wa_duplicate', text: line });
        else cur.maize[k] = value;
        return;
      }
      // Zhax 22-12-2026 (mensagem real): «Temperatura» da amostra não é um parâmetro da app — fica só no texto original guardado
      if (IGNORED_LABELS.indexOf(label) >= 0) { cur.ignored.push(line); return; }
      const param = PARAM_ALIASES[label];
      if (!param) { cur.errors.push({ code: 'wa_label_unknown', text: line }); return; }
      const s = cur.samples[cur.samples.length - 1];
      if (!s) { cur.errors.push({ code: 'wa_no_product', text: line }); return; }
      if (s.values[param] !== undefined && value !== null) { cur.errors.push({ code: 'wa_duplicate', text: line }); return; }
      if (value !== null) s.values[param] = value;
    });
    msgs.forEach(m => {
      m.raw = m.raw.join('\n').trim();
      const empty = m.samples.filter(s => !Object.keys(s.values).length);
      empty.forEach(s => m.errors.push({ code: 'wa_product_empty', text: s.productLabel }));
      m.samples = m.samples.filter(s => Object.keys(s.values).length);
      if (!m.samples.length && m.maize.dry == null && m.maize.wet == null && !m.errors.length) m.errors.push({ code: 'wa_empty', text: m.raw.split('\n')[0] });
    });
    return msgs;
  }

  // Hora da mensagem → instante no dia de produção escolhido (07:00–07:00): 0h–6h pertencem à madrugada seguinte.
  function timeOf(prodDay, hour, minute) {
    const [y, mo, d] = String(prodDay).split('-').map(Number);
    const dt = new Date(y, mo - 1, d + (hour < 7 ? 1 : 0), hour, minute || 0, 0, 0);
    return dt.getTime();
  }

  // Zhax 22-12-2026: amostras de grão (milho) coladas do WhatsApp → preenchem o cartão «Amostras de grão» (a etapa e as bins
  // escolhem-se no ecrã). Rótulos assumidos (sem exemplo real): Humidade, Milho seco/húmido, Impurezas, Danificados,
  // Água (L/h), Horas na C/M, Infestação (sim/não). Usa a última mensagem com hora; linha não reconhecida = assinalada.
  const GRAIN_ALIASES = {
    humidade: 'moisture', impureza: 'impurities', impurezas: 'impurities',
    danificado: 'damaged', danificados: 'damaged', 'graos danificados': 'damaged', 'grao danificado': 'damaged',
    agua: 'waterLh', 'agua l/h': 'waterLh', 'agua (l/h)': 'waterLh', 'horas na c/m': 'hoursInCm', 'horas c/m': 'hoursInCm', horas: 'hoursInCm',
    infestacao: 'infestation'
  };
  // stage: «Milho seco» = humidade da etapa D/M → C/M, «Milho húmido» = da etapa C/M → B1 (Zhax 22-12-2026); a parte da fuba é ignorada.
  function parseGrain(text, stage) {
    const out = { hour: null, minute: null, values: {}, errors: [] };
    let inFuba = false;
    String(text || '').replace(/\r/g, '').split('\n').forEach(rawLine => {
      let line = rawLine.trim(); if (!line) return;
      if (/^fuba\b/.test(norm(line)) && !PAIR_RE.test(line)) { inFuba = true; return; }
      if (EQUIP_RE.test(line)) return;
      const h = line.match(HEADER_RE); if (h) { line = h[7].trim(); if (!line) return; }
      const hm = line.match(HOUR_RE);
      if (hm && +hm[1] <= 23 && (!hm[2] || +hm[2] <= 59)) { out.hour = +hm[1]; out.minute = hm[2] ? +hm[2] : 0; out.values = {}; out.errors = []; inFuba = false; return; }
      if (inFuba) return;
      const pr = line.match(PAIR_RE); if (!pr) return;          // títulos (ex.: «Milho», «Silo 3») são ignorados
      const lab = norm(pr[1]);
      if (MAIZE_ALIASES[lab]) { if ((MAIZE_ALIASES[lab] === 'wet') === (stage === 'cm_b1') && pr[2].trim()) out.values.moisture = pr[2].replace('%', '').trim(); return; }
      if (IGNORED_LABELS.indexOf(lab) >= 0) return;
      const k = GRAIN_ALIASES[lab], v = pr[2].trim();
      if (!k) { out.errors.push({ code: 'wa_label_unknown', text: line }); return; }
      if (!v) return;
      if (k === 'infestation') { const y = norm(v); if (/^(sim|yes|s)$/.test(y)) out.values[k] = 'yes'; else if (/^(nao|no|n)$/.test(y)) out.values[k] = 'no'; else out.errors.push({ code: 'wa_value_bad', text: line }); return; }
      if (!VALUE_RE.test(v.replace(/\s*l\/h$/i, ''))) { out.errors.push({ code: 'wa_value_bad', text: line }); return; }
      if (out.values[k] !== undefined) { out.errors.push({ code: 'wa_duplicate', text: line }); return; }
      out.values[k] = v.replace(/\s*l\/h$/i, '').replace('%', '').trim();
    });
    return out;
  }

  const api = { PARAM_ALIASES, MAIZE_ALIASES, PRODUCT_ALIASES, GRAIN_ALIASES, parse, parseGrain, timeOf, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WaImport = api;
})(typeof window !== 'undefined' ? window : this);
