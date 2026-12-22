/* DIREÇÃO
Leitores de tecnologia no celular e desktop. Bancada inspirada nos boletins do CERT.br
e no calendário de contribuições do GitHub. Tinta #142d32, papel #fff, fundo #eff3f3,
série #47746f, comparação #bcc8ca, ransomware #b83c28. Archivo e monoespaçada para IDs.
Ler o total, depois cada falha do ano (mês em cima, dias desde a publicação embaixo) e quem
fez o produto. Mês, fornecedor e pontos se filtram na mesma tela. No celular o calendário dá
lugar à ficha mais recente. Recusado: rótulo em caixa alta, cartão com um número só. Só transições de foco. Sem neon ou mapa fictício. */
import { useEffect, useState, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ChevronRight,
  FileCheck2,
  RotateCcw,
  Search,
  X,
  LockKeyhole,
  CalendarDays,
} from 'lucide-react'
import '@fontsource-variable/archivo/index.css'
import './estilo.css'
import { noticias } from './imprensa'
import resumo from '../public/dados/resumo.json'

type Falha = [
  string,
  string,
  string,
  string,
  boolean,
  string | null,
  number | null,
  number | null,
]
const { anos, br, corte } = resumo
const meses = 'Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' ')
const numero = (n: number) =>
  n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const data = (s: string) => s.slice(0, 10).split('-').reverse().join('/')
const chance = (n: number | null) =>
  n === null
    ? 'Sem EPSS'
    : (n * 100).toLocaleString('pt-BR', { maximumFractionDigits: 3 }) + '%'
const plural = (n: number) =>
  n > 730 ? numero(n / 365.25) + ' anos' : numero(n) + (n > 1 ? ' dias' : ' dia')
