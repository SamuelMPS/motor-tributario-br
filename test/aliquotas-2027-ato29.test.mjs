// Ato Conjunto RFB/CGIBS nº 29, de 29/12/2026 (PDF oficial CGIBS):
// alíquotas CBS/IBS de 2027. Cada valor esperado foi conferido à mão
// (base de R$ 100.000,00 × alíquota) a partir do Ato, não rodando o motor.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALIQUOTAS_2027_ATO_CONJUNTO_29, arredondarMilesimoPp, calcularAliquotas2027,
  calculateRealEstateReform, calculateTransition, loadCatalogs,
  tributoPorForaContratoPublico
} from '../src/index.mjs';

const rtc = loadCatalogs().rtcTables;

test('Ato 29: dado em engines.mjs é idêntico ao dado em tabelas_rtc.json', () => {
  assert.deepEqual(ALIQUOTAS_2027_ATO_CONJUNTO_29, rtc.aliquotas2027AtoConjunto29);
  assert.match(rtc.aliquotas2027AtoConjunto29.fonte.urlPdfOficialCgibs, /cgibs\.gov\.br/);
  assert.equal(rtc.aliquotasTransicao['2027'].ibsEstadualPercent, 0.05);
  assert.equal(rtc.aliquotasTransicao['2027'].ibsMunicipalPercent, 0.05);
});

test('Ato 29 arts. 2º-4º: geral 10,4% + 0,05% + 0,05% (base 100 mil = 10.500)', () => {
  const d = calcularAliquotas2027({}, rtc);
  assert.equal(d.cbsPercent, 10.4); // 10,5 referência - 0,1 p.p.
  assert.equal(d.ibsEstadualPercent, 0.05);
  assert.equal(d.ibsMunicipalPercent, 0.05);
  assert.equal(d.ibsDistritalPercent, 0.1); // distrital = soma
  assert.equal(d.totalPercent, 10.5);
  assert.equal(100000 * d.totalPercent / 100, 10500);
  const lei = calcularAliquotas2027({ aliquotaCbsLeiEspecificaPercent: 9 }, rtc);
  assert.equal(lei.cbsPercent, 8.9); // lei específica declarada - 0,1 p.p.
});

test('Ato 29 art. 3º/4º: diferenciado de 60% ajustado proporcionalmente', () => {
  const d = calcularAliquotas2027({ reducaoDiferenciadoPercent: 60 }, rtc);
  assert.equal(d.cbsPercent, 4.16); // 10,4 x 40%
  assert.equal(d.ibsEstadualPercent, 0.02); // 0,05 x 40%
  assert.equal(d.ibsMunicipalPercent, 0.02);
  assert.equal(100000 * d.totalPercent / 100, 4200);
});

test('Ato 29 art. 5º: divisões agregadas I-VII conferidas à mão (base 100 mil)', () => {
  // [chave, CBS, IBS-est, IBS-mun, total em R$ sobre 100.000]
  const casos = [
    ['servicos_financeiros', 10.746, 0.052, 0.052, 10850],
    ['servicos_financeiros_iss', 8.766, 0.042, 0.042, 8850],
    ['fgts', 0.99, 0.005, 0.005, 1000],
    ['incorporacao_ret_461_i', 2.06, 0.01, 0.01, 2080],
    ['incorporacao_ret_461_ii', 0.524, 0.003, 0.003, 530],
    ['alienacao_parcelamento_solo_462', 3.616, 0.017, 0.017, 3650],
    ['locacao_imovel_463', 3.616, 0.017, 0.017, 3650]
  ];
  for (const [chave, cbs, est, mun, totalRs] of casos) {
    const d = calcularAliquotas2027({ regime: chave }, rtc);
    assert.equal(d.cbsPercent, cbs, chave);
    assert.equal(d.ibsEstadualPercent, est, chave);
    assert.equal(d.ibsMunicipalPercent, mun, chave);
    assert.equal(Math.round(100000 * d.totalPercent) / 100, totalRs, chave);
  }
  assert.throws(() => calcularAliquotas2027({ regime: 'inexistente' }, rtc), /desconhecido/);
});

