# motor-tributario-br

Biblioteca de cálculo tributário brasileiro em JavaScript puro (Node ≥ 20,
sem dependências): regime atual, transição para IBS/CBS, Simples Nacional
e opção pelo regime regular (híbrido), MEI e nanoempreendedor, pessoa
física, imóveis, contratos públicos com BDI e DIFAL. Valores em centavos
inteiros. Cada resultado traz a memória de cálculo e as observações
legais do que foi aplicado, do que foi presumido e do que ficou fora.

O problema que ela resolve: a partir de 01/03/2027 a CBS e as novas
alíquotas do IBS passam a valer (janeiro e fevereiro de 2027 mantêm o
regime de 2026), e quem precifica, emite nota ou reequilibra contrato
precisa refazer a conta sem chutar enquadramento. Aqui, redução só entra
com enquadramento confirmado por quem chama, e o que a biblioteca não
sabe sai declarado no resultado, não escondido num padrão silencioso.

> Ferramenta educacional e de apoio ao cálculo. **Não é parecer fiscal**,
> não substitui contador nem a leitura da legislação vigente. Sem
> garantia, nos termos da licença MIT.

## Em 1 minuto

| Pergunta | Resposta |
|---|---|
| O que é | Biblioteca JavaScript pura (Node ≥ 20, sem dependências) de cálculo tributário brasileiro, valores em centavos inteiros |
| O que entra | Cenário declarado por quem chama: regime, operação, valor, UF, município, ano/mês e enquadramento confirmado |
| O que sai | Valores, memória de cálculo e `observacoesLegais` com o que foi aplicado, o que foi premissa declarada e o que ficou fora |
| O que não é | Não é parecer fiscal, não emite documento, não valida XML/leiaute, não tem interface, conta, banco nem rede |
| Onde estão os dados | `data/`, versionados, com manifesto e hash SHA-256 |
| Como conferir | `npm test` e `npm run exemplo`, sem rede |

## Índice

