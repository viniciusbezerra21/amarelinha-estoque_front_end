import { useCallback, useEffect, useMemo, useState } from 'react'
import { produtoService } from '../api/produtoService'
import { categoriaService } from '../api/categoriaService'
import { unidadeService } from '../api/unidadeService'

export function useProdutos() {
  const [produtos, setProdutos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [unidades, setUnidades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [productData, categoryData, unitData] = await Promise.all([
        produtoService.list(),
        categoriaService.list(),
        unidadeService.list(),
      ])
      setProdutos(productData)
      setCategorias(categoryData)
      setUnidades(unitData)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { reload() }, [reload])

  const enrichedProdutos = useMemo(() => {
    return produtos.map((produto) => ({
      ...produto,
      categoriaNome:
        categorias.find((item) => item.idCategoria === produto.idCategoria)?.nome || '-',
      unidadeSigla:
        unidades.find((item) => item.idUnidadeMedida === produto.idUnidadeMedida)?.sigla || '-',
    }))
  }, [produtos, categorias, unidades])

  const create = async (payload) => {
    await produtoService.create(payload)
    await reload()
  }
  const update = async (id, payload) => {
    await produtoService.update(id, payload)
    await reload()
  }
  const remove = async (id) => {
    await produtoService.remove(id)
    await reload()
  }

  return { produtos: enrichedProdutos, categorias, unidades, loading, error, reload, create, update, remove }
}
