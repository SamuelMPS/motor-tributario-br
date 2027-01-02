/**
 * Premissa da base do ISS quanto a IBS/CBS — divergência municipal.
 *
 * Não há regra expressa nacional localizada: a Prefeitura de Criciúma
 * (SC) anunciou que não incluirá IBS e CBS na base do ISS enquanto
 * não houver segurança jurídica definitiva, por falta de regra
 * expressa, acompanhando o STF. É posição de um município, não regra
 * nacional, e não é adotada aqui como padrão de Domingos Martins nem
 * de qualquer outro município. A premissa adotada nos exemplos deste
 * motor é declarada e editável: IBS/CBS fora da base do ISS
 * ('FORA_DA_BASE', padrão declarado) ou dentro ('NA_BASE'), conforme
 * a posição do município competente, declarada por quem chama.
 */
export const FONTE_DIVERGENCIA_BASE_ISS = {
  municipioExemplo: 'Criciúma/SC',
  url: 'https://www.criciuma.sc.gov.br/noticia/prefeitura-de-criciuma-define-como-sera-a-cobranca-do-iss-durante-a-transicao-da-reforma-tributaria/20198',
  natureza: 'posição municipal preventiva, reavaliável; não é regra nacional',
};

export function calcularIssComPremissaBase({
  valorServicoCentavos,
  aliquotaIssPercent,
  ibsCbsCentavos = 0,
  premissaBaseIss = 'FORA_DA_BASE',
  municipio = null,
} = {}) {
  const valor = Number(valorServicoCentavos);
  const aliq = Number(aliquotaIssPercent);
  const ibsCbs = Number(ibsCbsCentavos ?? 0);
  if (!Number.isInteger(valor) || valor < 0) throw new Error('valorServicoCentavos deve ser inteiro >= 0');
  if (!Number.isFinite(aliq) || aliq < 0) throw new Error('aliquotaIssPercent deve ser número >= 0');
  if (!Number.isInteger(ibsCbs) || ibsCbs < 0) throw new Error('ibsCbsCentavos deve ser inteiro >= 0');
  if (!['FORA_DA_BASE', 'NA_BASE'].includes(premissaBaseIss)) {
    throw new Error('premissaBaseIss deve ser FORA_DA_BASE (padrão declarado) ou NA_BASE (escolha editável)');
  }
  const base = premissaBaseIss === 'NA_BASE' ? valor + ibsCbs : valor;
  return {
    premissaBaseIss,
    municipioDeclarado: municipio,
    baseIssCentavos: base,
    issCentavos: Math.round(base * aliq / 100),
    observacoes: [
      `Premissa declarada e editável: IBS/CBS ${premissaBaseIss === 'NA_BASE' ? 'dentro' : 'fora'} da base do ISS. Não há regra única nacional presumida; confira a posição do município competente.`,
      'Exemplo de divergência: Criciúma/SC anunciou não incluir IBS/CBS na base do ISS sem segurança jurídica definitiva; isso não fixa a posição de Domingos Martins nem de outro município.',
    ],
    fonte: FONTE_DIVERGENCIA_BASE_ISS,
  };
}
