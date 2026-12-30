// Crédito presumido de CBS/IBS de 2027 — módulo declarado.
// Portarias Conjuntas MF/CGIBS nº 16 e 17/2026, dados versionados em
// reforma-tributaria-bases (Passo 3). Enquadramento nunca é presumido:
// sem declaração de quem chama, nada é calculado e o estado sai declarado.
// Ferramenta educacional; não é parecer fiscal.

function roundMoney(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}
function formatBrl(n) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(roundMoney(n));
}

export const CREDITO_PRESUMIDO_2027 = Object.freeze({
  ano: 2027,
  formula: 'CP = (VO × C) / (1 + C)',
  enquadramentos: Object.freeze({
    tac_mei: Object.freeze({
      rotulo: 'Transportador autônomo pessoa física não contribuinte ou MEI (frete de carga)',
      cbsPercent: 4.48, ibsPercent: 0.054,
      fonte: 'Portaria Conjunta MF/CGIBS nº 16, de 16/12/2026 (DOU de 17/12/2026), arts. 1º e 3º; LC 214/2025, art. 169, § 4º; Decreto nº 12.955/2026, art. 253',
      regraTemporal: 'Percentual vigente na data da aquisição do serviço de transporte, ainda que o pagamento se confirme em ano posterior (art. 4º).',
    }),
    rural_grupo_1: Object.freeze({ rotulo: 'Produtor rural não contribuinte — bens do Grupo 1 do Anexo II', cbsPercent: 2.32, ibsPercent: 0.022, fonte: 'Portaria Conjunta MF/CGIBS nº 17, de 17/12/2026 (DOU de 17/12/2026), Anexos I e II; Decreto nº 12.955/2026, art. 247' }),
    rural_grupo_2: Object.freeze({ rotulo: 'Produtor rural não contribuinte — bens do Grupo 2 do Anexo II', cbsPercent: 2.59, ibsPercent: 0.025, fonte: 'Portaria Conjunta MF/CGIBS nº 17, de 17/12/2026 (DOU de 17/12/2026), Anexos I e II; Decreto nº 12.955/2026, art. 247' }),
    rural_grupo_3: Object.freeze({ rotulo: 'Produtor rural não contribuinte — bens do Grupo 3 do Anexo II', cbsPercent: 4.36, ibsPercent: 0.040, fonte: 'Portaria Conjunta MF/CGIBS nº 17, de 17/12/2026 (DOU de 17/12/2026), Anexos I e II; Decreto nº 12.955/2026, art. 247' }),
    rural_grupo_4: Object.freeze({ rotulo: 'Produtor rural não contribuinte — bens do Grupo 4 do Anexo II', cbsPercent: 4.08, ibsPercent: 0.038, fonte: 'Portaria Conjunta MF/CGIBS nº 17, de 17/12/2026 (DOU de 17/12/2026), Anexos I e II; Decreto nº 12.955/2026, art. 247' }),
    rural_integrado: Object.freeze({ rotulo: 'Produtor rural integrado não contribuinte — todos os bens e serviços', cbsPercent: 1.58, ibsPercent: 0.015, fonte: 'Portaria Conjunta MF/CGIBS nº 17, de 17/12/2026 (DOU de 17/12/2026), Anexo I; Decreto nº 12.955/2026, art. 247' }),
    rural_geral: Object.freeze({ rotulo: 'Produtor rural não contribuinte — bens fora do Anexo II e todos os serviços (percentual geral)', cbsPercent: 3.12, ibsPercent: 0.029, fonte: 'Portaria Conjunta MF/CGIBS nº 17, de 17/12/2026 (DOU de 17/12/2026), Anexo I; Decreto nº 12.955/2026, art. 247' }),
  }),
});

export function calcularCreditoPresumido2027({ valorOperacao = null, enquadramentoDeclarado = null, ano = 2027 } = {}) {
  const base = {
    calculado: false, estado: 'nao_declarado', ano: Number(ano),
    enquadramentoDeclarado: enquadramentoDeclarado ?? null,
    valorOperacao: valorOperacao == null ? null : roundMoney(valorOperacao),
    creditoCbs: null, creditoIbs: null, creditoTotal: null,
    cbsPercent: null, ibsPercent: null, formula: CREDITO_PRESUMIDO_2027.formula,
    fonte: null, memoriaCalculo: [], observacoesLegais: [],
  };
  const enc = CREDITO_PRESUMIDO_2027.enquadramentos[enquadramentoDeclarado];
  if (!enc) {
    base.observacoesLegais.push('Enquadramento do crédito presumido não declarado (ou desconhecido): nada foi calculado. Declare tac_mei, rural_grupo_1 a rural_grupo_4, rural_integrado ou rural_geral; enquadramento não é presumido.');
    return base;
  }
  if (Number(ano) !== 2027) {
    base.estado = 'fora_de_2027'; base.fonte = enc.fonte;
    base.observacoesLegais.push(`Percentuais das Portarias Conjuntas MF/CGIBS nº 16 e 17/2026 valem para 2027; ano ${ano} não foi calculado com eles.`);
    return base;
  }
  const vo = Number(valorOperacao);
  if (!Number.isFinite(vo) || vo < 0) {
    base.estado = 'valor_invalido'; base.fonte = enc.fonte;
    base.observacoesLegais.push('Valor da operação precisa ser declarado, finito e não negativo; sem isso, nada foi calculado.');
    return base;
  }
  const cp = (percent) => roundMoney((vo * (percent / 100)) / (1 + percent / 100));
  const creditoCbs = cp(enc.cbsPercent);
  const creditoIbs = cp(enc.ibsPercent);
  return {
    ...base, calculado: true, estado: 'calculado', valorOperacao: roundMoney(vo),
    creditoCbs, creditoIbs, creditoTotal: roundMoney(creditoCbs + creditoIbs),
    cbsPercent: enc.cbsPercent, ibsPercent: enc.ibsPercent, fonte: enc.fonte,
    memoriaCalculo: [
      { label: `Crédito presumido CBS (${enc.cbsPercent}%)`, formula: `${formatBrl(vo)} × ${enc.cbsPercent / 100} / (1 + ${enc.cbsPercent / 100}) = ${formatBrl(creditoCbs)}`, valor: creditoCbs },
      { label: `Crédito presumido IBS (${enc.ibsPercent}%)`, formula: `${formatBrl(vo)} × ${enc.ibsPercent / 100} / (1 + ${enc.ibsPercent / 100}) = ${formatBrl(creditoIbs)}`, valor: creditoIbs },
    ],
    observacoesLegais: [
      `Enquadramento declarado por quem chama: ${enc.rotulo}. O crédito é do adquirente.`,
      'Grupo rural depende do bem e do código NCM/SH do Anexo II da Portaria 17/2026 e, quando exigida, da descrição no documento fiscal (café arábica e conilon têm a mesma NCM: a descrição decide o grupo).',
      ...(enc.regraTemporal ? [enc.regraTemporal] : ['Percentuais aplicáveis às aquisições com fato gerador em 2027 (Portaria 17/2026, art. 3º).']),
    ],
  };
}
