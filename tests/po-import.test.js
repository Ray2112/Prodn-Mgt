// Zhax 18-12-2026: ler uma Ordem de Compra (PDF PRIMAVERA) — dados inventados com a mesma disposição do documento
const assert = require('assert');
const P = require('../js/po-import.js');
const I = (str, x, y) => ({ str, x, y, page: 1 });
const items = [
  I('Exmo.(s) Sr.(s)', 318, 705), I('Fornecedor Teste, Lda.', 318, 692), I('Rua X', 318, 679),
  I('Ordem de Compra 202-Manutenção OC202 2030/0001', 62, 599),
  I('N.º Contrib.', 62, 577), I('Moeda', 165, 577), I('Câmbio', 266, 577), I('Data', 368, 577),
  I('123', 62, 565), I('AKZ', 165, 565), I('1.0000', 268, 565), I('02/01/2030', 368, 566),
  I('Desc.', 62, 547), I('N.º Doc. Externo', 368, 547), I('0,00', 64, 534), I('FMO_TESTE_1', 368, 534),
  I('Artigo', 62, 518), I('Descrição', 128, 518), I('Qtd.', 285, 518), I('Un.', 302, 518), I('Dt. Entrega', 332, 518), I('Pr. Unitário', 397, 518), I('Centro Custo', 446, 518), I('Desc.', 494, 518), I('Total Líquido', 532, 518),
  I('A100', 62, 504), I('Rolamento 6205', 128, 504), I('4,00', 280, 504), I('UN', 302, 504), I('05/01/2030', 320, 504), I('1 000,0000', 391, 504), I('99', 449, 504), I('0,00', 495, 504), I('4 000,00', 534, 504),
  I('2RS', 128, 493), I('REF 1', 128, 458),
  I('B200', 62, 440), I('Correia A-50', 128, 440), I('2,50', 280, 440), I('M', 302, 440), I('06/01/2030', 320, 440), I('10,5000', 391, 440), I('99', 449, 440), I('0,00', 495, 440), I('26,25', 534, 440),
  I('Este documento não serve de fatura', 62, 246), I('Total ( AKZ )', 386, 77), I('4 589,93', 515, 77)
];
const r = P.parsePO(items);
assert.strictEqual(r.poNo, '202-Manutenção OC202 2030/0001');
assert.strictEqual(r.date, '2030-01-02');
assert.strictEqual(r.supplier, 'Fornecedor Teste, Lda.');
assert.strictEqual(r.extDoc, 'FMO_TESTE_1');
assert.strictEqual(r.currency, 'AKZ');
assert.strictEqual(r.total, 4589.93);
assert.strictEqual(r.lines.length, 2);
assert.deepStrictEqual([r.lines[0].article, r.lines[0].description, r.lines[0].qty, r.lines[0].unit, r.lines[0].delivery, r.lines[0].unitPrice, r.lines[0].total], ['A100', 'Rolamento 6205 2RS', 4, 'UN', '2030-01-05', 1000, 4000]);
assert.deepStrictEqual(r.lines[0].refs, ['REF 1']);
assert.deepStrictEqual([r.lines[1].article, r.lines[1].qty, r.lines[1].unit, r.lines[1].total], ['B200', 2.5, 'M', 26.25]);
assert.deepStrictEqual(r.warnings, []);
assert.deepStrictEqual(P.parsePO([I('nada', 1, 1)]).warnings, ['noTable']);
console.log('po-import: ok');

{ // Zhax 23-12-2026: folha de Excel → linhas (dados sintéticos)
  const P = require('../js/po-import.js');
  const r = P.parseSheet([['Lista'], ['Código', 'Descrição', 'Dimensões', 'Qtd', 'Un.', 'Preço unit.', 'Total'], ['A1', 'Rolamento 6205', '25x52', 4, 'un', '1.200,50', 4802], ['', 'Correia B60', '', '', 'un', '', ''], ['', 'Total', '', '', '', '', 4802]]);
  require('assert').deepStrictEqual(r.lines.map(l => [l.article, l.description, l.dims, l.qty, l.unitPrice]), [['A1', 'Rolamento 6205', '25x52', 4, 1200.5], ['', 'Correia B60', '', null, null]]);
  require('assert').strictEqual(r.total, 4802);
  console.log('Excel de compras (23-12-2026): OK');
}
