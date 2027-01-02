/**
 * Retenção na fonte — IN RFB 2.356/2026 (DOU 16/12/2026, ed. extra 236-C),
 * com vigência deslocada para 01/03/2027 pela IN RFB 2.359/2026
 * (30/12/2026, que alterou o art. 147). Em janeiro e fevereiro de
 * 2027 seguem as regras anteriores (IN RFB 1.234/2012 e IN SRF
 * 459/2004), inclusive a retenção de PIS/Cofins/CSLL de 4,65%
 * entre pessoas jurídicas nas hipóteses da Lei 10.833/2003.
 *
 * IMPORTANTE (art. 131): retenção na fonte é antecipação compensável,
 * NUNCA somar à carga tributária do prestador/fornecedor.
 */

export const TABELA_RETENCAO_IN_2356_V2027 = Object.freeze({
  versao: '2027.01.01-v2',
  vigenciaInicio: '2027-03-01',
  fonte: 'IN RFB 2.356/2026 (DOU 16/12/2026, edição extra 236-C), vigência em 01/03/2027 pela IN RFB 2.359/2026 (30/12/2026, art. 147); jan-fev/2027 pelo regime anterior (IN RFB 1.234/2012 e IN SRF 459/2004)',
  dispensaValorMaximo: 10,
  aliquotaPisCofinsJanFev: 0.0365,
  hipoteses: Object.freeze({
    privada_profissional: {
      descricao: 'Serviços profissionais / assessoria (tomador privado)',
      esfera: 'PRIVADA',
      irAliquota: 0.015,
      irCodigo: '1708',
      csllAliquota: 0.01,
      csllCodigo: '5987',
    },
    privada_limpeza_seguranca: {
      descricao: 'Limpeza, conservação, segurança, vigilância, transporte de valores ou locação de mão de obra (tomador privado)',
      esfera: 'PRIVADA',
      irAliquota: 0.01,
      irCodigo: '1708',
      csllAliquota: 0.01,
      csllCodigo: '5987',
    },
    privada_comissao: {
      descricao: 'Comissões, corretagens ou propaganda (tomador privado)',
      esfera: 'PRIVADA',
      irAliquota: 0.015,
      irCodigo: '5944',
      csllAliquota: 0,
      csllCodigo: null,
    },
    privada_cooperativa: {
      descricao: 'Cooperativas de trabalho (tomador privado)',
      esfera: 'PRIVADA',
      irAliquota: 0.015,
      irCodigo: '3280',
      csllAliquota: 0,
      csllCodigo: null,
    },
    federal_servicos_gerais: {
      descricao: 'Serviços em geral prestados a órgão/entidade federal (Anexo X)',
      esfera: 'FEDERAL',
      aliquotaUnificada: 0.058,
      codigoDarf: '6190',
    },
    federal_bens: {
      descricao: 'Fornecimento de bens a órgão/entidade federal (Anexo X)',
      esfera: 'FEDERAL',
      aliquotaUnificada: 0.022,
      codigoDarf: '6147',
    },
    subnacional_sem_convenio: {
      descricao: 'Serviços/bens a órgão da administração direta, autarquia ou fundação de estado, DF ou município, sem convênio de CSLL: IR obrigatório, sem CSLL',
      esfera: 'SUBNACIONAL',
      irAliquota: 0.048,
      irCodigo: '6256',
      csllAliquota: 0,
      csllCodigo: null,
    },
    subnacional_com_convenio: {
      descricao: 'Serviços/bens a órgão da administração direta, autarquia ou fundação de estado, DF ou município, com convênio ativo: IR obrigatório + CSLL de 1%',
      esfera: 'SUBNACIONAL',
      irAliquota: 0.048,
      irCodigo: '6256',
      csllAliquota: 0.01,
      csllCodigo: '4397',
    },
  }),
});