test('Ato 29 art. 6º: redutor de 39,7% sobre CBS e IBS, cumulativo', () => {
  const d = calcularAliquotas2027({ operacaoAdmPublica: true }, rtc);
  assert.equal(d.cbsPercent, 6.271); // 10,4 x 60,3% = 6,2712 -> milésimo
  assert.equal(d.ibsEstadualPercent, 0.03); // 0,05 x 60,3% = 0,03015 -> 0,030
  assert.equal(d.ibsMunicipalPercent, 0.03);
  assert.equal(100000 * d.totalPercent / 100, 6331);
  // Cumulativo com específico: serviços financeiros + adm. pública.
  const esp = calcularAliquotas2027({ regime: 'servicos_financeiros', operacaoAdmPublica: true }, rtc);
  assert.equal(esp.cbsPercent, 6.48); // 10,746 x 60,3% = 6,479838 -> 6,480
  assert.equal(esp.ibsEstadualPercent, 0.031); // 0,052 x 60,3% = 0,031356
  assert.equal(esp.totalPercent, 6.542);
  // Exceção declarada: sem redutor, nunca presumida.
  const exc = calcularAliquotas2027({ operacaoAdmPublica: true, excecaoRedutorAdmPublica: true }, rtc);
  assert.equal(exc.totalPercent, 10.5);
  assert.equal(exc.redutorAdmPublicaPercent, 0);
});

test('Ato 29 art. 7º: arredondamento ao milésimo, superior na equidistância', () => {
  assert.equal(arredondarMilesimoPp(6.2712), 6.271);
  assert.equal(arredondarMilesimoPp(0.03015), 0.03);
  assert.equal(arredondarMilesimoPp(1.2345), 1.235);
});

test('Ato 29 combustíveis: caput não aplica; sem alíquota informada, não inventa', () => {
  const sem = calcularAliquotas2027({ regime: 'combustiveis' }, rtc);
  assert.equal(sem.aplicavel, false);
  assert.equal(sem.cbsPercent, null);
  const com = calcularAliquotas2027(
    { regime: 'combustiveis', aliquotasCombustivelInformadas: { cbsPercent: 10, ibsPercent: 0.1 } }, rtc);
  assert.equal(com.cbsPercent, 9.9); // IBS recolhido deduzido da CBS
  assert.equal(com.totalPercent, 10);
});

test('Ato 29 na transição: regime específico e adm. pública declarados', () => {
  const esp = calculateTransition(
    { ano: 2027, mes: 3, baseCalculo: 100000, regimeEspecifico2027: 'servicos_financeiros' }, rtc);
  assert.equal(esp.cbsBruto, 10746);
  assert.equal(esp.ibsUfBruto, 52);
  assert.equal(esp.ibsMunicipalBruto, 52);
  const adm = calculateTransition(
    { ano: 2027, mes: 3, baseCalculo: 100000, operacaoAdmPublica2027: true }, rtc);
  assert.equal(adm.cbsBruto, 6271);
  assert.equal(adm.ibsUfBruto, 30);
  assert.equal(adm.ibsMunicipalBruto, 30);
  // Sem declaração, nada muda: geral cheio.
  const geral = calculateTransition({ ano: 2027, mes: 3, baseCalculo: 100000 }, rtc);
  assert.equal(geral.cbsBruto, 10400);
  assert.equal(geral.ibsTotalBruto, 100);
  assert.equal(geral.aliquotas2027Aplicadas, null);
});

test('Ato 29 art. 5º IV/VII em imóveis: RET 2027 e locação optante declarada', () => {
  const ret = calculateRealEstateReform(
    { operationType: 'VENDA', valorOperacao: 100000, ano: 2027, mes: 3, retOption: 'RET_4_GERAL' }, rtc);
  assert.equal(ret.ibsCbsLiquido, 2080); // 100.000 x 2,08%
  assert.equal(ret.divisao2027.cbsPercent, 2.06);
  const loc = calculateRealEstateReform(
    { operationType: 'LOCACAO', valorOperacao: 10000, ano: 2027, mes: 3, opcaoLocacaoImovel2027: true }, rtc);
  assert.equal(loc.ibsCbsLiquido, 365); // 10.000 x 3,65%, sem redutor social/70%
  const semOpcao = calculateRealEstateReform(
    { operationType: 'LOCACAO', valorOperacao: 10000, ano: 2027, mes: 3 }, rtc);
  assert.notEqual(semOpcao.ibsCbsLiquido, 365); // opção nunca presumida
});

test('Ato 29 art. 6º no tributo por fora: IBS também reduzido', () => {
  const pub = tributoPorForaContratoPublico({ ano: 2027, mes: 3, contratantePublico: true, issPercent: 5 });
  assert.equal(pub.cbsPercent, 6.271);
  assert.equal(pub.ibsPercent, 0.06); // 0,030 + 0,030, não mais 0,1 cheio
  const exc = tributoPorForaContratoPublico(
    { ano: 2027, mes: 3, contratantePublico: true, fornecedorSimplesMei: true, issPercent: 5 });
  assert.equal(exc.cbsPercent, 10.4);
  assert.equal(exc.ibsPercent, 0.1);
});
