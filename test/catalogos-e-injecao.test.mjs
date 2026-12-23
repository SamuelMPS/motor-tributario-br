// Catálogos mínimos + correlação LC 116 x NBS opcional/injetável.
// A fixture abaixo é SINTÉTICA (inventada para o teste, não é dado do
// Anexo VIII): ela só prova o mecanismo de injeção, quarentena e
// confirmação. Nenhum dado derivado CC BY-ND acompanha este repositório.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCatalogs } from '../src/catalogs.mjs';
import { parseMoneyToCents, parsePercent } from '../src/money.mjs';

test('catálogos mínimos carregam sem rede e declaram a ausência da correlação', () => {
  const catalogs = loadCatalogs();
  const s = catalogs.summary();
  assert.equal(s.statesCount, 27);
  assert.equal(s.esMunicipalitiesCount, 30);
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
