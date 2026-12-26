import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularRetencaoFonte } from '../src/retencao-fonte.mjs';

test('IN 2.356/2026 caso-ouro 1: profissional privadas (R$ 20.000)', () => {
  const r = calcularRetencaoFonte({ valorBruto: 20000, hipotese: 'privada_profissional' });
  assert.equal(r.retencaoIr, 300);
  assert.equal(r.retencaoCsll, 200);
  assert.equal(r.totalRetido, 500);
  assert.equal(r.liquidoReceber, 19500);
  assert.deepEqual(r.codigosDarf, ['1708', '5987']);
});

test('IN 2.356/2026 caso-ouro 2: limpeza/segurança privadas (R$ 20.000)', () => {
  const r = calcularRetencaoFonte({ valorBruto: 20000, hipotese: 'privada_limpeza_seguranca' });
  assert.equal(r.retencaoIr, 200);
  assert.equal(r.retencaoCsll, 200);
  assert.equal(r.totalRetido, 400);
  assert.equal(r.liquidoReceber, 19600);
});

test('IN 2.356/2026 caso-ouro 3: comissão privadas (R$ 20.000, sem CSLL)', () => {
  const r = calcularRetencaoFonte({ valorBruto: 20000, hipotese: 'privada_comissao' });
  assert.equal(r.retencaoIr, 300);
  assert.equal(r.retencaoCsll, 0);
  assert.equal(r.totalRetido, 300);
  assert.equal(r.liquidoReceber, 19700);
});

test('IN 2.356/2026 caso-ouro 4: federal serviços gerais 5,8% (R$ 20.000)', () => {
  const r = calcularRetencaoFonte({ valorBruto: 20000, hipotese: 'federal_servicos_gerais' });
  assert.equal(r.retencaoFederal, 1160);
  assert.equal(r.totalRetido, 1160);
  assert.equal(r.liquidoReceber, 18840);
  assert.deepEqual(r.codigosDarf, ['6190']);
});

test('IN 2.356/2026 caso-ouro 5: federal bens 2,2% (R$ 20.000)', () => {
  const r = calcularRetencaoFonte({ valorBruto: 20000, hipotese: 'federal_bens' });
  assert.equal(r.retencaoFederal, 440);
  assert.equal(r.totalRetido, 440);
  assert.equal(r.liquidoReceber, 19560);
  assert.deepEqual(r.codigosDarf, ['6147']);
});

test('IN 2.356/2026 caso-ouro 6: Simples Nacional sem retenção (arts. 22/27)', () => {
  const r = calcularRetencaoFonte({
    valorBruto: 20000,
    hipotese: 'privada_profissional',
    simplesNacional: true,
  });
  assert.equal(r.totalRetido, 0);
  assert.equal(r.liquidoReceber, 20000);
});

test('IN 2.356/2026 caso-ouro 7: jan/fev 2027 caso 1 com PIS/Cofins mantido (+730)', () => {
  const com = calcularRetencaoFonte({
    valorBruto: 20000,
    hipotese: 'privada_profissional',
    cenarioJanFev2027: 'COM_PIS_COFINS',
  });
  const sem = calcularRetencaoFonte({
    valorBruto: 20000,
    hipotese: 'privada_profissional',
    cenarioJanFev2027: 'SEM_PIS_COFINS',
  });
  assert.equal(com.retencaoPisCofinsJanFev, 730);
  assert.equal(com.totalRetido, 1230);
  assert.equal(sem.totalRetido, 500);
});
