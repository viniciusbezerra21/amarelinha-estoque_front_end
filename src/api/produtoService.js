import httpClient from './httpClient'

export const produtoService = {
  list: () => httpClient.get('/produtos').then(({ data }) => data),
  getById: (id) => httpClient.get(`/produtos/${id}`).then(({ data }) => data),
  create: (payload) => httpClient.post('/produtos', payload).then(({ data }) => data),
  update: (id, payload) => httpClient.put(`/produtos/${id}`, payload).then(({ data }) => data),
  remove: (id) => httpClient.delete(`/produtos/${id}`).then(({ data }) => data),
}
