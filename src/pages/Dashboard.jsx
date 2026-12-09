import { Link } from 'react-router-dom'
import { useDashboard } from '../hooks/useDashboard'
import { useProdutos } from '../hooks/useProdutos'
import { useUsuario } from '../contexts/UsuarioContext'
import { formatDateTime } from '../utils/formatters'
import { tipoMovimentacaoMap } from '../utils/statusMappers'
import { ErrorMessage, Loading } from '../components/Feedback'

const categoryIcons = [
  { match: /fruta|verdura|hort/i, icon: '🥬' },
  { match: /carne|frios|açougue/i, icon: '🥩' },
  { match: /bebida/i, icon: '🥤' },
  { match: /latic|leite|queijo/i, icon: '🥛' },
  { match: /mercearia|grãos|arroz/i, icon: '🥣' },
  { match: /limpeza/i, icon: '🧼' },
  { match: /higiene/i, icon: '🧴' },
]

function categoryIcon(name) {
  return categoryIcons.find(({ match }) => match.test(name))?.icon || '📦'
}

function downloadReport(products) {
  const columns = ['Produto', 'Código de barras', 'Categoria', 'Estoque', 'Preço', 'Status']
  const rows = products.map((product) => [
    product.nome,
    product.codigoBarras,
    product.categoriaNome,
    product.quantidadeEstoque,
    product.preco,
    product.statusEstoque,
  ])
  const csv = [columns, ...rows]
    .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(';'))
    .join('\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'relatorio-de-estoque.csv'
  link.click()
  URL.revokeObjectURL(url)
}

