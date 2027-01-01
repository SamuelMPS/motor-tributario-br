/**
 * Extinção de débitos e uso de créditos da CBS — Parecer Cosit
 * nº 23/2026 (28/10/2026, Boletim de Serviço da RFB de 16/12/2026).
 *
 * Leitura da RFB como padrão declarado: a LC 214/2025 tem regramento
 * próprio; arts. 73 e 74 da Lei nº 9.430/1996 não se aplicam à CBS.
 * Débito de CBS só se extingue, por compensação, com crédito da
 * própria CBS (art. 27) e crédito de CBS só extingue débito de CBS
 * (arts. 45 e 53), sem compensação de ofício. Exceções expressas:
 * saldo escritural de PIS/Pasep e Cofins extingue débito de CBS
 * (art. 378, III); crédito presumido automotivo (art. 313, II) e CBS
 * recolhida em 2026 (art. 348, II) compensam outros tributos.
 * Indébito judicial de PIS/Cofins não é escritural e não extingue CBS.
 * O parecer vincula a RFB, não o contribuinte: a tese contrária só
 * entra como cenário nomeado e opcional, nunca como padrão.
 * Compensação é extinção/caixa, nunca soma à carga da operação.
 * Valores em centavos inteiros, premissas declaradas por quem chama.
 */
export const FONTE_PARECER_COSIT_23_2026 = {
  parecer: 'Parecer Cosit nº 23, de 28/10/2026',
  publicacao: 'Boletim de Serviço da RFB de 16/12/2026, seção 1, página 29',
  url: 'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=155173',
  padrao: 'RFB_SEM_COMPENSACAO_CRUZADA',
};

function centavos(nome, valor) {
  const n = Number(valor ?? 0);
  if (!Number.isInteger(n) || n < 0) throw new Error(`${nome} deve ser inteiro de centavos >= 0`);
  return n;
}

export function extinguirDebitoCbs({
  debitoCbsCentavos,
  creditoCbsCentavos = 0,
  saldoEscrituralPisCofinsCentavos = 0,
  creditoOutroTributoCentavos = 0,
  cenario = 'RFB_SEM_COMPENSACAO_CRUZADA',
} = {}) {
  const debito = centavos('debitoCbsCentavos', debitoCbsCentavos);
  const creditoCbs = centavos('creditoCbsCentavos', creditoCbsCentavos);
  const saldoEscritural = centavos('saldoEscrituralPisCofinsCentavos', saldoEscrituralPisCofinsCentavos);
  const outro = centavos('creditoOutroTributoCentavos', creditoOutroTributoCentavos);
  if (!['RFB_SEM_COMPENSACAO_CRUZADA', 'TESE_COMPENSACAO_CRUZADA'].includes(cenario)) {
    throw new Error('cenario deve ser RFB_SEM_COMPENSACAO_CRUZADA (padrão) ou TESE_COMPENSACAO_CRUZADA (opcional nomeado)');
  }
  const tese = cenario === 'TESE_COMPENSACAO_CRUZADA';
  const disponivel = creditoCbs + saldoEscritural + (tese ? outro : 0);
  const extinto = Math.min(debito, disponivel);
  return {
    cenario,
    padraoDeclarado: !tese,
    debitoCbsCentavos: debito,
    extintoCentavos: extinto,
    saldoDebitoCbsCentavos: debito - extinto,
    creditoOutroTributoNaoUsadoCentavos: tese ? Math.max(0, outro - Math.max(0, extinto - creditoCbs - saldoEscritural)) : outro,
    observacoes: [
      tese
        ? 'Cenário opcional de tese contrária ao Parecer Cosit nº 23/2026, escolhido expressamente: não é o padrão e a RFB considera a declaração de compensação cruzada não declarada.'
        : 'Padrão declarado (Parecer Cosit nº 23/2026): débito de CBS só se extingue com crédito da própria CBS e, por exceção expressa, saldo escritural de PIS/Pasep e Cofins; crédito de outro tributo federal não extingue CBS, nem de ofício.',
      'Extinção por compensação é caixa, não carga da operação: não somar ao total tributário.',
    ],
    fonte: FONTE_PARECER_COSIT_23_2026,
  };
}

export function usarCreditoCbs({
  creditoCbsCentavos,
  debitoCbsCentavos = 0,
  debitoOutroTributoCentavos = 0,
  excecaoExpressa = null,
} = {}) {
  const credito = centavos('creditoCbsCentavos', creditoCbsCentavos);
  const debitoCbs = centavos('debitoCbsCentavos', debitoCbsCentavos);
  const debitoOutro = centavos('debitoOutroTributoCentavos', debitoOutroTributoCentavos);
  if (![null, 'PRESUMIDO_AUTOMOTIVO_ART_313', 'CBS_RECOLHIDA_2026_ART_348'].includes(excecaoExpressa)) {
    throw new Error('excecaoExpressa deve ser null, PRESUMIDO_AUTOMOTIVO_ART_313 ou CBS_RECOLHIDA_2026_ART_348');
  }
  const usadoCbs = Math.min(credito, debitoCbs);
  const restante = credito - usadoCbs;
  const usadoOutro = excecaoExpressa ? Math.min(restante, debitoOutro) : 0;
  return {
    excecaoExpressa,
    usadoEmDebitoCbsCentavos: usadoCbs,
    usadoEmOutroTributoCentavos: usadoOutro,
    saldoCreditoCbsCentavos: restante - usadoOutro,
    observacoes: [
      excecaoExpressa
        ? 'Exceção expressa da LC 214/2025 declarada por quem chama: crédito de CBS pode compensar outro tributo federal nesta hipótese.'
        : 'Padrão declarado (Parecer Cosit nº 23/2026): crédito de CBS só extingue débito de CBS; excedente segue para ressarcimento na forma da LC 214/2025, sem compensação de ofício com outro tributo.',
    ],
    fonte: FONTE_PARECER_COSIT_23_2026,
  };
}
