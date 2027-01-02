import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularIssComPremissaBase } from '../src/base-iss.mjs';

// Conta à mão: serviço de R$ 20.000,00, ISS de 5% e IBS/CBS de
// R$ 2.100,00. Fora da base (padrão declarado): 5% × 20.000 =
// R$ 1.000,00. Na base (escolha editável): 5% × 22.100 = R$ 1.105,00.
test('base do ISS: premissa declarada e editável, sem regra nacional', () => {
  const fora = calcularIssComPremissaBase({ valorServicoCentavos: 2000000, aliquotaIssPercent: 5, ibsCbsCentavos: 210000 });
  assert.equal(fora.issCentavos, 100000);
  assert.equal(fora.premissaBaseIss, 'FORA_DA_BASE');
  const na = calcularIssComPremissaBase({ valorServicoCentavos: 2000000, aliquotaIssPercent: 5, ibsCbsCentavos: 210000, premissaBaseIss: 'NA_BASE' });
  assert.equal(na.baseIssCentavos, 2210000);
  assert.equal(na.issCentavos, 110500);
  assert.match(fora.observacoes.join(' '), /Criciúma\/SC.*não fixa a posição de Domingos Martins/);
});
