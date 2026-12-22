# Ciberataques no Brasil em 2026

Reportagem de dados com corte em 12/12/2026. A página de entrada reúne a série de notificações brasileiras, a circulação de notícias e os indicadores internacionais. O catálogo técnico da edição de 11/12 foi preservado em `catalogo.html`.

![Abertura e arquivo de imprensa](docs/edicao-2026.png)

## O que mudou

- A [cronologia](dados/casos.json) reúne 23 fichas por marco de 2026, inclusive fatos de 2025 divulgados depois. As datas complementares, os limites da evidência e as fontes de cada ficha ficam separados. A galeria reúne 23 recortes de imprensa e comunicados.
- A [série de imprensa especializada](dados/imprensa.json) cobre 21.576 títulos de janeiro a novembro de 2025 e de 2026. Uma expressão comum no título selecionou 397 e 353 URLs nos dois anos. Em novembro, 27 e 56. Notícias internacionais, alertas e estudos também entram. A unidade é a publicação, com frequência por mil títulos. As menções a IA e conflitos estão associadas às URLs. O Metrópoles tem seleção e denominador próprios.
- Para reproduzir o recorte quantitativo dos quatro veículos, rode `python pipeline/imprensa.py`. Os arquivos públicos do WordPress ficam em `local/imprensa/` e o resultado em `local/imprensa-nova.json`. Compare com o corte congelado antes de atualizar.
- Até setembro, a [ANPD, p. 37](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/outros-documentos-e-publicacoes-institucionais/balanco-anpd-6-anos.pdf/@@display-file/file#page=37) registrou 321 e 423 comunicações. No mesmo intervalo o CERT.br recebeu 340.933 e 472.259 notificações. As séries têm universos próprios.

- No primeiro semestre, os ataques DDoS monitorados pela NETSCOUT passaram de 8.062.971 para 9.146.021 no mundo e de 550.550 para 487.415 no Brasil. Os links dos dois relatórios e das duas referências nacionais estão em [fontes.json](dados/fontes.json).
- De janeiro a novembro de 2025 e 2026, 85 de 117.167 e 89 de 129.103 endereços do Metrópoles atenderam à seleção de segurança digital. Os títulos com expressões diretas sobre ataques passaram de 72 para 56. Não há inferência sobre o conjunto da imprensa.
- [Dados de apuração](dados/apuracao.json) traz os totais e hashes por mês, as 180 URLs candidatas com data e termos encontrados, as séries mensais do CERT.br e as contagens de conflitos distintos do UCDP/PRIO 26.1. As colunas do CERT.br seguem a ordem total, DoS, fraude, invasão, outros, varredura e web. Em 2022 o rodapé anual supera a soma mensal em 77 na categoria Outros. Só as linhas mensais entram na série.
- O panorama global distingue as amostras de percepção do Fórum Econômico Mundial e os eventos observados. As associações com IA e conflitos são exploratórias. A data de uma edição pode ser posterior à coleta.

## Reprodução

Com as dependências abaixo, rode `python refazer.py` e `python testes/conferir.py`. O arquivo `app/dist/index.html` abre offline. Para acessar também o catálogo e o retorno à reportagem, use `npm --prefix app run preview`. A reportagem é montada pelo Python com HTML, CSS, JavaScript, fonte e recortes incorporados. Os arquivos do catálogo continuam no Vite. Não há rotina automática.

Para reconsultar as fontes sem alterar o corte, instale também `beautifulsoup4==4.15.0` e execute em ordem `python pipeline/coleta.py`, `python pipeline/validar_noticias.py` e `python pipeline/apurar.py`. Os brutos ficam em `local/bruto`. Só o que falta é baixado. A apuração nova fica em `local/apuracao-nova.json`. Uma revisão dos índices originais pode alterar a contagem e exige comparação com o corte preservado. Os números de relatórios e recortes de imprensa são curadoria manual. As imagens e matérias pertencem aos veículos citados.

## Anexo técnico de 11/12/2026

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

O comando executa `python pipeline/processar_dados.py` e o build do Vite. Para abrir localmente, use `npm --prefix app run preview`. O catálogo técnico em `app/dist` lê apenas o ano escolhido. Não há agendamento, banco em produção ou chamadas a APIs no navegador.

`dados/corte.json` contém a extração reduzida, os textos de dados do CERT.br e os totais de controle. Em cada linha de `registros` os campos são CVE, fornecedor, produto, inclusão, uso em ransomware, publicação NVD e probabilidade EPSS entre 0 e 1. O arquivo preserva a ordem da CISA para desempate no mesmo dia.

Para uma coleta manual independente, `python pipeline/processar_dados.py --coletar` consulta as fontes e grava os brutos em uma pasta local datada. O JSON e o CSV são conferidos por CVE, fornecedor, produto, data e uso em ransomware. Os arquivos para o painel são gerados em `app/public/dados`. Se o corte versionado já existe, o programa o preserva. Execute `python refazer.py` para voltar ao corte publicado. O período brasileiro, os textos da imprensa e os testes são específicos desta edição.

## Testes do catálogo e publicação

`python testes/conferir.py` reproduz os dados em pasta temporária, injeta um total incorreto e uma CVE inválida e compara o resultado íntegro ao build. O Chrome sem janela verifica filtros, paginação, intervalos, erros de leitura, retorno ao início, auditoria e largura nas telas de 390, 1280, 1440 e 1920 px. Use `--publico` para testar o GitHub Pages. A publicação usa o ramo `gh-pages` com `.nojekyll`.

## Fontes

- [CISA KEV em JSON](https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json) e [CSV](https://www.cisa.gov/sites/default/files/csv/known_exploited_vulnerabilities.csv). A auditoria registra a versão usada.
- [NVD / NIST](https://services.nvd.nist.gov/rest/json/cves/2.0?hasKev) para publicação e [FIRST EPSS](https://www.first.org/epss/faq) para a estimativa. This product uses data from the NVD API but is not endorsed or certified by the NVD.
- [CERT.br / NIC.br](https://stats.cert.br/incidentes/), [arquivo mensal por tipo](https://stats.cert.br/data/incidentes/2026/tipos-incidente-mensal.txt) e [origens](https://stats.cert.br/data/incidentes/2026/top-cc.txt).
- [Banco Central, seção 2.5](https://www.bcb.gov.br/content/publicacoes/ref/202610/RELESTAB202610-refPub.pdf#page=85). A [seleção de imprensa](app/src/imprensa.ts) inclui links, datas e produtores de cada levantamento.

Código sob [licença MIT](LICENSE). Os dados e a fonte tipográfica mantêm suas respectivas licenças. [Archivo](app/public/Archivo-LICENSE.txt) é servida pelo próprio site.
