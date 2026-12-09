import { Link, useLocation } from 'react-router-dom'
import { useUsuario } from '../contexts/UsuarioContext'

const currentDate = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
}).format(new Date())

const navigation = [
  { to: '/', label: 'Visão Geral', icon: '▣', end: true },
  { to: '/produtos', label: 'Consultar Estoque', icon: '▤' },
  { to: '/produtos?busca=codigo', label: 'Consultar por Código', icon: '▥' },
  { to: '/produtos?modo=cadastro', label: 'Cadastrar Produtos', icon: '＋' },
  { to: '/movimentacoes', label: 'Entrada e Saída', icon: '⇄' },
  { to: '/produtos?status=alerta', label: 'Estoque Baixo e Vencidos', icon: '⚑' },
  { to: '/movimentacoes/historico', label: 'Histórico de Movimentações', icon: '◷' },
]

export default function AppLayout({ children }) {
  const { usuarios, usuarioAtivoId, usuarioAtivo, setUsuarioAtivoId } = useUsuario()
  const location = useLocation()
  const profile = usuarioAtivo?.perfil || 'Acesso administrativo'

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="Amarelinho - visão geral">
          <span className="brand-mark">A</span>
          <span className="brand-copy">
            <strong>AMARELINHO</strong>
            <small>GESTÃO DE ESTOQUE</small>
          </span>
        </Link>

        <span className="nav-caption">MENU PRINCIPAL</span>
        <nav className="main-nav" aria-label="Navegação principal">
          {navigation.map((item) => (
            <Link key={item.label} to={item.to} className={`nav-link${isNavigationActive(item, location) ? ' active' : ''}`}>
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <Link to="/configuracoes" className={`nav-link${location.pathname === '/configuracoes' ? ' active' : ''}`}>
            <span className="nav-icon" aria-hidden="true">⚙</span>
            <span>Configurações</span>
          </Link>
          <div className="sidebar-user">
            <span className="avatar">{usuarioAtivo?.nome?.slice(0, 1).toUpperCase() || 'A'}</span>
            <span className="user-copy">
              <strong>{usuarioAtivo?.nome || 'Administrador'}</strong>
              <small>{profile}</small>
            </span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <span className="current-date">{currentDate}</span>
          <label className="profile-picker">
            <span className="avatar">{usuarioAtivo?.nome?.slice(0, 1).toUpperCase() || 'A'}</span>
            <span className="user-copy">
              <strong>{usuarioAtivo?.nome || 'Administrador'}</strong>
              <small>{profile}</small>
            </span>
            <select
              aria-label="Selecionar operador ativo"
              value={usuarioAtivoId || ''}
              onChange={(event) => setUsuarioAtivoId(event.target.value)}
            >
              <option value="">Selecionar operador</option>
              {usuarios.map((usuario) => (
                <option key={usuario.idUsuario} value={usuario.idUsuario}>
                  {usuario.nome}
                </option>
              ))}
            </select>
          </label>
        </header>
        <section className="content">{children}</section>
      </main>
    </div>
  )
}

function isNavigationActive(item, location) {
  const [path, query] = item.to.split('?')
  if (location.pathname !== path) return false
  if (query) return location.search === `?${query}`
  return !location.search
}