const POR_PAGINA = 12
const abas = ['Panorama', 'Catálogo', 'Brasil', 'Imprensa']
const inicio = anos.at(-1)![0]
const mesDe = (x: Falha) => Number(x[3].slice(5, 7)) - 1
const tipos: Record<string, string> = {
  Scan: 'Varredura',
  DoS: 'Negação de serviço',
  Fraude: 'Fraude',
  Web: 'Ataque à web',
  Outros: 'Outros',
  Invasão: 'Invasão',
}
function Fonte({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {children} <ArrowUpRight size={15} />
    </a>
  )
}
function Modal({
  titulo,
  fechar,
  children,
}: {
  titulo: string
  fechar: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={fechar}
      onClick={(e) => {
        if (e.target === ref.current) fechar()
      }}
    >
      <div className="miolo">
        <div className="linha">
          <h2>{titulo}</h2>
          <button aria-label="Fechar" onClick={fechar}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Auditoria() {
  return (
    <>
      <p>
        Corte de {data(corte)} · versão {resumo.versao} do catálogo de
        vulnerabilidades exploradas da CISA (KEV).
      </p>
      <h3>Conferência dos arquivos</h3>
      {Object.entries({
        'CISA · contagem declarada': resumo.total,
        'CSV · linhas idênticas nos cinco campos': resumo.csv,
        'DuckDB · CVEs distintas': anos.reduce((n, a) => n + a[1], 0),
        Rejeitados: resumo.rejeitados,
        'NVD · CVEs com publicação': resumo.nvd,
        'FIRST · CVEs com EPSS': resumo.epss,
        'CERT.br · soma mensal e por tipo': br.total,
      }).map(([t, n]) => (
        <div className="par" key={t}>
          {t}
          <b>{numero(n)}</b>
        </div>
      ))}
      <p>
        O pipeline confere identificador, fornecedor, produto, entrada e
        indicação de ransomware. O CERT.br recebe notificações voluntárias. Cada
        mês foi confrontado com o arquivo mensal e cada categoria com o total
        publicado.
      </p>
      <h3>Coletas em horário de Brasília</h3>
      {Object.entries(resumo.links).map(([k, url]) => {
        const d = resumo.coletas[k as keyof typeof resumo.coletas]
        return (
          <div className="par" key={k}>
            <Fonte url={url}>{k}</Fonte>
            <code>
              {data(d)} {d.slice(11, 16)}
            </code>
          </div>
        )
      })}
      <p>
        A imprensa tem datas e links próprios. Os resultados são fixos, sem
        atualização automática.
      </p>
      <Fonte url="https://github.com/luca-neves/radar-ciberataques">
        Dados e código no GitHub
      </Fonte>
    </>
  )
}
function Calendario({
  lista,
  ano,
  selecionar,
}: {
  lista: Falha[]
  ano: number
  selecionar: (m: number) => void
}) {
  const [dia, ver] = useState('')
  const contagem = new Map<string, number>()
  lista.forEach((x) => contagem.set(x[3], (contagem.get(x[3]) || 0) + 1))
  const pontos = Array.from(
    { length: 366 },
    (_, i) => new Date(Date.UTC(ano, 0, i + 1)),
  ).filter((d) => d.getUTCFullYear() === ano)
  return (
    <div className="calendario">
      <div className="linha">
        <b>Entradas por dia em {ano}</b>
        <small>
          {dia
            ? data(dia) + ': ' + (contagem.get(dia) || 0) + ' entradas'
            : contagem.size + ' dias com inclusões'}
        </small>
      </div>
      <div className="grade" onMouseLeave={() => ver('')}>
        {pontos.map((d, i) => {
          const chave = d.toISOString().slice(0, 10),
            n = contagem.get(chave) || 0
          return (
            <i
              key={i}
              title={chave <= corte ? data(chave) + ' · ' + n : undefined}
              onMouseEnter={() => ver(chave <= corte ? chave : '')}
              style={{
                gridRowStart:
                  i === 0 ? ((d.getUTCDay() + 6) % 7) + 1 : undefined,
              }}
              data-n={chave > corte ? 'f' : n >= 6 ? 4 : n >= 3 ? 3 : n}
            />
          )
        })}
      </div>
      <div className="escala">
        {meses.map((m, i) => (
          <button key={m} onClick={() => selecionar(i)}>
            {m}
          </button>
        ))}
      </div>
      <div className="legenda">
        Entradas <i data-n="0" />0<i data-n="1" />1<i data-n="2" />2
        <i data-n="3" />3 a 5<i data-n="4" />
        6+
      </div>
    </div>
  )
}
function Barras({
  valores,
  selecionar,
  ativo = -1,
  anteriores,
}: {
  valores: number[]
  selecionar: (i: number) => void
  ativo?: number
  anteriores?: number[]
}) {
  const max = Math.max(1, ...valores, ...(anteriores || []))
  return (
    <div className="barras">
      {valores.map((n, i) => (
        <button
          key={i}
          aria-label={meses[i] + ' · ' + numero(n)}
          aria-pressed={ativo === i}
          onClick={() => selecionar(i)}
        >
          <div className="hastes">
            {anteriores && (
              <i
                className="anterior"
                style={{ height: (anteriores[i] * 100) / max + '%' }}
              />
            )}
            <i style={{ height: (n * 100) / max + '%' }}>
              <strong>{numero(n)}</strong>
            </i>
          </div>
          <span>{meses[i]}</span>
          {anteriores && <small>{anteriores[i]}</small>}
        </button>
      ))}
    </div>
  )
}
const REGUAS: [number, string][] = [
  [0, 'mesmo dia'],
  [7, '1 semana'],
  [30, '1 mês'],
  [365, '1 ano'],
  [1825, '5 anos'],
]
/** Um ponto por falha: dia de entrada na horizontal, dias desde a publicação no NVD na vertical (escala logarítmica). */
function Pontos({
  lista,
  dentro,
  abrir,
}: {
  lista: Falha[]
  dentro: Set<string>
  abrir: (x: Falha) => void
}) {
  const ref = useRef<HTMLDivElement>(null),
    [largura, medir] = useState(900),
    [sobre, passar] = useState<Falha | null>(null)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => medir(e.contentRect.width))
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [])
  const eixo = largura < 560 ? 74 : 84,
    altura = 300,
    fundo = altura - 34,
    raio = largura < 560 ? 3 : 4,
    util = largura - eixo
  const teto = Math.log10(1 + Math.max(1825, ...lista.map((x) => x[7] ?? 0)))
  const y = (d: number) => fundo - (Math.log10(1 + d) / teto) * (fundo - 14)
  const vizinhos = new Map<string, number>()
  const pontos = lista
    .filter((x) => x[7] !== null)
    .map((x) => {
      const [a, m, d] = x[3].split('-').map(Number),
        noMes = new Date(Date.UTC(a, m, 0)).getUTCDate(),
        py = x[7]! < 0 ? altura - 10 : y(x[7]!)
      // Falhas do mesmo dia e da mesma altura ficam lado a lado, sem passar da borda
      const chave = x[3] + '|' + Math.round(py / (raio * 1.6)),
        k = vizinhos.get(chave) || 0
      vizinhos.set(chave, k + 1)
      const px = eixo + ((m - 1 + (d - 0.5) / noMes) / 12) * util
      const desvio = Math.ceil(k / 2) * (k % 2 ? 1 : -1) * raio * 1.7
      return {
        x,
        px: Math.min(largura - raio - 1, Math.max(eixo + raio, px + desvio)),
        py,
      }
    })
    .sort((a, b) => Number(dentro.has(a.x[0])) - Number(dentro.has(b.x[0])))
  return (
    <div className="pontos" ref={ref}>
      <svg
        width={largura}
        height={altura}
        role="img"
        aria-label="Uma marca por falha, pelo dia de entrada e pelos dias desde a publicação. A mesma lista está na aba Catálogo."
        onMouseLeave={() => passar(null)}
      >
        {REGUAS.map(([d, nome]) => (
          <g key={d}>
            <line x1={eixo} x2={largura} y1={y(d)} y2={y(d)} />
            <text x={eixo - 9} y={y(d) + 4} textAnchor="end">
              {nome}
            </text>
          </g>
        ))}
        <text x={eixo - 9} y={altura - 6} textAnchor="end">
          antes
        </text>
        {pontos.map(({ x, px, py }) => (
          <circle
            key={x[0]}
            cx={px}
            cy={py}
            r={sobre === x ? raio + 2 : raio}
            className={(dentro.has(x[0]) ? 'dentro' : '') + (x[4] ? ' resgate' : '')}
            onMouseEnter={() => passar(x)}
            onClick={() => abrir(x)}
          />
        ))}
      </svg>
      <p className="leitura">
        {sobre ? (
          <>
            <b>{sobre[0]}</b> {sobre[1]}, {sobre[2]}. Entrou em {data(sobre[3])},{' '}
            {sobre[7]! < 0
              ? 'antes da publicação no NVD'
              : sobre[7] === 0
                ? 'no dia da publicação'
                : sobre[7] === 1
                  ? '1 dia depois da publicação'
                  : numero(sobre[7]!) + ' dias depois da publicação'}
            .
          </>
        ) : (
          <>
            <i className="dentro" /> falha <i className="resgate" /> com uso
            conhecido em ransomware. Clique num ponto para abrir a ficha.
          </>
        )}
      </p>
    </div>
  )
}
function Ranking({
  itens,
  escolher,
  ativo,
}: {
  itens: [string, number][]
  escolher: (s: string) => void
  ativo?: string
}) {
  return (
    <div className="ranking">
      {itens.map(([nome, n]) => (
        <button
          aria-pressed={ativo === nome}
          key={nome}
          onClick={() => escolher(nome)}
        >
          <span>{nome}</span>
          <div>
            <i style={{ width: (n * 100) / itens[0][1] + '%' }} />
          </div>
          <b>{numero(n)}</b>
        </button>
      ))}
    </div>
  )
}
function Brasil() {
  const [tipo, mudar] = useState(''),
    [mes, marcar] = useState(-1)
  const serie = br.meses.map((x) =>
    tipo ? (x.tipos as Record<string, number>)[tipo] : x.total,
  )
  const itens = Object.entries(mes < 0 ? br.totais : br.meses[mes].tipos).sort(
    (a, b) => b[1] - a[1],
  )
  return (
    <>
      <section className="faixa brasil">
        <div>
          <label>CERT.br, janeiro a novembro de 2026</label>
          <strong>{numero(br.total)}</strong>
          <h2>notificações voluntárias de incidentes</h2>
        </div>
        <div>
          <label>Endereços de origem</label>
          <h2>{numero(br.origem)} registros com IP do Brasil</h2>
          <p>
            {numero((br.origem * 100) / br.total)}% das notificações. A
            localização do endereço IP não identifica a nacionalidade do autor
            nem a localização da vítima.
          </p>
        </div>
      </section>
      <div className="colunas">
        <section>
          <label>Notificações por mês em 2026</label>
          <div className="linha">
            <h2>
              {tipo || 'Todos os tipos'}:{' '}
              {numero(serie.reduce((n, x) => n + x, 0))}
            </h2>
            {tipo && (
              <button onClick={() => mudar('')}>
                Todos <X size={15} />
              </button>
            )}
          </div>
          <Barras
            valores={serie}
            ativo={mes}
            selecionar={(i) => marcar(mes === i ? -1 : i)}
          />
          <p>Selecione um mês para ver a composição por tipo.</p>
        </section>
        <section>
          <label>Tipos de incidente</label>
          <div className="linha">
            <h2>{mes < 0 ? 'Janeiro a novembro' : meses[mes] + ' de 2026'}</h2>
            {mes >= 0 && (
              <button onClick={() => marcar(-1)}>Período inteiro</button>
            )}
          </div>
          <Ranking
            itens={itens}
            ativo={tipo}
            escolher={(s) => mudar(s === tipo ? '' : s)}
          />
          <p>Selecione uma categoria para ver a série mensal.</p>
        </section>
      </div>
      <section>
        <h2>Cada tipo, de janeiro a novembro</h2>
        <p>
          O CERT.br recebe comunicações de equipes de segurança, administradores
          de redes e usuários. Um mesmo incidente pode gerar várias
          notificações. A participação é voluntária e a série não cobre todos os
          ataques ao país. Cada gráfico tem a própria escala.
        </p>
        <div className="tipos">
          {Object.entries(br.totais)
            .sort((a, b) => b[1] - a[1])
            .map(([k, total]) => {
              const v = br.meses.map((x) => (x.tipos as Record<string, number>)[k])
              const topo = Math.max(...v),
                pico = v.indexOf(topo)
              return (
                <div key={k}>
                  <b>{tipos[k]}</b>
                  <small>
                    {numero(total)} no período, pico em {meses[pico].toLowerCase()}{' '}
                    com {numero(topo)}
                  </small>
                  <div className="mini" role="img" aria-label={v.map((n, i) => meses[i] + ' ' + numero(n)).join(', ')}>
                    {v.map((n, i) => (
                      <i
                        key={i}
                        title={meses[i] + ': ' + numero(n)}
                        className={i === pico ? 'pico' : ''}
                        style={{ height: Math.max(1, (n * 100) / topo) + '%' }}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
        </div>
        <Fonte url="https://stats.cert.br/incidentes/">
          Estatísticas do CERT.br / NIC.br
        </Fonte>
      </section>
    </>
  )
}
function Imprensa() {
  return (
    <>
      <div className="titulo">
        <label>Brasil, fontes secundárias</label>
        <h1>O que a imprensa reportou</h1>
        <p>
          Cada levantamento tem período, unidade e cobertura próprios. Os
          valores não podem ser somados.
        </p>
      </div>
      <div className="materias">
        {noticias.map(([n, medida, periodo, texto, veiculo, dia, url]) => (
          <section key={url}>
            <label>{periodo}</label>
            <strong>{n}</strong>
            <h2>{medida}</h2>
            <p>{texto}</p>
            <div className="par">
              <Fonte url={url}>{veiculo}</Fonte>
              {dia}
            </div>
          </section>
        ))}
      </div>
      <p>
        <Fonte url="https://www.bcb.gov.br/content/publicacoes/ref/202610/RELESTAB202610-refPub.pdf#page=85">
          Banco Central · Relatório de Estabilidade Financeira, seção 2.5
        </Fonte>
      </p>
    </>
  )
}
function Ficha({ x }: { x: Falha }) {
  return (
    <>
      <h3>
        {x[1]} · {x[2]}
      </h3>
      {Object.entries({
        'Publicação no NVD': x[5] ? data(x[5]) : 'Sem data',
        'Inclusão no KEV': data(x[3]),
        Intervalo: x[7] === null ? 'Sem data' : x[7] + ' dias',
        Ransomware: x[4] ? 'Uso conhecido' : 'Uso desconhecido',
        ['EPSS · ' + data(resumo.diaEpss)]: chance(x[6]),
      }).map(([t, n]) => (
        <div className="par" key={t}>
          {t}
          <b>{n}</b>
        </div>
      ))}
      <p>
        O intervalo mede a diferença entre datas de registro. Valores negativos
        indicam inclusão antes da data de publicação informada pelo NVD. A data
        do primeiro ataque é desconhecida.
      </p>
      <p>
        O EPSS estima a probabilidade de exploração nos 30 dias seguintes à
        pontuação. Não mede impacto.
      </p>
      <Fonte url={'https://nvd.nist.gov/vuln/detail/' + x[0]}>
        Registro no NVD
      </Fonte>
    </>
  )
}
function App() {
  const [aba, mudar] = useState(0),
    [ano, setAno] = useState(inicio),
    [lista, receber] = useState<Falha[]>([]),
    [erro, falhou] = useState(false)
  const [busca, buscar] = useState(''),
    [mes, marcar] = useState(-1),
    [uso, filtrar] = useState(false),
    [grupo, agrupar] = useState<1 | 2>(1)
  const [alvo, escolher] = useState(''),
    [pagina, paginar] = useState(0),
    [ficha, abrir] = useState<Falha | null>(null),
    [aud, ver] = useState(false)
  const [faixa, delimitar] = useState(''),
    [tentativa, tentar] = useState(0)
  useEffect(() => {
    let atual = true
    falhou(false)
    fetch('./dados/' + ano + '.json')
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then((v: Falha[]) => {
        if (v.length !== anos.find((a) => a[0] === ano)![1]) throw Error()
        if (atual) receber(v)
      })
      .catch(() => {
        if (atual) falhou(true)
      })
    return () => {
      atual = false
    }
  }, [ano, tentativa])
  function limpar() {
    marcar(-1)
    filtrar(false)
    escolher('')
    buscar('')
    paginar(0)
    delimitar('')
  }
  function navegar(i: number) {
    mudar(i)
    window.scrollTo(0, 0)
  }
  function inicioGeral() {
    setAno(inicio)
    limpar()
    agrupar(1)
    navegar(0)
  }
  const parcial = ano === inicio
  const anterior = parcial ? resumo.comparavel : anos.find((a) => a[0] === ano - 1)?.[1]
  const resgate = lista.filter((x) => x[4]).length
  const ultima = lista[0]
  const exibindo = ultima && ultima[3].startsWith(String(ano))
  const casa = (x: Falha) =>
    x.slice(0, 3).join(' ').toLowerCase().includes(busca.toLowerCase().trim())
  const base = lista.filter(
    (x) =>
      (mes < 0 || mesDe(x) === mes) &&
      (!uso || x[4]) &&
      (!alvo || x[grupo] === alvo) &&
      casa(x),
  )
  // Cada controle ignora só o próprio filtro: o mês mostra o ano inteiro, o ranking mostra todos os nomes
  const valores = meses.map(
    (_, i) =>
      lista.filter(
        (x) =>
          mesDe(x) === i && (!uso || x[4]) && (!alvo || x[grupo] === alvo) && casa(x),
      ).length,
  )
  const contar = new Map<string, number>()
  lista
    .filter((x) => (mes < 0 || mesDe(x) === mes) && (!uso || x[4]) && casa(x))
    .forEach((x) => contar.set(x[grupo], (contar.get(x[grupo]) || 0) + 1))
  const top = Array.from(contar)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
  const intervalo = (x: Falha) =>
    x[7] === null
      ? 'Sem data'
      : x[7] < 0
        ? 'Antes'
        : x[7] === 0
          ? 'Mesmo dia'
          : x[7] <= 7
            ? '1 a 7 dias'
            : x[7] <= 30
              ? '8 a 30 dias'
              : x[7] <= 365
                ? '31 a 365 dias'
                : 'Mais de 1 ano'
  const filtrada = base.filter((x) => !faixa || intervalo(x) === faixa)
  const dias = base
    .flatMap((x) => (x[7] === null ? [] : [x[7]]))
    .sort((a, b) => a - b)
  const cortes = [
    'Antes',
    'Mesmo dia',
    '1 a 7 dias',
    '8 a 30 dias',
    '31 a 365 dias',
    'Mais de 1 ano',
    'Sem data',
  ]
    .map((s): [string, number] => [
      s,
      base.filter((x) => intervalo(x) === s).length,
    ])
    .filter((a) => a[1] > 0)
    .sort((a, b) => b[1] - a[1])
  const meio = dias.length
    ? (dias[Math.floor((dias.length - 1) / 2)] + dias[Math.floor(dias.length / 2)]) / 2
    : null
  const recorte = [alvo, mes >= 0 && meses[mes], uso && 'ransomware', busca.trim() && `“${busca.trim()}”`]
    .filter(Boolean)
    .join(', ')
  const frase =
    meio === null
      ? 'Nenhuma falha com data de publicação neste recorte'
      : dias.length === 1
        ? '1 falha neste recorte'
        : meio <= 0
        ? `Metade das ${numero(dias.length)} falhas entrou no catálogo até o dia da publicação`
        : `Metade das ${numero(dias.length)} falhas entrou no catálogo em até ${plural(meio)} da publicação`
  function detalhar(i: number, r: boolean) {
    limpar()
    marcar(i)
    filtrar(r)
    navegar(1)
  }
  return (
    <>
      <header>
        <div className="barra">
          <button
            className="marca"
            onClick={inicioGeral}
            aria-label="Voltar ao início"
          >
            <img src="./radar.svg" alt="" />
            Radar de Ciberataques
          </button>
          <nav>
            {abas.map((a, i) => (
              <button
                key={a}
                aria-pressed={aba === i}
                onClick={() => navegar(i)}
              >
                {a}
              </button>
            ))}
          </nav>
          <button className="aud" onClick={() => ver(true)}>
            <FileCheck2 size={17} />
            Auditoria
          </button>
        </div>
      </header>
      <main>
        <div className="controle">
          <span>
            <CalendarDays size={16} /> Corte de {data(corte)}{' '}
            <span className="longo"><a href="./index.html">Reportagem de 2026</a></span>
          </span>
          <button onClick={inicioGeral}>
            <RotateCcw size={15} />
            Início
          </button>
        </div>
        {aba < 2 && (
          <>
            <div className="anos">
              <div>
                <label>Catálogo KEV da CISA, versão {resumo.versao}</label>
                <h1>
                  {aba === 0
                    ? 'Falhas com exploração confirmada'
                    : 'Catálogo de vulnerabilidades'}
                </h1>
              </div>
              <div className="botoes">
                {anos.map(([a, n]) => (
                  <button
                    key={a}
                    aria-pressed={ano === a}
                    onClick={() => {
                      limpar()
                      setAno(a)
                    }}
                  >
                    {a}
                    <small>{numero(n)}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="nota">
              Entradas no catálogo global por ano. 2021 e 2022 incluem a carga
              inicial. {inicio} em andamento.
            </div>
            {erro ? (
              <section role="alert">
                Não foi possível abrir os dados.{' '}
                <button onClick={() => tentar(tentativa + 1)}>
                  Tentar novamente
                </button>
              </section>
            ) : !exibindo ? (
              <section>Carregando {ano}…</section>
            ) : aba === 0 ? (
              <>
                <section className="faixa">
                  <div className="total">
                    <label>
                      {parcial ? 'Entradas até ' + data(corte) : 'Entradas em ' + ano}
                    </label>
                    <strong>{numero(lista.length)}</strong>
                    {anterior ? (
                      <div>
                        <b>
                          {lista.length > anterior ? '+' : ''}
                          {numero(100 * (lista.length / anterior - 1))}%
                        </b>{' '}
                        sobre {anterior} {parcial ? 'até ' + data(corte).slice(0, 6) + (ano - 1) : 'em ' + (ano - 1)}
                      </div>
                    ) : (
                      <div>Catálogo lançado em novembro</div>
                    )}
                  </div>
                  <Calendario
                    lista={lista}
                    ano={ano}
                    selecionar={(i) => marcar(mes === i ? -1 : i)}
                  />
                  <div className="destaque">
                    <button onClick={() => detalhar(-1, true)}>
                      <LockKeyhole size={18} />
                      <b>{resgate}</b> com uso conhecido em ransomware{' '}
                      <ChevronRight size={16} />
                    </button>
                    <button onClick={() => abrir(ultima)}>
                      <label>Inclusão mais recente, {data(ultima[3])}</label>
                      <b>{ultima[2]}</b>
                      <code>
                        {ultima[0]} <ArrowUpRight size={15} />
                      </code>
                    </button>
                  </div>
                </section>
                <div className="colunas panorama">
                  <section>
                    <div className="linha">
                      <div>
                        <h2 id="frase">{frase}</h2>
                        <p>
                          {recorte ? <b>{recorte}. </b> : null}
                          Entradas por mês em cima. Embaixo, cada falha pelo dia
                          de entrada e pelo tempo desde a publicação no NVD.
                          {parcial ? ' Dezembro vai até o dia ' + corte.slice(8, 10) + '.' : ''}
                        </p>
                      </div>
                      <div className="acoes">
                        {recorte && <button onClick={limpar}>Limpar</button>}
                        <button id="ir-catalogo" onClick={() => navegar(1)}>
                          Ver {numero(base.length)} no catálogo
                        </button>
                      </div>
                    </div>
                    <Barras
                      valores={valores}
                      ativo={mes}
                      selecionar={(i) => marcar(mes === i ? -1 : i)}
                    />
                    <Pontos
                      lista={lista}
                      dentro={new Set(base.map((x) => x[0]))}
                      abrir={abrir}
                    />
                  </section>
                  <section>
                    <div className="linha">
                      <h2>Quem mais aparece{mes >= 0 ? ' em ' + meses[mes].toLowerCase() : ''}</h2>
                      <div className="alternar">
                        {[1, 2].map((i) => (
                          <button
                            key={i}
                            aria-pressed={grupo === i}
                            onClick={() => {
                              agrupar(i as 1 | 2)
                              escolher('')
                              paginar(0)
                            }}
                          >
                            {i === 1 ? 'Fornecedores' : 'Produtos'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Ranking
                      itens={top}
                      ativo={alvo}
                      escolher={(s) => escolher(s === alvo ? '' : s)}
                    />
                  </section>
                </div>
              </>
            ) : (
              <>
                <section className="filtros">
                  <div className="campo">
                    <Search size={18} />
                    <input
                      aria-label="Buscar"
                      placeholder="CVE, fornecedor ou produto"
                      value={busca}
                      onChange={(e) => {
                        buscar(e.target.value)
                        paginar(0)
                        delimitar('')
                      }}
                    />
                  </div>
                  <select
                    value={mes}
                    aria-label="Mês"
                    onChange={(e) => {
                      marcar(+e.target.value)
                      paginar(0)
                      delimitar('')
                    }}
                  >
                    <option value={-1}>Todos os meses</option>
                    {meses.map((m, i) => (
                      <option key={i} value={i}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <button
                    className="resgate"
                    aria-pressed={uso}
                    onClick={() => {
                      filtrar(!uso)
                      paginar(0)
                      delimitar('')
                    }}
                  >
                    <LockKeyhole size={16} />
                    Ransomware
                  </button>
                  {alvo && (
                    <button
                      onClick={() => {
                        escolher('')
                        paginar(0)
                        delimitar('')
                      }}
                    >
                      {alvo}
                      <X size={16} />
                    </button>
                  )}
                  <button onClick={limpar}>Limpar filtros</button>
                </section>
                <div className="colunas catalogo">
                  <section>
                    <div className="linha">
                      <h2>{numero(filtrada.length)} resultados</h2>
                      <small>EPSS de {data(resumo.diaEpss)}</small>
                    </div>
                    <div className="registro cab">
                      <span>Identificador</span>
                      <span>Fornecedor / produto</span>
                      <span>Entrada</span>
                      <span>Dias</span>
                      <span>EPSS</span>
                    </div>
                    {filtrada.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).map((x) => (
                      <button
                        className="registro"
                        key={x[0]}
                        onClick={() => abrir(x)}
                      >
                        <code>
                          {x[0]}{' '}
                          {x[4] && (
                            <LockKeyhole
                              className="vermelho"
                              aria-label="Ransomware conhecido"
                              size={14}
                            />
                          )}
                        </code>
                        <div>
                          {x[1]}
                          <small>{x[2]}</small>
                        </div>
                        <span>{data(x[3])}</span>
                        <span>{x[7] ?? '—'}</span>
                        <b className="epss">
                          {chance(x[6])}
                          <i style={{ width: (x[6] ?? 0) * 100 + '%' }} />
                        </b>
                      </button>
                    ))}
                    {!filtrada.length ? (
                      <p>
                        Nenhuma falha nesse recorte.{' '}
                        <button onClick={limpar}>Limpar filtros</button>
                      </p>
                    ) : (
                      <div className="linha paginas">
                        <button
                          disabled={!pagina}
                          onClick={() => paginar(pagina - 1)}
                        >
                          Anterior
                        </button>
                        {pagina + 1} / {Math.ceil(filtrada.length / POR_PAGINA)}
                        <button
                          disabled={(pagina + 1) * POR_PAGINA >= filtrada.length}
                          onClick={() => paginar(pagina + 1)}
                        >
                          Próxima
                        </button>
                      </div>
                    )}
                  </section>
                  <section>
                    <label>Da publicação no NVD à entrada no KEV</label>
                    <h2>Mediana de {meio === null ? 'sem data' : plural(meio)}</h2>
                    <p>
                      Distribuição das {base.length} falhas antes do filtro de
                      intervalo. Selecione uma faixa para filtrar a lista.
                    </p>
                    <Ranking
                      itens={cortes}
                      ativo={faixa}
                      escolher={(s) => {
                        delimitar(s === faixa ? '' : s)
                        paginar(0)
                      }}
                    />
                    <p>
                      “Antes” indica entrada no catálogo anterior à publicação
                      no NVD. O intervalo não informa a data do primeiro ataque.
                    </p>
                    <p>
                      <LockKeyhole size={14} className="vermelho" /> Uso
                      conhecido em ransomware. Sem marca, o uso é desconhecido.
                    </p>
                    <p>
                      <Fonte url="https://www.first.org/epss/faq">EPSS</Fonte>:
                      probabilidade estimada de exploração nos 30 dias seguintes
                      à pontuação.
                    </p>
                  </section>
                </div>
              </>
            )}
          </>
        )}
        {aba === 2 && <Brasil />}
        {aba === 3 && <Imprensa />}
        <footer>
          <span>Radar de Ciberataques, {data(corte)}</span>
          <Fonte url="https://github.com/luca-neves/radar-ciberataques">
            GitHub
          </Fonte>
        </footer>
      </main>
      {aud && (
        <Modal titulo="Auditoria dos dados" fechar={() => ver(false)}>
          <Auditoria />
        </Modal>
      )}
      {ficha && (
        <Modal titulo={ficha[0]} fechar={() => abrir(null)}>
          <Ficha x={ficha} />
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
