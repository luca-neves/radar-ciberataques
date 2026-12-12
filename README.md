# Radar de Ciberataques

[**Abrir o painel interativo**](https://luca-neves.github.io/radar-ciberataques/)

Até 11 de dezembro de 2026, a CISA incluiu 342 vulnerabilidades com exploração confirmada no catálogo global KEV. No mesmo período de 2025 foram 234. A diferença é de 108 entradas, ou 46,2% sobre as 234 do ano anterior. Uma falha pode aparecer em muitos ataques.

![Calendário diário e série mensal de entradas no catálogo KEV](docs/01-panorama.png)

## O que foi conferido

Corte de 11/12/2026, das 23h46 às 23h47 de Brasília. A edição 2026.12.11 do catálogo inclui a carga inicial de 2021 e sua expansão em 2022. Dezembro de 2026 ainda estava em andamento.

| Medida | Resultado | Cálculo ou fonte |
|---|---:|---|
| CVEs distintas | 1.826 | JSON e CSV da CISA, sem divergências nos cinco campos comparados |
| Entradas por ano de 2021 a 2026 | 311, 555, 187, 186, 245, 342 | Ano de `dateAdded` |
| Diferença para todo o ano de 2025 | +39,6% | (342 ÷ 245 − 1) × 100 |
| Uso conhecido em campanhas de ransomware | 30 de 342 | `knownRansomwareCampaignUse = Known` em 2026 |
| Intervalo mediano em 2026 | 9 dias | Inclusão no KEV menos publicação no NVD |
| Cobertura NVD e FIRST | 1.826 em cada base | Correspondência por CVE, EPSS de 11/12/2026 |
| Registros rejeitados no KEV | 0 | Contrato Pydantic e chave única no DuckDB |
| Notificações ao CERT.br | 549.162 | Soma de janeiro a novembro de 2026, verificada por categoria |
| Negação de serviço | 120.647 | Categoria DoS no mesmo período |

O identificador CVE-2026-140097, do Vite, aparece no NVD em 30/11 e no KEV em 11/12. Os 11 dias separam dois registros públicos. A data do primeiro ataque é desconhecida. Há casos em que a inclusão precede a publicação, mantidos com sinal negativo. O EPSS estima a probabilidade de exploração nos 30 dias seguintes à pontuação, independentemente do impacto de uma falha.

## Brasil

![Notificações voluntárias ao CERT.br de janeiro a novembro](docs/03-brasil.png)

Na aba Brasil, escolha um mês para ver as categorias ou uma categoria para ver a série mensal. O CERT.br recebe notificações voluntárias. A contagem depende da participação das redes e pode incluir mais de um relato do mesmo incidente. O país de origem é o do IP informado. Os números da imprensa ficam em uma aba separada porque medem universos distintos.

## Reprodução

Use Python 3.12, Node.js 22.12+ com npm e Google Chrome para os testes. Instale as dependências uma vez, na raiz do projeto.

```sh
python -m pip install -r requirements.txt
npm --prefix app ci
```

Para reproduzir o corte sem consultar as fontes novamente, execute um comando.

```sh
python refazer.py
```

O comando executa `python pipeline/processar_dados.py` e o build do Vite. Para abrir localmente, use `npm --prefix app run preview`. O site estático em `app/dist` lê apenas o ano escolhido. Não há agendamento, banco em produção ou chamadas a APIs no navegador.

`dados/corte.json` contém a extração reduzida, os textos de dados do CERT.br e os totais de controle. Em cada linha de `registros` os campos são CVE, fornecedor, produto, inclusão, uso em ransomware, publicação NVD e probabilidade EPSS entre 0 e 1. O arquivo preserva a ordem da CISA para desempate no mesmo dia.

Para uma coleta manual independente, `python pipeline/processar_dados.py --coletar` consulta as fontes e grava os brutos em uma pasta local datada. O JSON e o CSV são conferidos por CVE, fornecedor, produto, data e uso em ransomware. Os arquivos para o painel são gerados em `app/public/dados`. Se o corte versionado já existe, o programa o preserva. Execute `python refazer.py` para voltar ao corte publicado. O período brasileiro, os textos da imprensa e os testes são específicos desta edição.

## Testes e publicação

`python testes/conferir.py` reproduz os dados em pasta temporária, injeta um total incorreto e uma CVE inválida e compara o resultado íntegro ao build. O Chrome sem janela verifica filtros, paginação, intervalos, erros de leitura, retorno ao início, auditoria e largura nas telas de 390, 1280, 1440 e 1920 px. Use `--publico` para testar o GitHub Pages. A publicação usa o ramo `gh-pages` com `.nojekyll`.

## Fontes

- [CISA KEV em JSON](https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json) e [CSV](https://www.cisa.gov/sites/default/files/csv/known_exploited_vulnerabilities.csv). A auditoria registra a versão usada.
- [NVD / NIST](https://services.nvd.nist.gov/rest/json/cves/2.0?hasKev) para publicação e [FIRST EPSS](https://www.first.org/epss/faq) para a estimativa. This product uses data from the NVD API but is not endorsed or certified by the NVD.
- [CERT.br / NIC.br](https://stats.cert.br/incidentes/), [arquivo mensal por tipo](https://stats.cert.br/data/incidentes/2026/tipos-incidente-mensal.txt) e [origens](https://stats.cert.br/data/incidentes/2026/top-cc.txt).
- [Banco Central, seção 2.5](https://www.bcb.gov.br/content/publicacoes/ref/202610/RELESTAB202610-refPub.pdf#page=85). A [seleção de imprensa](app/src/imprensa.ts) inclui links, datas e produtores de cada levantamento.

Código sob [licença MIT](LICENSE). Os dados e a fonte tipográfica mantêm suas respectivas licenças. [Archivo](app/public/Archivo-LICENSE.txt) é servida pelo próprio site.
