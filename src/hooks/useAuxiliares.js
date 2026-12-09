import { useCallback, useEffect, useState } from 'react'
import { categoriaService } from '../api/categoriaService'
import { unidadeService } from '../api/unidadeService'
import { usuarioService } from '../api/usuarioService'

export function useAuxiliares() {
  const [categorias, setCategorias] = useState([])
  const [unidades, setUnidades] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [categoryData, unitData, userData] = await Promise.all([
        categoriaService.list(),
        unidadeService.list(),
        usuarioService.list(),
      ])
      setCategorias(categoryData)
      setUnidades(unitData)
      setUsuarios(userData)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { reload() }, [reload])

  return {
    categorias,
    unidades,
    usuarios,
    loading,
    error,
    reload,
    categoriaActions: {
      create: async (payload) => { await categoriaService.create(payload); await reload() },
      update: async (id, payload) => { await categoriaService.update(id, payload); await reload() },
      remove: async (id) => { await categoriaService.remove(id); await reload() },
    },
    unidadeActions: {
      create: async (payload) => { await unidadeService.create(payload); await reload() },
      update: async (id, payload) => { await unidadeService.update(id, payload); await reload() },
      remove: async (id) => { await unidadeService.remove(id); await reload() },
    },
    usuarioActions: {
      create: async (payload) => { await usuarioService.create(payload); await reload() },
      update: async (id, payload) => { await usuarioService.update(id, payload); await reload() },
      remove: async (id) => { await usuarioService.remove(id); await reload() },
    },
  }
}
