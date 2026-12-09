import httpClient from './httpClient'

export const movimentacaoService = {
  list: () => httpClient.get('/movimentacoes').then(({ data }) => data),
  getById: (id) => httpClient.get(`/movimentacoes/${id}`).then(({ data }) => data),
  listByProduto: (idProduto) =>
    httpClient.get(`/movimentacoes/produto/${idProduto}`).then(({ data }) => data),
  create: (payload) => httpClient.post('/movimentacoes', payload).then(({ data }) => data),
  remove: (id) => httpClient.delete(`/movimentacoes/${id}`).then(({ data }) => data),
}
