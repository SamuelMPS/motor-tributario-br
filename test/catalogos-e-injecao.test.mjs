// Catálogos mínimos + correlação LC 116 x NBS opcional/injetável.
// A fixture abaixo é SINTÉTICA (inventada para o teste, não é dado do
// Anexo VIII): ela só prova o mecanismo de injeção, quarentena e
// confirmação. Nenhum dado derivado CC BY-ND acompanha este repositório.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalogs } from '../src/catalogs.mjs';
import { calculateTransition, calculateCurrentTax } from '../src/engines.mjs';
import { parseMoneyToCents, parsePercent } from '../src/money.mjs';

test('catálogos mínimos carregam sem rede e declaram a ausência da correlação', () => {
  const catalogs = loadCatalogs();
  const s = catalogs.summary();
  assert.equal(s.statesCount, 27);
  assert.equal(s.issMunicipalitiesCount, 30); // 4 municípios do ES + 26 capitais
  assert.equal(s.esMunicipalitiesCount, 30); // alias antigo
  assert.equal(s.cstsCount, 18);
  assert.equal(s.cClassTribsCount, 170);
  assert.equal(s.bases.manifestoOk, true);
  assert.equal(s.servicos.pares, 0);
  assert.match(s.servicos.natureza, /não distribuída/);
  assert.deepEqual(catalogs.searchEspecies('qualquer'), []);
  assert.deepEqual(catalogs.reclassificarServico('qualquer').candidatas, []);
  const r = catalogs.resolverServico({ itemLc116: '17.19', nbs: '1.1302.21.00', confirmado: true });
  assert.match(r.erro, /CC BY-ND|não distribuída/);
  assert.equal(catalogs.resolverServico(null), null);
});

const fixtureSintetica = {
  manifesto: { versao_oficial: 'teste', publicada_em: '2000-01-01', contagens: { itens: 1 } },
  pares: [
    {
      item: '99.01', descricao_item: 'Serviço fictício de teste', ctribnac: '990101',
      nbs: '9.9999.99.00', descricao_nbs: 'Espécie fictícia de teste',
      indops: [{ cindop: '100301', local_incidencia_ibs: 'domicílio do adquirente' }],
      alternativas_condicionais: false,
      cclasstribs: [
        { codigo: '200052', cst: '200', nome: 'fictício', reducao_ibs_pct: 30, reducao_cbs_pct: 30, fundamento: 'teste', aceito_nfse: true }
      ]
    },
    {
      item: '99.02', descricao_item: 'Serviço fictício em quarentena', ctribnac: '990201',
      nbs: '9.9999.98.00', descricao_nbs: 'Espécie fictícia em quarentena',
      indops: [], alternativas_condicionais: false,
      cclasstribs: [
        { codigo: '200052', cst: '200', nome: 'fictício', reducao_ibs_pct: 30, reducao_cbs_pct: 30, fundamento: 'teste', aceito_nfse: false }
      ]
    }
  ]
};

test('correlação injetada: redução só confirmada; quarentena nunca aplica', () => {
  const catalogs = loadCatalogs({ correlacaoServicos: fixtureSintetica });
  assert.equal(catalogs.summary().servicos.pares, 2);

  const semConfirmar = catalogs.resolverServico({ itemLc116: '99.01', nbs: '9.9999.99.00' });
  assert.equal(semConfirmar.reducaoIbsPercent, 0);
  assert.match(semConfirmar.servicoAplicado.motivoReducaoNaoAplicada, /não confirmado/);

  const confirmado = catalogs.resolverServico({ itemLc116: '99.01', nbs: '9.9999.99.00', confirmado: true });
  assert.equal(confirmado.reducaoIbsPercent, 30);
  assert.equal(confirmado.servicoAplicado.reducaoAplicada, true);

  const quarentena = catalogs.resolverServico({ itemLc116: '99.02', nbs: '9.9999.98.00', confirmado: true });
  assert.equal(quarentena.reducaoIbsPercent, 0);
  assert.equal(quarentena.servicoAplicado.quarentena, true);

  const inexistente = catalogs.resolverServico({ itemLc116: '99.01', nbs: '0.0000.00.00', confirmado: true });
  assert.match(inexistente.erro, /não encontrada/);
});

test('money: centavos inteiros, pt-BR e inválido nunca vira zero silencioso', () => {
  assert.equal(parseMoneyToCents('1.234.567,89'), 123456789);
  assert.equal(parseMoneyToCents('20.000'), 2000000);
  assert.equal(parseMoneyToCents('1500.50'), 150050);
  assert.equal(parseMoneyToCents('R$ 20,00'), 2000);
  assert.equal(parseMoneyToCents('abc'), null);
  assert.equal(parsePercent('10,4'), 10.4);
});

