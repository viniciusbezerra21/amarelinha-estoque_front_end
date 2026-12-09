import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { usuarioService } from '../api/usuarioService'

const UsuarioContext = createContext(null)

export function UsuarioProvider({ children }) {
  const [usuarios, setUsuarios] = useState([])
  const [usuarioAtivoId, setUsuarioAtivoId] = useState(() =>
    localStorage.getItem('usuarioAtivoId') || '',
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reloadUsuarios = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await usuarioService.list()
      setUsuarios(data)
      if (!usuarioAtivoId && data.length) setUsuarioAtivoId(String(data[0].idUsuario))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reloadUsuarios()
  }, [])

  useEffect(() => {
    if (usuarioAtivoId) localStorage.setItem('usuarioAtivoId', usuarioAtivoId)
    else localStorage.removeItem('usuarioAtivoId')
  }, [usuarioAtivoId])

  const usuarioAtivo = useMemo(
    () => usuarios.find((usuario) => String(usuario.idUsuario) === String(usuarioAtivoId)) || null,
    [usuarios, usuarioAtivoId],
  )

  return (
    <UsuarioContext.Provider
      value={{
        usuarios,
        usuarioAtivo,
        usuarioAtivoId: usuarioAtivoId ? Number(usuarioAtivoId) : null,
        setUsuarioAtivoId,
        reloadUsuarios,
        loading,
        error,
      }}
    >
      {children}
    </UsuarioContext.Provider>
  )
}

export function useUsuario() {
  const context = useContext(UsuarioContext)
  if (!context) throw new Error('useUsuario deve ser usado dentro de UsuarioProvider.')
  return context
}