function round2(v) {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula retenção na fonte conforme IN RFB 2.356/2026.
 *
 * @param {object} params
 * @param {number} params.valorBruto
 * @param {string} params.hipotese - chave de TABELA_RETENCAO_IN_2356_V2027.hipoteses
 * @param {boolean} [params.simplesNacional=false]
 * @param {'COM_PIS_COFINS'|'SEM_PIS_COFINS'|null} [params.cenarioJanFev2027=null]
 */
export function calcularRetencaoFonte({
  valorBruto,
  hipotese,
  simplesNacional = false,
  cenarioJanFev2027 = null,
}) {
  if (typeof valorBruto !== 'number' || Number.isNaN(valorBruto) || valorBruto < 0) {
    throw new Error('valorBruto deve ser número não negativo.');
  }

  if (simplesNacional) {
    return {
      valorBruto: round2(valorBruto),
      simplesNacional: true,
      retencaoIr: 0,
      retencaoCsll: 0,
      retencaoFederal: 0,
      retencaoPisCofinsJanFev: 0,
      totalRetido: 0,
      liquidoReceber: round2(valorBruto),
      codigosDarf: [],
      cenarioJanFev2027,
      nota: 'Optante do Simples Nacional: sem retenção na fonte (IN RFB 2.356/2026, arts. 22/27). Antecipação nunca se soma à carga.',
      fonte: TABELA_RETENCAO_IN_2356_V2027.fonte,
    };
  }

  if (![null, 'COM_PIS_COFINS', 'SEM_PIS_COFINS'].includes(cenarioJanFev2027)) {
    throw new Error('cenarioJanFev2027 deve ser COM_PIS_COFINS, SEM_PIS_COFINS ou null (não declarado)');
  }
  const regra = TABELA_RETENCAO_IN_2356_V2027.hipoteses[hipotese];
  if (!regra) {
    throw new Error(`Hipótese de retenção desconhecida: ${hipotese}`);
  }

  let retencaoIr = 0;
  let retencaoCsll = 0;
  let retencaoFederal = 0;
  let retencaoPisCofinsJanFev = 0;
  const codigosDarf = [];

  if (regra.esfera === 'FEDERAL') {
    const bruto = round2(valorBruto * regra.aliquotaUnificada);
    if (bruto > TABELA_RETENCAO_IN_2356_V2027.dispensaValorMaximo) {
      retencaoFederal = bruto;
      codigosDarf.push(regra.codigoDarf);
    }
  } else {
    const ir = round2(valorBruto * regra.irAliquota);
    if (ir > TABELA_RETENCAO_IN_2356_V2027.dispensaValorMaximo) {
      retencaoIr = ir;
      codigosDarf.push(regra.irCodigo);
    }
    if (regra.csllAliquota > 0) {
      const csll = round2(valorBruto * regra.csllAliquota);
      if (csll > TABELA_RETENCAO_IN_2356_V2027.dispensaValorMaximo) {
        retencaoCsll = csll;
        codigosDarf.push(regra.csllCodigo);
      }
    }
  }

  if (cenarioJanFev2027 === 'COM_PIS_COFINS') {
    const pc = round2(valorBruto * TABELA_RETENCAO_IN_2356_V2027.aliquotaPisCofinsJanFev);
    if (pc > TABELA_RETENCAO_IN_2356_V2027.dispensaValorMaximo) {
      retencaoPisCofinsJanFev = pc;
      codigosDarf.push('PIS_COFINS_JAN_FEV');
    }
  }

  const totalRetido = round2(retencaoIr + retencaoCsll + retencaoFederal + retencaoPisCofinsJanFev);
  return {
    valorBruto: round2(valorBruto),
    simplesNacional: false,
    hipotese,
    retencaoIr,
    retencaoCsll,
    retencaoFederal,
    retencaoPisCofinsJanFev,
    totalRetido,
    liquidoReceber: round2(valorBruto - totalRetido),
    codigosDarf,
    cenarioJanFev2027,
    nota: 'Retenção é antecipação compensável (art. 131); NUNCA somar à carga tributária. Vigência da IN RFB nº 2.356/2026 em 01/03/2027 (IN RFB nº 2.359/2026, art. 147): em janeiro e fevereiro de 2027 vale o regime anterior (IN RFB nº 1.234/2012 e IN SRF nº 459/2004), com retenção de PIS/Cofins de 3,65% (pacote de 4,65% com a CSLL) entre pessoas jurídicas — é o cenário COM_PIS_COFINS, vigente em jan-fev, não mera opção. SEM_PIS_COFINS (só IR e CSLL) é o regime da IN 2.356 a partir de março/2027. Sem cenário declarado, esta função não presume a competência do pagamento.',
    fonte: TABELA_RETENCAO_IN_2356_V2027.fonte,
  };
}
