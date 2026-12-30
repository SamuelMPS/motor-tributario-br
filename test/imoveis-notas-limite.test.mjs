// Notas de limite de imóveis/locação (Atos Conjuntos RFB/CGIBS nº 11, 13,
// 20, 21 e 25/2026): só declaração, sem cálculo novo. Trava a presença das
// notas no resultado de cada caminho e confere que os números não mudaram.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateRealEstateReform } from '../src/engines.mjs';
import { loadCatalogs } from '../src/catalogs.mjs';
import { loadBases } from '../src/bases.mjs';

const rtc = loadCatalogs().rtcTables;
const bases = loadBases();
const obs = (r) => r.observacoesLegais.join('\n');

test('venda: nota dos Atos 11/20/21 e IPCA do Ato 13 acompanha o resultado', () => {
  const r = calculateRealEstateReform(
    { operationType: 'VENDA', propertyType: 'RESIDENCIAL_NOVO', valorOperacao: 450000, redutorAjuste: 150000, ano: 2033 }, rtc);
  // 450.000 − 150.000 (redutor informado) − 100.000 (redutor social) = 200.000
  assert.equal(r.baseLiquida, 200000);
  assert.match(obs(r), /valor da operação informado/);
  assert.match(obs(r), /redutor de ajuste, ele é o informado/);
  assert.match(obs(r), /não apura o valor de mercado.*Ato Conjunto RFB\/CGIBS nº 11\/2026/);
  assert.match(obs(r), /não aloca créditos por empreendimento\/CIB-Obra nem veda o crédito das contrapartidas.*nº 20\/2026/);
  assert.match(obs(r), /não recalcula o redutor que usou valor estimado.*nº 21\/2026/);
  assert.match(obs(r), /R\$ 100 mil \/ R\$ 30 mil \/ R\$ 600 são os valores originais da LC 214\/2025.*IPCA \(Ato Conjunto RFB\/CGIBS nº 13\/2026\); nenhuma correção confirmada foi aplicada/);
});

test('locação: nota do Ato 25 com as faixas acompanha geral, optante 463 e PF', () => {
  const geral = calculateRealEstateReform(
    { operationType: 'LOCACAO', isResidentialRental: true, valorOperacao: 3000, ano: 2033 }, rtc);
  assert.equal(geral.baseLiquida, 2400); // 3.000 − 600, sem número novo
  const optante = calculateRealEstateReform(
    { operationType: 'LOCACAO', valorOperacao: 10000, ano: 2027, mes: 3, opcaoLocacaoImovel2027: true }, rtc);
  assert.equal(optante.ibsCbsLiquido, 365); // 10.000 × 3,65% (Ato nº 29/2026)
  const pf = calculateRealEstateReform(
    { operationType: 'LOCACAO', taxpayerProfile: 'PF_NAO_CONTRIBUINTE', valorOperacao: 3000, ano: 2033 }, rtc);
  for (const r of [geral, optante, pf]) {
    assert.match(obs(r), /Não apura a base de locação, cessão ou arrendamento gratuito ou abaixo do valor de mercado/);
    assert.match(obs(r), /nº 25\/2026: residencial de 0,35% a 0,80%\/mês, não residencial de 0,45% a 1,00%\/mês e arrendamento\/parceria rural de 0,30% a 0,65%\/mês/);
    assert.match(obs(r), /anual = mensal × 12/);
    assert.match(obs(r), /nº 13\/2026/);
  }
});

test('RET: nota de venda também acompanha o resultado', () => {
  const r = calculateRealEstateReform(
    { operationType: 'VENDA', valorOperacao: 100000, ano: 2027, mes: 3, retOption: 'RET_4_GERAL' }, rtc);
  assert.equal(r.ibsCbsLiquido, 2080); // 100.000 × 2,08%
  assert.match(obs(r), /nº 11\/2026/);
  assert.match(obs(r), /nº 20\/2026/);
  assert.match(obs(r), /nº 21\/2026/);
});

test('avaliarPessoaFisica: limite de R$ 240 mil, Ato 25 na locação e Atos 11/20/21 na venda', () => {
  const loc = bases.avaliarPessoaFisica(
    { tipo: 'locacao', imoveis: 4, receitaAnoAnterior: 300000, residencial: true, aluguelMensal: 3000, aliquotaPadraoPercent: 28 });
  assert.equal(loc.contribuinte, true);
  assert.equal(loc.estimativa.baseTributavelMensal, 720); // (3.000 − 600) × 30%
  assert.match(loc.limiteNota, /limite de R\$ 240 mil e o redutor social de R\$ 600 são valores originais da LC 214\/2025.*nº 13\/2026.*sem correção confirmada aplicada/);
  assert.match(loc.incertezas.join('\n'), /nº 25\/2026: residencial de 0,35% a 0,80%\/mês, não residencial de 0,45% a 1,00%\/mês, arrendamento\/parceria rural de 0,30% a 0,65%\/mês/);
  assert.match(loc.estimativa.nota, /Não apura a base de locação gratuita ou abaixo de mercado do Ato Conjunto RFB\/CGIBS nº 25\/2026/);

  const venda = bases.avaliarPessoaFisica({ tipo: 'venda', imoveisVendidos: 4, imoveisConstruidosVendidos: 0 });
  assert.match(venda.nota, /redutor de ajuste \(art\. 257\), que é o informado/);
  assert.match(venda.nota, /nº 11\/2026/);
  assert.match(venda.nota, /nº 20\/2026/);
  assert.match(venda.nota, /nº 21\/2026/);
  assert.match(venda.nota, /R\$ 100 mil \/ R\$ 30 mil são valores originais da LC 214\/2025.*nº 13\/2026.*sem correção confirmada aplicada/);
});

test('README declara os mesmos limites', () => {
  const readme = fs.readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'README.md'), 'utf-8');
  for (const trecho of ['Ato nº 11/2026', 'Ato nº 13/2026', 'Ato nº 20/2026', 'Ato nº 21/2026',
    'Ato nº 25/2026: residencial de 0,35% a 0,80%/mês', 'limite de\n  receita da pessoa física de R$ 240 mil']) {
    assert.ok(readme.includes(trecho), trecho);
  }
});