- [O que faz](#o-que-faz)
- [O que não faz — limites](#o-que-não-faz--limites)
- [Fluxo](#fluxo)
- [Onde mora cada coisa](#onde-mora-cada-coisa)
- [Fundamento e fontes (com versão)](#fundamento-e-fontes-com-versão)
- [Como usar](#como-usar)
- [Como atualizar](#como-atualizar)
- [Como os números são conferidos](#como-os-números-são-conferidos)
- [Estado do projeto](#estado-do-projeto)
- [Licença e autor](#licença-e-autor)

## O que faz

Funções puras: recebem o cenário, devolvem valores, memória de cálculo e
observações legais. Sem interface, sem conta, sem banco, sem rede, sem
variável de ambiente. As bases de dados (NCM × LC 214, cClassTrib,
alíquotas de transição, ICMS por UF, ISS de municípios) vão versionadas
em `data/`, com manifesto e hash SHA-256.

Principais funções: `calculateCurrentTax`, `calculateTransition`,
`calculateSimplesNacional`, `calculateSimplesTransition`, `simulate2027`
(guia única × híbrido), `calculateMei`, `avaliarNanoempreendedor`,
`calculateRealEstateReform`, `rebalanceContract`, `calculateBdi`,
`calculateCompanyProfile`, `calculateDifal`, `calcularIrpfInssPf`.
Crédito presumido 2027 declarado: `calcularCreditoPresumido2027`
(Portarias Conjuntas MF/CGIBS nº 16 e 17/2026 — TAC/MEI e produtor
rural por grupo; sem enquadramento declarado, não calcula).
Bases: `catalogs.bases.consultarNcm`, `resolverMercadoria`,
`avaliarPessoaFisica`, `erroNota`. Serviço (base injetável, ver abaixo):
`catalogs.resolverServico`, `reclassificarServico`.

Módulo avulso, **não exportado** por `src/index.mjs`:
`src/retencao-fonte.mjs` (retenção na fonte, IN RFB nº 2.356/2026,
vigência 01/01/2027). Retenção é antecipação compensável, nunca soma à
carga do prestador. Quem quiser usar importa o arquivo direto e confere
o texto oficial certificado antes de produção, como o próprio módulo
declara.

## O que não faz — limites

- **Imposto Seletivo**: não calcula incidência nem alíquota. Na consulta
  por NCM, sinaliza a camada quando o prefixo consta do Anexo XVII. Em
  `calculateTransition`, só entra se quem chama informar
  `aliquotaSeletivoPercent`, e isso sai declarado como não conferido.
- **Monofásico**: sinalizado por prefixo na consulta NCM; a apuração
  monofásica não é calculada.
- **ZFM/ALC e RTS**: benefício depende de origem, destino e habilitação.
  Operação declarada como ZFM/RTS não fecha resultado por NCM; os matches
  voltam como referência. A exceção do IPI ligada à ZFM também não é
  modelada.
- **Medicamento com alíquota zero**: nunca automático. Depende da lista
  do ato conjunto MF/CGIBS (LC 214/2025, art. 146, § 3º), não localizada
  em fonte primária até 22/12/2026. A regra geral declarada é a redução
  de 60% (art. 133), se medicamento registrado.
- **IRPJ/CSLL de imóvel fora do RET**: não modelados. Fora do RET, a
  venda devolve só IBS/CBS (mais ITBI, se a alíquota for informada).
  Dentro do RET, os percentuais da opção declarada entram na conta.
- **Imóveis e locação — limites dos Atos Conjuntos RFB/CGIBS de
  dezembro/2026**: `calculateRealEstateReform` e `avaliarPessoaFisica`
  calculam sobre o valor informado e, quando há, sobre o redutor de
  ajuste informado. Não apuram o valor de mercado do imóvel sem valor
  de referência em 31/12/2026 para o redutor de ajuste inicial
  (Ato nº 11/2026), não alocam créditos por empreendimento/CIB-Obra nem
  vedam o crédito das contrapartidas do redutor de ajuste
  (Ato nº 20/2026) e não recalculam o redutor que usou valor estimado,
  na conclusão da obra ou anualmente com IPCA (Ato nº 21/2026). Também
  não apuram a base de locação, cessão ou arrendamento gratuito ou
  abaixo do valor de mercado por percentual mensal sobre o valor de
  referência do CIB (Ato nº 25/2026: residencial de 0,35% a 0,80%/mês,
  não residencial de 0,45% a 1,00%/mês e arrendamento/parceria rural
  de 0,30% a 0,65%/mês sobre o valor de referência rural; anual =
  mensal × 12) — nesse caso, informe a base de mercado já apurada. Os
  redutores sociais de R$ 100 mil / R$ 30 mil / R$ 600 e o limite de
  receita da pessoa física de R$ 240 mil são os valores originais da
  LC 214/2025, sujeitos a atualização pelo IPCA (Ato nº 13/2026);
  nenhuma correção confirmada foi aplicada. Essas notas acompanham o
  resultado (`observacoesLegais`, `nota`, `limiteNota`, `incertezas`).
- **Importação, serviços financeiros importados e seguros — limites dos
  Atos Conjuntos RFB/CGIBS nº 14, 19 e 23/2026**: não há calculadora
  desses temas aqui. A base de CBS/IBS na importação de bens materiais
  não é composta: também integram a base, quando incidentes até a
  liberação, as taxas de avaliação da conformidade e de serviços
  metrológicos (Lei nº 9.933/1999, arts. 3º-A e 11), a TFPC do Exército
  (Lei nº 10.834/2003), a TCIF e a TS (Lei nº 13.451/2017) e as taxas de
  fiscalização, classificação e inspeção de produtos vegetais e outros
  de interesse agropecuário (Decreto-Lei nº 1.899/1981, art. 1º), com
  rateio sem individualização por item e informação em DUIMP/DIR
  (Ato nº 19/2026) — a consulta NCM com operação de importação e o
  redutor da administração pública declaram isso no resultado, e a base
  entra já composta por quem chama. A margem presumida na importação de
  serviços financeiros por margem não é apurada (Ato nº 14/2026, efeitos
  desde 01/01/2027: sobre a receita do fornecedor no exterior,
  crédito/títulos 15%, arrendamento mercantil financeiro 65%,
  securitização/faturização 40%, seguros privados 42%,
  previdência/seguro de vida com sobrevivência 21% e capitalização
  37%); `calcularAliquotas2027` devolve só a alíquota agregada de
  serviços financeiros do Ato nº 29/2026, sobre a base própria informada.
  A base de seguros de ramos elementares e de pessoas sem cobertura por
  sobrevivência também não é apurada: as receitas financeiras de ativos
  garantidores de provisões técnicas entram na base na proporção dos
  períodos como garantidor sobre o total de períodos de detenção, desde
  01/01/2027, informadas em evento específico da DeRE
  (Ato nº 23/2026) — informe a base já apurada.
- **Documento fiscal e recolhimento — limites dos Atos Conjuntos
  RFB/CGIBS nº 12, 15 e 27/2026 e dos Atos Técnicos Conjuntos nº 15,
  16 e 17/2026**: esta biblioteca não emite documento, não valida XML/leiaute
  e não usa a NT SE/CGNFS-e nº 008 v1.03 da NFS-e (Ato Técnico
  nº 15/2026), a NT 2025.002-RTC v1.61 da NF-e modelo 55/NFC-e
  modelo 65 (Ato Técnico nº 16/2026) nem os manuais/OpenAPI do split
  payment (Ato Técnico nº 17/2026: Guia Introdutório 1.0.0, Manual de
  Integração e Documento OpenAPI 1.2.0, Manual de Operações, de
  Segurança e de Tempos 1.1.0). Também não cobre emissão, eventos ou
  cancelamento dos 18 documentos fiscais eletrônicos do Ato nº 12/2026
  (208 artigos, da NF-e modelo 55 à NF-e ABI modelo 77, com DeRE).
  Pelo Ato nº 27/2026, que altera o Ato nº 4/2026, a obrigatoriedade
  de DF-e começa em **01/03/2027** nos fornecimentos de bens
  imateriais fora da lista da LC 116/2003 e sem incidência de ICMS, na
  cobrança de taxas e receitas pelo condomínio edilício, nas locações
  de bens móveis e nas locações, cessões onerosas e arrendamentos de
  bens imóveis (ressalvada a alínea "d" do Ato nº 4/2026) e para o
  Simples Nacional não optante pelo regime regular. O recolhimento
  transitório de janeiro a outubro de 2027 do Ato nº 15/2026 (saldo
  estimado e saldo a recolher, com prazos próprios) não é calculado:
  resultado de janeiro/fevereiro de 2027 é de carga/regime, não de
  vencimento nem de documento. A nota acompanha o resultado de 2027 (`observacoesLegais`) na transição, no Simples, em imóveis e no reequilíbrio de contrato.
- **Correlação LC 116 × NBS (Anexo VIII) não distribuída**: o material
  oficial é CC BY-ND 3.0 e o JSON derivado não acompanha este
  repositório. A resolução de espécie de serviço é opcional e injetável
  (`loadCatalogs({ correlacaoServicos })`); sem injeção,
  `resolverServico` devolve erro declarado e nenhum enquadramento de
  serviço é presumido. Ver `NOTICE` e o exemplo de injeção abaixo.
- **Alíquotas de 2028 em diante são estimativas** de referência,
  declaradas como tal no resultado. A Resolução do Senado nº 61/2026 vale
  só para 2027. A meta de 26,5% (LC 214/2025, art. 475) vem desligada por
  padrão; ligar é opção explícita e rotulada.
- **Ano fora de 2026–2033** é calculado como o ano-limite (2026 ou 2033),
  com aviso no resultado. Não é projeção para o ano informado.
- **ISS**: o catálogo tem 30 municípios — Vitória, Vila Velha, Serra e
  Domingos Martins (ES) e as 26 capitais —, cada um com a lei municipal
  citada e alíquota-padrão de 5% (teto), com opções por categoria onde
  cadastradas. Município fora do catálogo nunca recebe lei ou alíquota de
  outra cidade: sem `aliquotaIssPercent` informada, o cálculo de serviço
  para com erro. Sem município e sem alíquota, usa o teto de 5% como
  premissa declarada na observação.
- **ICMS**: catálogo das 27 UFs (alíquota interna, FECP/FECOEP onde há,
  interestaduais, benefícios do ES). UF informada fora do catálogo é
  erro, não premissa. Sem UF de origem, o ICMS sai a 17% como premissa
  declarada. Os arquivos de ICMS e ISS citam a lei de cada alíquota e há
  registro datado em `data/CONFERENCIA-ISS-ICMS.md` (26/12/2026), com a
  reconferência individual em portal oficial de cada UF e município ainda
  pendente: confira a lei vigente antes de usar em produção.
- **Redução informada direto** em `calculateTransition`
  (`reducaoPercent`, `reducaoIbsPercent`, `reducaoCbsPercent`) é aplicada
  sem conferência e declarada como tal. O caminho conferido é resolver
  antes em `resolverMercadoria`/`resolverServico` e passar o percentual
  junto com a meta (`mercadoriaMeta`/`servicoMeta`).
- **Quarentena e divergências**: 2 vínculos NCM estão em quarentena no
  manifesto, com motivo registrado, e cClassTrib sugerido mas não aceito
  na NFS-e não aplica redução. Divergências de contagem entre os anexos
  da LC 214 e a Calculadora RFB estão registradas no manifesto, não
  corrigidas em silêncio.

## Fluxo

```mermaid
flowchart LR
  A[Cenário declarado<br/>regime, operação, valor,<br/>UF, município, ano/mês] --> B{Enquadramento<br/>confirmado?}
  B -- não --> C[Erro ou estado<br/>declarado, sem presumir]
  B -- sim --> D[Motor em src/engines.mjs<br/>+ crédito presumido 2027]
  E[Bases versionadas<br/>data/ + manifesto/hash] --> D
  F[Correlação LC 116 × NBS<br/>injetável, opcional] --> D
  D --> G[Valores em centavos<br/>+ memória de cálculo<br/>+ observacoesLegais]
```

1. Quem chama declara o cenário e o enquadramento. Redução só entra com
   enquadramento confirmado; sem confirmação, o resultado declara o
   estado ou para com erro, nunca presume.
2. `loadCatalogs()` carrega as bases de `data/` e confere o manifesto.
   A correlação LC 116 × NBS é opcional e injetável; sem injeção,
   serviço não recebe enquadramento presumido.
3. O motor calcula em centavos inteiros e devolve valores, memória de
   cálculo e observações legais, incluindo os limites dos atos de
   dezembro/2026 quando o tema aparece.
4. Não há saída para documento fiscal: quem chama usa o número onde
   precisar, conferindo na legislação vigente.

## Onde mora cada coisa

| Arquivo | O que mora nele |
|---|---|
| `src/index.mjs` | Porta de entrada: exporta motores, crédito presumido, dinheiro, `loadBases` e `loadCatalogs` |
| `src/engines.mjs` | Motores de cálculo: regime atual, transição IBS/CBS, Simples e híbrido, MEI/nano, pessoa física, imóveis, contratos/BDI, DIFAL, IRPF/INSS |
| `src/credito-presumido-2027.mjs` | Crédito presumido 2027 declarado, Portarias MF/CGIBS nº 16 e 17/2026 |
| `src/retencao-fonte.mjs` | Módulo avulso de retenção, IN RFB nº 2.356/2026; não exportado pelo índice |
| `src/bases.mjs` | Leitura e consulta das bases, manifesto e hash |
| `src/catalogs.mjs` | Catálogos e resolução de mercadoria/serviço, com injeção opcional da correlação LC 116 × NBS |
| `src/money.mjs` | Dinheiro em centavos inteiros e arredondamento |
| `data/tabelas_rtc.json` | Tabelas da transição e alíquotas 2027 do Ato Conjunto nº 29/2026 |
| `data/estados_icms.json` / `data/municipios_iss.json` | ICMS das 27 UFs e ISS de 30 municípios, com a lei citada |
| `data/bases/` | Base NCM × LC 214, cClassTrib e manifesto com hash, quarentena e divergências |
| `data/CONFERENCIA-ISS-ICMS.md` | Registro datado de conferência das fontes de ISS/ICMS |
| `test/` | Casos-ouro conferidos à mão e testes de presença das notas de limite |
| `exemplos/uso.mjs` | Exemplo executável, `npm run exemplo` |

## Fundamento e fontes (com versão)

- LC 214/2025 compilada (com a LC 227/2026), EC 132/2023, LC 123/2006,
  LC 116/2003, Resolução do Senado nº 61/2026 (CBS de referência de 2027)
  e Ato Conjunto RFB/CGIBS nº 29, de 29/12/2026 (alíquotas CBS/IBS de
  2027: CBS 10,4% sem lei específica, IBS 0,05% + 0,05%, divisões dos
  regimes específicos do art. 5º, redutor de 39,7% da administração
  pública sobre CBS e IBS no art. 6º e arredondamento ao milésimo no
  art. 7º; dado em `data/tabelas_rtc.json`,
  `aliquotas2027AtoConjunto29`, com o PDF oficial do CGIBS citado). O Ato
  não altera calendário de cobrança, Simples, base, crédito ou
  enquadramento. Uso: `calcularAliquotas2027(...)`, ou na transição com
  `regimeEspecifico2027` / `operacaoAdmPublica2027` declarados.
- Vigência: janeiro e fevereiro de 2027 no regime anterior; tributos
  novos de 01/03/2027 (ADIs 8.053/8.071, homologação de 21/12/2026, *ad
  referendum* até 22/12/2026). Chave desligável em
  `data/tabelas_rtc.json` (`vigencia.adiamentoStf2027`) ou por chamada
  (`aplicarAdiamentoStf2027: false`).
- cClassTrib/CST: Informe Técnico 2025.002 **v1.71** (30/10/2026),
  173 códigos, 170 vigentes.
- Base NCM × LC 214 **v2026.12.22**: 906 vínculos, 444 prefixos,
  72 exceções, NCM vigente Siscomex (Resolução Gecex nº 948/2026).
  Vínculos operacionais da Calculadora RFB **1.7.3** (MIT, sem efeito
  vinculante), conferidos contra os anexos da lei.
- Manifesto com hash, contagens, quarentena e divergências:
  `data/bases/manifesto-bases.json` (`catalogs.bases.verificarManifesto()`).
- Atribuições e fronteiras de licença: `NOTICE`.

## Como usar

Num clone deste repositório:

```bash
npm test          # testes, sem rede
npm run exemplo   # exemplos/uso.mjs
```

Como dependência de outro projeto, o import é pelo nome do pacote. Dentro
do clone, troque `'motor-tributario-br'` por `'./src/index.mjs'` (ou o
caminho relativo equivalente).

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
  { ano: 2027, mes: 3, baseCalculo: 20000,
    tributosExcluidosDaBase: { iss: 1000 }, insumosCreditaveis: 4000,
    issAtualIntegral: 1000, irpjCsllMantidos: 1536, regimeOrigem: 'LUCRO_PRESUMIDO' },
  catalogs.rtcTables
);
console.log(reforma.cargaTotalTransicao);
```

### Injetar a correlação LC 116 × NBS

Quem obtiver a base da fonte oficial (Anexo VIII da documentação técnica
RTC do Portal da NFS-e) pode injetá-la. O formato esperado está no
comentário de `loadCatalogs` em `src/catalogs.mjs`; injeção malformada
falha com `TypeError` explicando o formato. O exemplo abaixo usa dados
**fictícios** (item 99.01, redução de 30%), só para mostrar o formato e a
fiação até o cálculo — não é dado do Anexo VIII nem regra fiscal:

```js
const catalogs = loadCatalogs({
  correlacaoServicos: {
    manifesto: { versao_oficial: 'exemplo', publicada_em: '2000-01-01' },
    pares: [{
      item: '99.01', descricao_item: 'Serviço fictício', ctribnac: '990101',
      nbs: '9.9999.99.00', descricao_nbs: 'Espécie fictícia',
      indops: [{ cindop: '100301', local_incidencia_ibs: 'domicílio do adquirente' }],
      alternativas_condicionais: false,
      cclasstribs: [{ codigo: '200052', cst: '200', nome: 'fictício',
        reducao_ibs_pct: 30, reducao_cbs_pct: 30,
        fundamento: 'exemplo', aceito_nfse: true }]
    }]
  }
});

const resolvido = catalogs.resolverServico(
  { itemLc116: '99.01', nbs: '9.9999.99.00', confirmado: true }
);
if (resolvido.erro) throw new Error(resolvido.erro);

const reforma = calculateTransition(
  { ano: 2027, mes: 3, baseCalculo: 100000,
    reducaoIbsPercent: resolvido.reducaoIbsPercent,
    reducaoCbsPercent: resolvido.reducaoCbsPercent,
    servicoMeta: resolvido.servicoMeta },
  catalogs.rtcTables
);
// reforma.ibsCbsLiquido === 7350 (CBS 7.280 + IBS 70, com a redução fictícia)
```

Sem `confirmado: true`, a redução não entra. cClassTrib em quarentena
(`aceito_nfse: false`) nunca aplica redução. O percentual vem sempre da
base injetada, nunca de quem chama.

## Como atualizar

Para trocar alíquota, parâmetro ou regra por conta própria:

1. **Confira na fonte primária** (DOU, Receita Federal, CGIBS, lei
   municipal/estadual). Número de post, resumo ou outra ferramenta não
   entra sem a norma ao lado.
2. **Ache o dono do dado** na tabela [Onde mora cada coisa](#onde-mora-cada-coisa):
   alíquota de transição e Ato nº 29 em `data/tabelas_rtc.json`; ICMS em
   `data/estados_icms.json`; ISS em `data/municipios_iss.json`; NCM e
   cClassTrib em `data/bases/`; regra de cálculo em `src/engines.mjs`;
   crédito presumido em `src/credito-presumido-2027.mjs`.
3. **Edite só o dono**, mantendo a citação da fonte e a vigência junto do
   valor. Se a base tiver manifesto, atualize contagens e hash
   (`catalogs.bases.verificarManifesto()` confere).
4. **Recalcule um exemplo à mão** a partir da norma, linha por linha, e
   grave a conta no comentário do teste. Nunca confira número novo só
   rodando o próprio motor.
5. **Declare o limite** se a norma nova não for computada por inteiro:
   nota em `observacoesLegais` e na seção de limites deste README, com o
   trecho travado por teste de presença quando já houver um.
6. **Rode `npm test` e `npm run exemplo`**, sem rede. Teste vermelho não
   publica.
7. **Publique na `main`** com mensagem dizendo a norma, a data e o que
   mudou. Sem promessa de manutenção: o projeto é por hobby, sem suporte.

## Como os números são conferidos

Casos-ouro fiscais **D01–D25** em `test/casos-ouro-d01-d25.test.mjs`,
cada valor conferido à mão no comentário do teste, mais os casos-ouro
NCM 1–25 e o manifesto com hash em `test/bases-ncm.test.mjs`, e os
catálogos/injeção em `test/catalogos-e-injecao.test.mjs`. Rode
`npm test`, sem rede.

Exceção declarada: o caso fiscal **D20** (item 17.07 da LC 116) depende
do catálogo derivado do Anexo VIII (CC BY-ND) e ficou fora junto com ele.
O que o teste cobre é o mecanismo: sem injeção, o item devolve erro
declarado; com base injetada (fixture sintética), a redução confirmada
chega ao cálculo e a não confirmada não reduz. D13 cobre a parte
distribuída (tabela RTC × IT v1.71).

## Estado do projeto

Entregue como está. Manutenção **por hobby, sem suporte** e sem prazo de
resposta: issue pode ficar sem retorno, e correção de base depende de
conferência na fonte primária. Fork é bem-vindo. Quem precisar de
garantia ou de enquadramento fechado, contrate um profissional.

## Licença e autor

MIT para o código e os dados próprios. Atribuições e carve-outs
(Calculadora RFB sob MIT; Anexo VIII CC BY-ND não distribuído) estão no
`NOTICE`.

Samuel Marques Pinheiro da Silva, auditor fiscal. Sem canal de suporte:
use, confira na lei e adapte no seu fork.
