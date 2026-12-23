import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBases } from './bases.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');

function loadJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, filename), 'utf-8'));
}

function normalize(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

function stripPunct(text = '') {
  return normalize(text).replace(/[.\-/\s]/g, '');
}

const SEM_CORRELACAO =
  'Correlação LC 116 x NBS (Anexo VIII) não distribuída nesta biblioteca ' +
  '(material CC BY-ND 3.0; o JSON derivado não acompanha o repositório). ' +
  'Para resolver espécie de serviço, injete a base obtida da fonte oficial: ' +
  'loadCatalogs({ correlacaoServicos }). Sem ela, nenhum percentual de ' +
  'redução de serviço é presumido.';

/**
 * Carrega os dados mínimos do motor: tabelas de transição RTC, ICMS por UF,
 * ISS (4 municípios do ES e as 26 capitais) e as bases NCM x LC 214 / cClassTrib.
 *
 * A correlação LC 116 x NBS (Anexo VIII) é OPCIONAL e injetável, porque o
 * material oficial é CC BY-ND 3.0 e esta biblioteca não distribui o JSON
 * derivado. Formato esperado de `correlacaoServicos` (o mesmo da base
 * gerada a partir do Anexo VIII):
 *   { manifesto: { versao_oficial, publicada_em },
 *     pares: [{ item, descricao_item, ctribnac, nbs, descricao_nbs,
 *               indops: [{ cindop, local_incidencia_ibs }],
 *               alternativas_condicionais,
 *               cclasstribs: [{ codigo, cst, nome, reducao_ibs_pct,
 *                               reducao_cbs_pct, fundamento, aceito_nfse }] }] }
 * Sem a injeção, resolverServico devolve { erro } declarado e as buscas de
 * espécie devolvem lista vazia — nunca um enquadramento presumido.
 */
export function loadCatalogs({ correlacaoServicos = null } = {}) {
  if (correlacaoServicos !== null && correlacaoServicos !== undefined) {
    const invalida = (detalhe) => new TypeError(
      `correlacaoServicos inválida: ${detalhe}. Formato esperado: ` +
      '{ manifesto: { versao_oficial, publicada_em }, pares: [{ item, nbs, cclasstribs: [...] }] } ' +
      '(ver comentário de loadCatalogs em src/catalogs.mjs).');
    if (typeof correlacaoServicos !== 'object' || Array.isArray(correlacaoServicos)) throw invalida('esperado um objeto');
    if (!Array.isArray(correlacaoServicos.pares)) throw invalida('pares deve ser uma lista');
    for (const [i, par] of correlacaoServicos.pares.entries()) {
      if (!par || typeof par !== 'object' || !par.item || !par.nbs) throw invalida(`pares[${i}] sem item/nbs`);
      if (par.cclasstribs !== undefined && !Array.isArray(par.cclasstribs)) throw invalida(`pares[${i}].cclasstribs deve ser uma lista`);
      if (par.indops !== undefined && !Array.isArray(par.indops)) throw invalida(`pares[${i}].indops deve ser uma lista`);
    }
  }
  const rtcTables = loadJson('tabelas_rtc.json');
  const bases = loadBases();
  const estadosIcms = loadJson('estados_icms.json');
  const municipiosIssEs = loadJson('municipios_iss.json');

  const servicosBase = correlacaoServicos;
  const servicoPares = servicosBase?.pares || [];
  const versaoBaseServicos = servicosBase
    ? `Anexo VIII v${servicosBase.manifesto?.versao_oficial || '?'} (${servicosBase.manifesto?.publicada_em || '?'})`
    : null;
  const codigoLimpo = (v) => stripPunct(String(v || ''));
  const tokens = (q) => normalize(q).split(/\s+/).filter(Boolean);
  const casaTexto = (hay, q) => tokens(q).every((t) => hay.includes(t));
  const tiposServico = (() => {
    const porItem = new Map();
    for (const par of servicoPares) {
      const atual = porItem.get(par.item) || {
        item: par.item,
        descricao_item: par.descricao_item,
        ctribnac: par.ctribnac,
        especiesCount: 0
      };
      atual.especiesCount += 1;
      porItem.set(par.item, atual);
    }
    return [...porItem.values()].sort((a, b) => a.item.localeCompare(b.item));
  })();

  function getParServico(item, nbs) {
    return servicoPares.find(
      (par) => codigoLimpo(par.item) === codigoLimpo(item) && codigoLimpo(par.nbs) === codigoLimpo(nbs)
    ) || null;
  }

  // Resolve a espécie contra a base injetada. Retorna { erro } ou
  // { servicoAplicado, reducaoIbsPercent, reducaoCbsPercent, servicoMeta }.
  // Redução só entra com confirmado=true e cClassTrib aceito na NFS-e;
  // percentual nunca vem do chamador.
  function resolverServico(servico) {
    if (servico === undefined || servico === null) return null;
    if (!servicosBase) return { erro: SEM_CORRELACAO };
    if (typeof servico !== 'object' || Array.isArray(servico)) {
      return { erro: 'servico inválido: informe itemLc116 e nbs da espécie escolhida.' };
    }
    const item = servico.itemLc116 ?? servico.item;
    const nbs = servico.nbs;
    if (!item || !nbs) {
      return { erro: 'servico incompleto: informe itemLc116 e nbs da espécie escolhida.' };
    }
    const par = getParServico(item, nbs);
    if (!par) {
      return { erro: `Espécie não encontrada na base (${versaoBaseServicos}): item ${item} x NBS ${nbs}. Confira o tipo e a espécie.` };
    }
    const opcoes = par.cclasstribs || [];
    let cclass = null;
    if (servico.cClassTrib) {
      cclass = opcoes.find((c) => codigoLimpo(c.codigo) === codigoLimpo(servico.cClassTrib)) || null;
      if (!cclass) {
        return { erro: `cClassTrib ${servico.cClassTrib} incompatível com item ${par.item} x NBS ${par.nbs}. Opções da base: ${opcoes.map((c) => c.codigo).join(', ')}.` };
      }
    } else if (opcoes.length > 1) {
      return { erro: `Item ${par.item} x NBS ${par.nbs} tem ${opcoes.length} cClassTrib condicionais (${opcoes.map((c) => c.codigo).join(', ')}): escolha um explicitamente em servico.cClassTrib.` };
    } else {
      cclass = opcoes[0] || null;
    }
    if (!cclass) return { erro: `Item ${par.item} x NBS ${par.nbs} sem cClassTrib na base.` };
    const reducaoIbsPrevista = Number(cclass.reducao_ibs_pct) || 0;
    const reducaoCbsPrevista = Number(cclass.reducao_cbs_pct) || 0;
    const temReducao = reducaoIbsPrevista > 0 || reducaoCbsPrevista > 0;
    const confirmado = servico.confirmado === true;
    const quarentena = cclass.aceito_nfse === false;
    let reducaoAplicada = false;
    let motivo = null;
    if (quarentena) {
      motivo = `cClassTrib ${cclass.codigo} em quarentena: sugerido pelo Anexo VIII, mas não aceito na NFS-e na tabela IT 2025.002; redução não aplicada.`;
    } else if (!temReducao) {
      motivo = `cClassTrib ${cclass.codigo} sem redução de alíquota (CST ${cclass.cst}); cálculo pela regra correspondente, sem desconto.`;
    } else if (!confirmado) {
      motivo = 'condição não confirmada: enquadramento não confirmado pelo usuário; cálculo integral, sem a redução da espécie.';
    } else {
      reducaoAplicada = true;
    }
    const servicoAplicado = {
      item: par.item,
      descricaoItem: par.descricao_item,
      ctribnac: par.ctribnac,
      nbs: par.nbs,
      descricaoNbs: par.descricao_nbs,
      cIndOps: par.indops || [],
      cst: cclass.cst,
      cClassTrib: cclass.codigo,
      nomeCClassTrib: cclass.nome,
      reducaoIbsPercent: reducaoIbsPrevista,
      reducaoCbsPercent: reducaoCbsPrevista,
      reducaoAplicada,
      motivoReducaoNaoAplicada: motivo,
      quarentena,
      confirmado,
      fundamento: cclass.fundamento,
      alternativasCondicionais: Boolean(par.alternativas_condicionais),
      versaoBase: versaoBaseServicos,
      naturezaBase: 'preliminar/orientativa (Anexo VIII), não vinculante'
    };
    return {
      servicoAplicado,
      reducaoIbsPercent: reducaoAplicada ? reducaoIbsPrevista : 0,
      reducaoCbsPercent: reducaoAplicada ? reducaoCbsPrevista : 0,
      servicoMeta: servicoAplicado
    };
  }

  return {
    rtcTables,
    bases,
    estadosIcms,
    municipiosIssEs,
    servicosBase,
    versaoBaseServicos,
    getParServico,
    resolverServico,
    summary() {
      return {
        rtcSchemaVersion: rtcTables.schemaVersion,
        rtcFonte: rtcTables.fonte,
        transitionYears: Object.keys(rtcTables.aliquotasTransicao || {}),
        cstsCount: (rtcTables.csts || []).length,
        cClassTribsCount: (rtcTables.cClassTribs || []).length,
        bases: bases.summary(),
        statesCount: (estadosIcms.estados || []).length,
        issMunicipalitiesCount: (municipiosIssEs.municipios || []).length,
        // Alias antigo (nome enganoso: são 4 do ES + 26 capitais); mantido por compatibilidade.
        esMunicipalitiesCount: (municipiosIssEs.municipios || []).length,
        servicos: servicosBase
          ? {
              pares: servicoPares.length,
              itens: servicosBase.manifesto?.contagens?.itens ?? tiposServico.length,
              itensComPar: tiposServico.length,
              nbs: new Set(servicoPares.map((par) => par.nbs)).size,
              versaoBase: versaoBaseServicos,
              natureza: 'preliminar/orientativa, não vinculante; base injetada pelo chamador'
            }
          : { pares: 0, versaoBase: null, natureza: SEM_CORRELACAO }
      };
    },
    searchNbsLc116(query = '', limit = 40) {
      const pares = this.searchEspecies(query, '', Math.min(50, limit));
      return pares.map((par) => ({
        itemLc116: par.item,
        descricaoLc116: par.descricao_item,
        nbs: par.nbs,
        descricaoNbs: par.descricao_nbs,
        indop: (par.indops || []).map((i) => i.cindop).join(', '),
        cClassTribList: (par.cclasstribs || []).map((c) => c.codigo),
        cClassTribs: par.cclasstribs || [],
        versaoBase: versaoBaseServicos
      }));
    },
    // Candidatas da correlação injetada, sem escolher espécie. cIndOp da
    // tabela pressupõe operação onerosa com adquirente no País; contexto
    // declarado ajusta o grupo 100x01 e sinaliza célula incerta.
    reclassificarServico(query = '', contexto = {}) {
      if (!servicosBase) {
        return { consulta: query, versaoBase: null, natureza: SEM_CORRELACAO, perguntas: [], candidatas: [] };
      }
      const especies = this.searchEspecies(query, contexto.item || '', 20);
      const ajustarIndop = (codigo) => {
        const onerosa = contexto.onerosa;
        const exterior = contexto.adquirenteExterior;
        if (onerosa === undefined && exterior === undefined) {
          return { codigo, premissa: 'tabela geral: operação onerosa, adquirente no País' };
        }
        if (onerosa === false && exterior === true) {
          return { codigo: null, premissa: 'não onerosa + adquirente no exterior: célula não preenchida na matriz pesquisada; confirme no emissor/manual', incerto: true };
        }
        if (!/^100\d01$/.test(codigo)) {
          return { codigo, premissa: 'código da tabela; contexto onerosa/exterior não altera este grupo na matriz pesquisada' };
        }
        if (exterior === true) return { codigo: codigo.slice(0, 4) + '02', premissa: 'onerosa com adquirente no exterior (grupo 100x02)' };
        if (onerosa === false) return { codigo: codigo.slice(0, 4) + '04', premissa: 'não onerosa com adquirente no País (grupo 100x04)' };
        return { codigo, premissa: 'operação onerosa, adquirente no País (tabela geral)' };
      };
      return {
        consulta: query,
        versaoBase: versaoBaseServicos,
        natureza: 'preliminar/orientativa (Anexo VIII), não vinculante; a espécie é escolhida por você',
        perguntas: [
          { id: 'onerosa', texto: 'A operação é onerosa (há pagamento)?' },
          { id: 'adquirenteExterior', texto: 'O adquirente está no exterior?' },
          { id: 'local', texto: 'Onde o serviço é prestado/consumido (presencial, imóvel, evento)? O cIndOp pode depender disso.' }
        ],
        candidatas: especies.map((par) => ({
          item: par.item,
          descricaoItem: par.descricao_item,
          ctribnac: par.ctribnac,
          nbs: par.nbs,
          descricaoNbs: par.descricao_nbs,
          cIndOps: (par.indops || []).map((i) => ({ ...ajustarIndop(i.cindop), local: i.local_incidencia_ibs })),
          cClassTribs: (par.cclasstribs || []).map((c) => ({
            codigo: c.codigo,
            cst: c.cst,
            nome: c.nome,
            reducaoIbsPercent: c.reducao_ibs_pct,
            reducaoCbsPercent: c.reducao_cbs_pct,
            fundamento: c.fundamento,
            aceitoNfse: c.aceito_nfse,
            condicao: c.aceito_nfse === false
              ? 'em quarentena: sugerido pelo Anexo VIII, não aceito na NFS-e na tabela IT v1.71'
              : (par.alternativas_condicionais ? 'alternativa condicional: depende da condição descrita no fundamento' : null)
          })),
          alternativasCondicionais: Boolean(par.alternativas_condicionais)
        }))
      };
    },
    searchTiposServico(query = '', limit = 20) {
      const q = normalize(query);
      const qCod = codigoLimpo(query);
      const lim = Math.max(1, Math.min(50, Number(limit) || 20));
      const scored = tiposServico
        .map((tipo) => {
          if (!q) return { tipo, score: 2 };
          const cod = codigoLimpo(tipo.item);
          if (qCod.length >= 2 && cod.startsWith(qCod)) return { tipo, score: 0 };
          if (casaTexto(normalize(`${tipo.item} ${tipo.descricao_item}`), query)) return { tipo, score: 1 };
          return null;
        })
        .filter(Boolean)
        .sort((a, b) => a.score - b.score || a.tipo.item.localeCompare(b.tipo.item));
      return scored.slice(0, lim).map((x) => x.tipo);
    },
    searchEspecies(query = '', item = '', limit = 20) {
      const q = normalize(query);
      const qCod = codigoLimpo(query);
      const lim = Math.max(1, Math.min(50, Number(limit) || 20));
      const pool = item
        ? servicoPares.filter((par) => codigoLimpo(par.item) === codigoLimpo(item))
        : servicoPares;
      if (!q) return pool.slice(0, lim);
      const scored = pool
        .map((par) => {
          const codNbs = codigoLimpo(par.nbs);
          const codItem = codigoLimpo(par.item);
          if (qCod.length >= 3 && (codNbs.startsWith(qCod) || codNbs.includes(qCod))) return { par, score: 0 };
          if (qCod.length >= 2 && codItem.startsWith(qCod) && !item) return { par, score: 1 };
          const hay = normalize(`${par.item} ${par.descricao_item} ${par.nbs} ${par.descricao_nbs}`);
          if (casaTexto(hay, query)) return { par, score: 2 };
          return null;
        })
        .filter(Boolean)
        .sort((a, b) => a.score - b.score || a.par.item.localeCompare(b.par.item) || a.par.nbs.localeCompare(b.par.nbs));
      return scored.slice(0, lim).map((x) => x.par);
    }
  };
}