// D20 pelo mecanismo, não pelo dado: o caso fiscal original (item 17.07 da
// LC 116) depende da correlação derivada do Anexo VIII (CC BY-ND), que não
// acompanha o repositório. O que dá para fechar sem violar a licença é o
// comportamento: sem injeção, erro declarado; com base injetada (aqui,
// fixture sintética fictícia), a redução confirmada atravessa até o cálculo.
test('D20 (mecanismo): sem injeção erro declarado; injetada, redução chega ao cálculo', () => {
  const semBase = loadCatalogs();
  const r = semBase.resolverServico({ itemLc116: '17.07', nbs: 'nao-informada', confirmado: true });
  assert.match(r.erro, /não distribuída/);
  assert.deepEqual(semBase.searchEspecies('17.07'), []);
  assert.deepEqual(semBase.reclassificarServico('17.07').candidatas, []);

  const catalogs = loadCatalogs({ correlacaoServicos: fixtureSintetica });
  const resolvido = catalogs.resolverServico({ itemLc116: '99.01', nbs: '9.9999.99.00', confirmado: true });
  assert.equal(resolvido.erro, undefined);
  // Base 100.000, mar/2027: CBS 10,4% e IBS 0,1%, redução fictícia de 30%
  // -> CBS 7.280 + IBS 70 = 7.350 (sem outros tributos na conta).
  const t = calculateTransition({
    ano: 2027, mes: 3, baseCalculo: 100000,
    reducaoIbsPercent: resolvido.reducaoIbsPercent,
    reducaoCbsPercent: resolvido.reducaoCbsPercent,
    servicoMeta: resolvido.servicoMeta
  }, catalogs.rtcTables);
  assert.equal(t.cbsBruto, 7280);
  assert.equal(t.ibsTotalBruto, 70);
  assert.equal(t.ibsCbsLiquido, 7350);
  assert.ok(t.observacoesLegais.some((o) => /Espécie: item 99\.01/.test(o)));
  // Sem confirmar, a mesma fiação não reduz nada.
  const naoConfirmado = catalogs.resolverServico({ itemLc116: '99.01', nbs: '9.9999.99.00' });
  const t2 = calculateTransition({
    ano: 2027, mes: 3, baseCalculo: 100000,
    reducaoIbsPercent: naoConfirmado.reducaoIbsPercent,
    reducaoCbsPercent: naoConfirmado.reducaoCbsPercent,
    servicoMeta: naoConfirmado.servicoMeta
  }, catalogs.rtcTables);
  assert.equal(t2.ibsCbsLiquido, 10500);
});

test('injeção malformada falha com erro claro, nunca com dado presumido', () => {
  assert.throws(() => loadCatalogs({ correlacaoServicos: 'texto' }), /correlacaoServicos inválida/);
  assert.throws(() => loadCatalogs({ correlacaoServicos: { pares: 'x' } }), /pares deve ser uma lista/);
  assert.throws(() => loadCatalogs({ correlacaoServicos: { pares: [{ item: '1' }] } }), /sem item\/nbs/);
});

test('UF inválida e regime desconhecido não viram premissa silenciosa', () => {
  const catalogs = loadCatalogs();
  assert.throws(
    () => calculateCurrentTax({ regime: 'LUCRO_PRESUMIDO', operationType: 'MERCADORIA', valorMercadoria: 1000, ufOrigem: 'XX' }, catalogs),
    /UF de origem "XX" fora do catálogo/);
  assert.throws(
    () => calculateCurrentTax({ regime: 'LUCRO_PRESUMIDO', operationType: 'MERCADORIA', valorMercadoria: 1000, ufOrigem: 'ES', ufDestino: 'XX', consumidorFinalNaoContribuinte: true }, catalogs),
    /UF de destino "XX" fora do catálogo/);
  assert.throws(
    () => calculateCurrentTax({ regime: 'FOO', operationType: 'SERVICO', valorServico: 1000, aliquotaIssPercent: 5 }, catalogs),
    /Regime "FOO" desconhecido/);
  // Município do catálogo casa sem acento; fora do catálogo continua erro.
  const vitoria = calculateCurrentTax(
    { regime: 'LUCRO_PRESUMIDO', operationType: 'SERVICO', valorServico: 1000, ufOrigem: 'ES', municipio: 'Vitoria' }, catalogs);
  assert.equal(vitoria.iss, 50);
  // Sem UF em mercadoria: premissa de 17% declarada na observação.
  const semUf = calculateCurrentTax(
    { regime: 'LUCRO_PRESUMIDO', operationType: 'MERCADORIA', valorMercadoria: 1000 }, catalogs);
  assert.ok(semUf.observacoesLegais.some((o) => /premissa declarada/.test(o)));
});

test('redução/seletivo do chamador e ano fora da faixa são declarados no resultado', () => {
  const catalogs = loadCatalogs();
  const t = calculateTransition({ ano: 2027, mes: 3, baseCalculo: 100000, reducaoPercent: 60 }, catalogs.rtcTables);
  assert.equal(t.cbsBruto, 4160);
  assert.ok(t.observacoesLegais.some((o) => /informada por quem chama e aplicada sem conferência/.test(o)));
  const s = calculateTransition({ ano: 2027, mes: 3, baseCalculo: 100000, aliquotaSeletivoPercent: 10 }, catalogs.rtcTables);
  assert.equal(s.impostoSeletivo, 10000);
  assert.ok(s.observacoesLegais.some((o) => /Seletivo calculado com a alíquota.*informada por quem chama/.test(o)));
  const fora = calculateTransition({ ano: 2040, baseCalculo: 100000 }, catalogs.rtcTables);
  assert.equal(fora.ano, 2033);
  assert.ok(fora.observacoesLegais.some((o) => /fora do intervalo modelado/.test(o)));
});
