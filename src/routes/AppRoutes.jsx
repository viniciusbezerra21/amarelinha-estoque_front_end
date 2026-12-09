import { Routes, Route } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import Dashboard from '../pages/Dashboard'
import Produtos from '../pages/Produtos'
import Movimentacoes from '../pages/Movimentacoes'
import ConfiguracoesAuxiliares from '../pages/ConfiguracoesAuxiliares'

export default function AppRoutes() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/produtos" element={<Produtos />} />
        <Route path="/movimentacoes/historico" element={<Movimentacoes />} />
        <Route path="/movimentacoes" element={<Movimentacoes />} />
        <Route path="/configuracoes" element={<ConfiguracoesAuxiliares />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </AppLayout>
  )
}