function WeeklyMovementChart({ movements }) {
  const data = [...movements].sort((a, b) => a.data.localeCompare(b.data))
  const totals = data.map((item) => ({
    ...item,
    entradas: Math.max(0, Number(item.totalEntradas) || 0),
    saidas: Math.max(0, Number(item.totalSaidas) || 0),
  }))
  const maximum = Math.max(0, ...totals.flatMap((item) => [item.entradas, item.saidas]))
  const tickStep = Math.max(1, Math.ceil(maximum / 4))
  const chartMaximum = tickStep * 4
  const left = 54
  const right = 700
  const top = 18
  const bottom = 205
  const plotHeight = bottom - top
  const groupWidth = totals.length ? (right - left) / totals.length : 0
  const barWidth = Math.min(22, groupWidth * 0.28)
  const yPosition = (value) => bottom - (value / chartMaximum) * plotHeight

  function formatDay(value) {
    const [year, month, day] = value.split('-').map(Number)
    if (!year || !month || !day) return value
    return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' })
      .format(new Date(year, month - 1, day, 12))
      .replace('.', '')
  }

  return (
    <section className="panel movement-chart-panel">
      <div className="panel-heading chart-heading">
        <div>
          <h2>Movimentações dos últimos 7 dias</h2>
          <p>Entradas e saídas registradas no estoque</p>
        </div>
        <div className="chart-legend" aria-label="Legenda do gráfico">
          <span><i className="legend-entry" />Entradas</span>
          <span><i className="legend-exit" />Saídas</span>
        </div>
      </div>
      {totals.length === 0 ? (
        <p className="panel-empty">Sem dados de movimentação para o período.</p>
      ) : (
        <div className="chart-scroll">
          <svg
            className="movement-chart"
            viewBox="0 0 720 240"
            role="img"
            aria-labelledby="movement-chart-title movement-chart-description"
            preserveAspectRatio="none"
          >
            <title id="movement-chart-title">Entradas e saídas dos últimos sete dias</title>
            <desc id="movement-chart-description">
              Gráfico de barras comparando as quantidades de entradas e saídas por dia.
            </desc>
            {[0, 1, 2, 3, 4].map((tick) => {
              const value = tickStep * tick
              const y = bottom - (tick / 4) * plotHeight
              return (
                <g key={tick}>
                  <line x1={left} y1={y} x2={right} y2={y} className="chart-grid-line" />
                  <text x={left - 10} y={y + 4} textAnchor="end" className="chart-axis-label">
                    {value}
                  </text>
                </g>
              )
            })}
            {totals.map((item, index) => {
              const center = left + groupWidth * (index + 0.5)
              const entryX = center - barWidth - 2
              const exitX = center + 2
              const entryY = yPosition(item.entradas)
              const exitY = yPosition(item.saidas)
              return (
                <g key={`${item.data}-${index}`}>
                  <rect
                    x={entryX}
                    y={entryY}
                    width={barWidth}
                    height={bottom - entryY}
                    rx="4"
                    className="chart-entry-bar"
                  >
                    <title>{`${item.data}: ${item.entradas} entradas`}</title>
                  </rect>
                  <rect
                    x={exitX}
                    y={exitY}
                    width={barWidth}
                    height={bottom - exitY}
                    rx="4"
                    className="chart-exit-bar"
                  >
                    <title>{`${item.data}: ${item.saidas} saídas`}</title>
                  </rect>
                  <text
                    x={center}
                    y={bottom + 22}
                    textAnchor="middle"
                    className="chart-axis-label"
                  >
                    {formatDay(item.data)}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}
    </section>
  )
}

export default function Dashboard() {
  const { dashboard, loading, error, reload } = useDashboard()
  const { produtos, loading: productsLoading, error: productsError, reload: reloadProdutos } = useProdutos()
  const { usuarioAtivo } = useUsuario()

  if (loading || productsLoading) return <Loading />
  if (error) return <ErrorMessage message={error} onRetry={reload} />
  if (productsError) return <ErrorMessage message={productsError} onRetry={reloadProdutos} />
  if (!dashboard) return null

  const total = Number(dashboard.totalProdutos) || 0
  const availablePercent = total ? ((Number(dashboard.disponiveis) / total) * 100).toFixed(1) : '0,0'
  const cards = [
    { label: 'Total de produtos', value: total.toLocaleString('pt-BR'), note: 'Produtos cadastrados', tone: 'neutral' },
    { label: 'Produtos disponíveis', value: Number(dashboard.disponiveis || 0).toLocaleString('pt-BR'), note: `${availablePercent}% do estoque`, tone: 'success' },
    { label: 'Estoque baixo', value: Number(dashboard.estoqueBaixo || 0).toLocaleString('pt-BR'), note: 'Precisam de reposição', tone: 'warning' },
    { label: 'Produtos esgotados', value: Number(dashboard.esgotados || 0).toLocaleString('pt-BR'), note: 'Sem unidades disponíveis', tone: 'danger' },
  ]

  const productsByCategory = produtos.reduce((result, product) => {
    const category = product.categoriaNome || 'Sem categoria'
    result[category] = (result[category] || 0) + 1
    return result
  }, {})
  const categories = Object.entries(productsByCategory).sort((a, b) => b[1] - a[1]).slice(0, 7)
  const recentMovements = (dashboard.movimentacoesRecentes || []).slice(0, 4)
  const weeklyMovements = dashboard.movimentacoesUltimos7Dias || []
  const productById = new Map(produtos.map((product) => [product.idProduto, product]))
  const activeName = usuarioAtivo?.nome || 'Administrador'

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <h1>Olá, {activeName}!</h1>
          <p>Aqui está um resumo do seu estoque hoje.</p>
        </div>
        <button className="button button-primary" type="button" onClick={() => downloadReport(produtos)}>
          Relatório de estoque
        </button>
      </div>

      <div className="metric-grid">
        {cards.map((card) => (
          <article className="metric-card" key={card.label}>
            <span className="metric-label">{card.label}</span>
            <strong className="metric-value">{card.value}</strong>
            <span className={`metric-note ${card.tone}`}>{card.note}</span>
          </article>
        ))}
      </div>

      <WeeklyMovementChart movements={weeklyMovements} />

      <div className="dashboard-panels">
        <section className="panel recent-panel">
          <div className="panel-heading">
            <h2>Movimentações Recentes</h2>
            <Link to="/movimentacoes/historico">Ver todas <span aria-hidden="true">→</span></Link>
          </div>
          {recentMovements.length === 0 ? (
            <p className="panel-empty">Nenhuma movimentação recente.</p>
          ) : (
            <ul className="movement-list">
              {recentMovements.map((movement) => {
                const product = productById.get(movement.idProduto)
                const type = tipoMovimentacaoMap[movement.tipoMovimentacao] || tipoMovimentacaoMap.SAIDA
                const incoming = movement.tipoMovimentacao === 'ENTRADA'
                return (
                  <li className="movement-row" key={movement.movimentacaoId}>
                    <span className="product-thumb">
                      {product?.fotoUrl
                        ? <img src={product.fotoUrl} alt="" />
                        : <span aria-hidden="true">{categoryIcon(product?.categoriaNome || '')}</span>}
                    </span>
                    <span className="movement-product">
                      <strong>{product?.nome || `Produto #${movement.idProduto}`}</strong>
                      <small>{type.label}{movement.motivo ? ` • ${movement.motivo}` : ''}</small>
                    </span>
                    <span className={`movement-quantity ${incoming ? 'success' : 'danger'}`}>
                      {incoming ? '+' : '−'} {movement.quantidade} {product?.unidadeSigla || 'un.'}
                      <small>{formatDateTime(movement.dataHora)}</small>
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="panel category-panel">
          <div className="panel-heading">
            <h2>Resumo do Estoque por Categoria</h2>
            <Link to="/produtos" aria-label="Consultar produtos"> </Link>
          </div>
          {categories.length === 0 ? (
            <p className="panel-empty">Cadastre produtos para ver o resumo por categoria.</p>
          ) : (
            <ul className="category-list">
              {categories.map(([name, count]) => (
                <li key={name}>
                  <span className="category-thumb" aria-hidden="true">{categoryIcon(name)}</span>
                  <span className="category-copy">
                    <strong>{name}</strong>
                    <small>{count} {count === 1 ? 'produto' : 'produtos'}</small>
                  </span>
                  <Link to={`/produtos?categoria=${encodeURIComponent(name)}`} aria-label={`Ver categoria ${name}`}>›</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <footer className="dashboard-banner">
        <div>
          <strong>Controle seu estoque com mais eficiência!</strong>
          <span>Um supermercado sempre organizado e preparado.</span>
        </div>
        <span className="banner-mark" aria-hidden="true">A</span>
      </footer>
    </div>
  )
}
