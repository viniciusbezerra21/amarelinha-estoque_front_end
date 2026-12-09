import { useCallback, useEffect, useMemo, useState } from 'react'
import { movimentacaoService } from '../api/movimentacaoService'
import { produtoService } from '../api/produtoService'
import { usuarioService } from '../api/usuarioService'
import { unidadeService } from '../api/unidadeService'

export function useMovimentacoes(idProduto = null) {
  const [movimentacoes, setMovimentacoes] = useState([])
  const [produtos, setProdutos] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [unidades, setUnidades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [movementData, productData, userData, unitData] = await Promise.all([
        idProduto ? movimentacaoService.listByProduto(idProduto) : movimentacaoService.list(),
        produtoService.list(),
        usuarioService.list(),
        unidadeService.list(),
      ])
      setMovimentacoes(movementData)
      setProdutos(productData)
      setUsuarios(userData)
      setUnidades(unitData)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [idProduto])

  useEffect(() => { reload() }, [reload])

  const enrichedProdutos = useMemo(() => produtos.map((produto) => {
    const unidade = unidades.find((item) => item.idUnidadeMedida === produto.idUnidadeMedida)
    return {
      ...produto,
      unidadeSigla: unidade?.sigla || '',
      unidadeNome: unidade?.nome || '',
    }
  }), [produtos, unidades])

  const enrichedMovimentacoes = useMemo(() => movimentacoes.map((movimentacao) => ({
    ...movimentacao,
    produtoNome:
      produtos.find((produto) => produto.idProduto === movimentacao.idProduto)?.nome || '-',
    usuarioNome:
      usuarios.find((usuario) => usuario.idUsuario === movimentacao.idUsuario)?.nome || '-',
  })), [movimentacoes, produtos, usuarios])

  const create = async (payload) => {
    await movimentacaoService.create(payload)
    await reload()
  }
  const remove = async (id) => {
    await movimentacaoService.remove(id)
    await reload()
  }

  return {
    movimentacoes: enrichedMovimentacoes,
    produtos: enrichedProdutos,
    usuarios,
    loading,
    error,
    reload,
    create,
    remove,
  }
}
