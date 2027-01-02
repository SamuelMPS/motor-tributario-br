import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extinguirDebitoCbs, usarCreditoCbs } from '../src/compensacao-cbs.mjs';

// Conta à mão (Parecer Cosit nº 23/2026): débito líquido de CBS de
// R$ 1.560,00 (débito R$ 1.976,00 − crédito de insumos R$ 416,00).
// Saldo escritural PIS/Cofins de R$ 1.000,00 extingue R$ 1.000,00 e
// restam R$ 560,00. Crédito de IRPJ de R$ 5.000,00 não extingue CBS
// no padrão da RFB; só no cenário de tese nomeado.
test('Cosit 23/2026: saldo escritural extingue, outro tributo não (padrão RFB)', () => {
  const r = extinguirDebitoCbs({
    debitoCbsCentavos: 156000,
    saldoEscrituralPisCofinsCentavos: 100000,
    creditoOutroTributoCentavos: 500000,
  });
  assert.equal(r.extintoCentavos, 100000);
  assert.equal(r.saldoDebitoCbsCentavos, 56000);
  assert.equal(r.creditoOutroTributoNaoUsadoCentavos, 500000);
  assert.equal(r.padraoDeclarado, true);
});

test('Cosit 23/2026: tese cruzada só como cenário nomeado', () => {
  const r = extinguirDebitoCbs({
    debitoCbsCentavos: 156000,
    creditoOutroTributoCentavos: 500000,
    cenario: 'TESE_COMPENSACAO_CRUZADA',
  });
  assert.equal(r.extintoCentavos, 156000);
  assert.equal(r.saldoDebitoCbsCentavos, 0);
  assert.equal(r.padraoDeclarado, false);
});

test('Cosit 23/2026: crédito de CBS não paga outro tributo sem exceção expressa', () => {
  const sem = usarCreditoCbs({ creditoCbsCentavos: 200000, debitoCbsCentavos: 156000, debitoOutroTributoCentavos: 100000 });
  assert.equal(sem.usadoEmDebitoCbsCentavos, 156000);
  assert.equal(sem.usadoEmOutroTributoCentavos, 0);
  assert.equal(sem.saldoCreditoCbsCentavos, 44000);
  const com = usarCreditoCbs({ creditoCbsCentavos: 200000, debitoCbsCentavos: 156000, debitoOutroTributoCentavos: 100000, excecaoExpressa: 'CBS_RECOLHIDA_2026_ART_348' });
  assert.equal(com.usadoEmOutroTributoCentavos, 44000);
  assert.equal(com.saldoCreditoCbsCentavos, 0);
});

// Conta à mão (IN RFB nº 2.355/2026): débito de CBS de R$ 1.560,00 e
// saldo PUC declarado de R$ 1.000,00. Sem deferimento, extingue R$ 0
// e restam R$ 1.560,00. Com deferimento, extingue R$ 1.000,00 e
// restam R$ 560,00. Saldo omitido é zero, nunca presumido.
test('PUC IN 2.355/2026: só extingue após deferimento, saldo padrão zero', async () => {
  const { aplicarPuc } = await import('../src/compensacao-cbs.mjs');
  const sem = aplicarPuc({ debitoCbsCentavos: 156000, saldoPucCentavos: 100000 });
  assert.equal(sem.extintoPorPucCentavos, 0);
  assert.equal(sem.saldoDebitoCbsCentavos, 156000);
  const com = aplicarPuc({ debitoCbsCentavos: 156000, saldoPucCentavos: 100000, pucDeferido: true });
  assert.equal(com.extintoPorPucCentavos, 100000);
  assert.equal(com.saldoDebitoCbsCentavos, 56000);
  assert.equal(aplicarPuc({ debitoCbsCentavos: 156000, pucDeferido: true }).extintoPorPucCentavos, 0);
  assert.match(sem.observacoes.join(' '), /31\/12\/2026.*dezembro\/2026.*não tinha ato publicado até 01\/01\/2027/s);
});
