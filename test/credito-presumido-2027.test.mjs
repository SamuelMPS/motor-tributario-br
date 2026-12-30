import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularCreditoPresumido2027 } from '../src/credito-presumido-2027.mjs';

// Contas à mão a partir das Portarias Conjuntas MF/CGIBS nº 16 e 17/2026,
// CP = (VO × C) / (1 + C):
// TAC/MEI R$ 10.000: CBS 10000×0,0448/1,0448 = 428,79; IBS 10000×0,00054/1,00054 = 5,40.
// Rural grupo 3 R$ 10.000: CBS 10000×0,0436/1,0436 = 417,78; IBS 10000×0,0004/1,0004 = 4,00.
test('crédito presumido TAC/MEI 2027 (Portaria 16)', () => {
  const r = calcularCreditoPresumido2027({ valorOperacao: 10000, enquadramentoDeclarado: 'tac_mei' });
  assert.equal(r.calculado, true);
  assert.equal(r.creditoCbs, 428.79);
  assert.equal(r.creditoIbs, 5.40);
  assert.equal(r.creditoTotal, 434.19);
  assert.match(r.fonte, /Portaria Conjunta MF\/CGIBS nº 16/);
});

test('crédito presumido rural grupo 3, integrado e geral (Portaria 17)', () => {
  const g3 = calcularCreditoPresumido2027({ valorOperacao: 10000, enquadramentoDeclarado: 'rural_grupo_3' });
  assert.equal(g3.creditoCbs, 417.78);
  assert.equal(g3.creditoIbs, 4.00);
  const integrado = calcularCreditoPresumido2027({ valorOperacao: 10000, enquadramentoDeclarado: 'rural_integrado' });
  assert.equal(integrado.cbsPercent, 1.58);
  assert.equal(integrado.ibsPercent, 0.015);
  const geral = calcularCreditoPresumido2027({ valorOperacao: 10000, enquadramentoDeclarado: 'rural_geral' });
  assert.equal(geral.cbsPercent, 3.12);
  assert.equal(geral.ibsPercent, 0.029);
});

test('sem enquadramento declarado não calcula', () => {
  for (const enc of [null, undefined, '', 'desconhecido']) {
    const r = calcularCreditoPresumido2027({ valorOperacao: 10000, enquadramentoDeclarado: enc });
    assert.equal(r.calculado, false);
    assert.equal(r.estado, 'nao_declarado');
    assert.equal(r.creditoTotal, null);
  }
});

test('ano fora de 2027 não usa os percentuais de 2027', () => {
  const r = calcularCreditoPresumido2027({ valorOperacao: 10000, enquadramentoDeclarado: 'tac_mei', ano: 2028 });
  assert.equal(r.calculado, false);
  assert.equal(r.estado, 'fora_de_2027');
  assert.equal(r.creditoTotal, null);
});
