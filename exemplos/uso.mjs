// Exemplo de uso — rode com: npm run exemplo
// Ferramenta educacional: não é parecer fiscal.
import { loadCatalogs, calculateCurrentTax, calculateTransition, formatBrl } from '../src/index.mjs';

const catalogs = loadCatalogs();
const rtc = catalogs.rtcTables;

// Regime atual: Lucro Presumido, serviço de R$ 20.000 em Vitória/ES.
const atual = calculateCurrentTax(
  { regime: 'LUCRO_PRESUMIDO', operationType: 'SERVICO', valorServico: 20000, ufOrigem: 'ES', municipio: 'Vitória', ano: 2027, mes: 3 },
  catalogs
);
console.log(`Regime atual: ${formatBrl(atual.totalTributos)}`);
for (const linha of atual.memoriaCalculo) {
  if (!linha.isPercent) console.log(`  ${linha.label}: ${formatBrl(linha.valor)}`);
}

// Reforma (março/2027): mesma operação na transição IBS/CBS.
const reforma = calculateTransition(
  { ano: 2027, mes: 3, baseCalculo: 20000, baseCalculoIsPorDentro: true,
    tributosPorDentroNaBaseAtual: 1730, insumosCreditaveis: 4000,
    issAtualIntegral: 1000, irpjCsllMantidos: 1536, regimeOrigem: 'LUCRO_PRESUMIDO' },
  rtc
);
console.log(`\nReforma mar/2027: ${formatBrl(reforma.cargaTotalTransicao)}`);
for (const linha of reforma.memoriaCalculo) {
  if (!linha.isPercent) console.log(`  ${linha.label}: ${formatBrl(linha.valor)}`);
}
console.log('\nObservações legais:');
for (const o of reforma.observacoesLegais) console.log(`  - ${o}`);

// Base NCM x LC 214: descrição decide; sem confirmação, nada é presumido.
const consulta = catalogs.bases.consultarNcm('96190000');
console.log(`\nNCM 9619.00.00: selo ${consulta.selo} — ${consulta.motivo || 'confirme a descrição'}`);

// Serviço sem a correlação LC 116 x NBS (não distribuída, CC BY-ND):
// erro declarado, nenhum enquadramento presumido.
const servico = catalogs.resolverServico({ itemLc116: '17.07', nbs: 'nao-informada', confirmado: true });
console.log(`\nServiço sem base injetada: ${servico.erro}`);
