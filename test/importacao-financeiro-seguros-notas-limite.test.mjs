// Notas de limite de importação, serviços financeiros importados e seguros
// (Atos Conjuntos RFB/CGIBS nº 14, 19 e 23/2026): não há calculadora desses
// temas neste motor; só declaração, sem cálculo novo. Trava a presença das
// notas no resultado de cada caminho e confere que os números não mudaram.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calcularAliquotas2027 } from '../src/engines.mjs';
import { loadCatalogs } from '../src/catalogs.mjs';
import { loadBases } from '../src/bases.mjs';

const rtc = loadCatalogs().rtcTables;
const bases = loadBases();
const obs = (r) => r.observacoes.join('\n');

test('serviços financeiros: alíquota agregada do Ato 29, margem do Ato 14 e base de seguros do Ato 23 declaradas como não apuradas', () => {
  const r = calcularAliquotas2027({ regime: 'servicos_financeiros' }, rtc);
  assert.equal(r.totalPercent, 10.85); // 10,746 + 0,052 + 0,052, sem número novo
  assert.match(obs(r), /Margem presumida na importação de serviços financeiros por margem não é apurada aqui \(Ato Conjunto RFB\/CGIBS nº 14\/2026, efeitos desde 01\/01\/2027\)/);
  assert.match(obs(r), /crédito\/títulos 15%, arrendamento mercantil financeiro 65%, securitização\/faturização 40%, seguros privados 42%, previdência\/seguro de vida com sobrevivência 21% e capitalização 37%/);
  assert.match(obs(r), /Base de seguros de ramos elementares e de pessoas sem cobertura por sobrevivência não é apurada aqui/);
  assert.match(obs(r), /receitas financeiras de ativos garantidores de provisões técnicas entram na base na proporção dos períodos como garantidor sobre o total de períodos de detenção, desde 01\/01\/2027, informadas em evento específico da DeRE \(Ato Conjunto RFB\/CGIBS nº 23\/2026\)/);

  const comIss = calcularAliquotas2027({ regime: 'servicos_financeiros_iss' }, rtc);
  assert.equal(comIss.totalPercent, 8.85); // 8,766 + 0,042 + 0,042
  assert.match(obs(comIss), /nº 14\/2026/);
  assert.match(obs(comIss), /nº 23\/2026/);
});

test('redutor da administração pública (inclusive importação): base do Ato 19 declarada como não composta', () => {
  const r = calcularAliquotas2027({ regime: 'geral', operacaoAdmPublica: true }, rtc);
  assert.equal(r.totalPercent, 6.331); // 6,271 + 0,030 + 0,030, sem número novo
  assert.match(obs(r), /Base de CBS\/IBS na importação de bens materiais não é composta aqui/);
  assert.match(obs(r), /taxas de avaliação da conformidade e de serviços metrológicos \(Lei nº 9\.933\/1999, arts\. 3º-A e 11\), a TFPC do Exército \(Lei nº 10\.834\/2003\), a TCIF e a TS \(Lei nº 13\.451\/2017\)/);
  assert.match(obs(r), /Decreto-Lei nº 1\.899\/1981, art\. 1º\), com rateio sem individualização por item e informação em DUIMP\/DIR \(Ato Conjunto RFB\/CGIBS nº 19\/2026\)\. Informe a base já composta\./);
});

test('consulta NCM de importação: entrada não decidível da base do Ato 19', () => {
  const r = bases.consultarNcm('96190000', { operacao: 'importacao' });
  const entrada = r.naoDecidivel.find((x) => x.id === 'base-importacao-ato-19-2026');
  assert.ok(entrada);
  assert.equal(entrada.fundamento, 'Ato Conjunto RFB/CGIBS nº 19/2026');
  assert.match(entrada.descricao, /não é composta nesta consulta/);
  assert.match(entrada.descricao, /TFPC do Exército/);
  assert.match(entrada.descricao, /DUIMP\/DIR\. Informe a base já composta\./);
  // Operação interna não carrega a nota de importação.
  const interna = bases.consultarNcm('96190000');
  assert.equal(interna.naoDecidivel.some((x) => x.id === 'base-importacao-ato-19-2026'), false);
});

test('README declara os mesmos limites', () => {
  const readme = fs.readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'README.md'), 'utf-8');
  for (const trecho of ['Atos Conjuntos RFB/CGIBS nº 14, 19 e 23/2026',
    'crédito/títulos 15%, arrendamento mercantil financeiro 65%',
    'Ato nº 23/2026) — informe a base já apurada']) {
    assert.ok(readme.includes(trecho), trecho);
  }
});
