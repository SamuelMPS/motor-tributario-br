# motor-tributario-br

Biblioteca pura de cálculo tributário brasileiro: regime atual e Reforma
(IBS/CBS), Simples Nacional e híbrido, pessoa física, imóveis e contratos
públicos. Centavos inteiros, premissa nunca presumida, memória de cálculo
com fundamento legal em cada linha.

O problema: a partir de **01/03/2027** a CBS e as novas alíquotas do IBS
começam a valer (jan-fev/2027 mantém o regime de 2026), e quem emite nota,
precifica ou reequilibra contrato precisa refazer a conta sem chutar
enquadramento. Esta biblioteca faz a conta e declara o que não sabe.

> **Ferramenta educacional e de apoio. Não é parecer fiscal**, não
> substitui contador nem a legislação vigente. Sem garantia, nos termos
> da licença MIT.

## O que faz / o que não faz — limites

Faz: função pura que recebe cenário e devolve valores, memória de cálculo
e observações legais. Sem interface, sem conta, sem banco, sem rede, sem
variável de ambiente. Redução só entra com enquadramento confirmado por
quem chama; percentual nunca vem do chamador quando há base para resolver.

Não faz / não decide (declarado no resultado, nunca escondido):

- **Imposto Seletivo**: camada sinalizada quando o prefixo consta do
  Anexo XVII; alíquota e incidência não são calculadas.
- **ZFM/ALC e RTS**: benefício depende de origem, destino e habilitação;
  operação declarada como ZFM/RTS não fecha resultado por NCM.
- **Medicamento com alíquota zero**: nunca automático. Depende da lista
  do ato conjunto MF/CGIBS (LC 214/2025, art. 146, § 3º), não localizada
  em fonte primária até 22/12/2026; a regra geral declarada é a redução
  de 60% (art. 133), se medicamento registrado.
- **Quarentena**: 2 vínculos NCM estão em quarentena no manifesto
  (motivo registrado) e cClassTrib sugerido mas não aceito na NFS-e não
  aplica redução.
- **Divergências de contagem** entre os anexos da LC 214 e a Calculadora
  RFB estão registradas no manifesto, não corrigidas em silêncio.
- **IRPJ/CSLL de imóvel fora do RET**: não modelados. Fora do RET, o
  resultado de venda é só IBS/CBS (+ ITBI quando informado); IRPJ/CSLL
  devem ser apurados à parte. Dentro do RET, os percentuais da opção
  declarada entram na conta.
- **Correlação LC 116 x NBS (Anexo VIII) não distribuída**: o material
  oficial é CC BY-ND 3.0 e o JSON derivado não acompanha este
  repositório. A resolução de espécie de serviço é opcional/injetável
  (`loadCatalogs({ correlacaoServicos })`); sem injeção, nenhum
  enquadramento de serviço é presumido. Ver `NOTICE`.
- Alíquotas de **2028 em diante são estimativas** de referência
  declaradas; a Resolução do Senado nº 61/2026 vale só para 2027. A meta
  de 26,5% (art. 475) vem desligada por padrão.
- ISS só tem catálogo de municípios do ES (30); município fora do
  catálogo nunca recebe lei ou alíquota de outra cidade — informe a
  alíquota da lei municipal.

## Fundamento e fontes (com versão)

- LC 214/2025 compilada (com LC 227/2026), EC 132/2023, LC 123/2006,
  LC 116/2003, Resolução do Senado nº 61/2026 (CBS de referência de
  2027 e redutor de compras públicas de 39,7%).
- Vigência: jan-fev/2027 no regime anterior; novos tributos de
  01/03/2027 (ADIs 8.053/8.071, homologação de 21/12/2026, *ad
  referendum* até 22/12/2026) — chave desligável em
  `data/tabelas_rtc.json` (`vigencia.adiamentoStf2027`).
- cClassTrib/CST: Informe Técnico 2025.002 **v1.71** (30/10/2026),
  173 códigos, 170 vigentes.
- Base NCM x LC 214 **v2026.12.22**: 906 vínculos, 444 prefixos,
  72 exceções, NCM vigente Siscomex (Resolução Gecex nº 948/2026),
  vínculos operacionais da Calculadora RFB **1.7.3** (MIT, sem efeito
  vinculante) conferidos contra os anexos da lei.
- Manifesto com hash SHA-256, contagens, quarentena e divergências:
  `data/bases/manifesto-bases.json` (`bases.verificarManifesto()`).
- Atribuições e fronteiras de licença: `NOTICE`.

## Como usar

Requer Node ≥ 20. Sem dependências.

```bash
npm test          # casos-ouro e bases, sem rede
npm run exemplo   # exemplo executável
```

```js
import { loadCatalogs, calculateCurrentTax, calculateTransition } from 'motor-tributario-br';

const catalogs = loadCatalogs();

const atual = calculateCurrentTax(
  { regime: 'LUCRO_PRESUMIDO', operationType: 'SERVICO', valorServico: 20000,
    ufOrigem: 'ES', municipio: 'Vitória', ano: 2027, mes: 3 },
  catalogs
);
console.log(atual.totalTributos, atual.memoriaCalculo, atual.observacoesLegais);

const reforma = calculateTransition(
  { ano: 2027, mes: 3, baseCalculo: 20000, baseCalculoIsPorDentro: true,
    tributosPorDentroNaBaseAtual: 1730, insumosCreditaveis: 4000,
    issAtualIntegral: 1000, irpjCsllMantidos: 1536, regimeOrigem: 'LUCRO_PRESUMIDO' },
  catalogs.rtcTables
);
console.log(reforma.cargaTotalTransicao);
```

Principais funções: `calculateCurrentTax`, `calculateTransition`,
`calculateSimplesNacional`, `calculateSimplesTransition`, `simulate2027`
(guia única × híbrido), `calculateMei`, `calculateRealEstateReform`,
`rebalanceContract`, `calculateCompanyProfile`, `calculateDifal`,
`calcularIrpfInssPf`; bases: `catalogs.bases.consultarNcm`,
`resolverMercadoria`, `avaliarPessoaFisica`, `erroNota`; serviço
(injetável): `catalogs.resolverServico`, `reclassificarServico`.

## Como os números são conferidos

Casos-ouro fiscais **D01–D25** como testes públicos em
`test/casos-ouro-d01-d25.test.mjs`, cada valor conferido à mão no
comentário, mais os casos-ouro NCM 1–25 e o manifesto com hash em
`test/bases-ncm.test.mjs`. Exceção declarada: **D20** (item 17/07 da
LC 116) depende do catálogo derivado do Anexo VIII CC BY-ND e ficou
fora junto com ele; D13 cobre a parte distribuída (tabela RTC × IT
v1.71). Rode `npm test` — verde, sem rede.

## Estado do projeto

Versão entregue como está, manutenção **por hobby, sem suporte** e sem
prazo de resposta. Fork é bem-vindo. Quem precisar de garantia ou de
enquadramento fechado, contrate um profissional.

## Licença e autor

MIT para o código e os dados próprios; atribuições e carve-outs
(Calculadora RFB MIT, Anexo VIII CC BY-ND não distribuído) no `NOTICE`.

Samuel Marques Pinheiro da Silva, auditor fiscal.
Ferramenta educacional gratuita, feita para ajudar quem precisa
entender a conta da Reforma.
Sem canal de suporte: use, confira na lei e adapte no seu fork.
