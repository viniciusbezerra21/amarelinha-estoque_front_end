import httpClient from './httpClient'

export const categoriaService = {
  list: () => httpClient.get('/categorias').then(({ data }) => data),
  getById: (id) => httpClient.get(`/categorias/${id}`).then(({ data }) => data),
  create: (payload) => httpClient.post('/categorias', payload).then(({ data }) => data),
  update: (id, payload) => httpClient.put(`/categorias/${id}`, payload).then(({ data }) => data),
  remove: (id) => httpClient.delete(`/categorias/${id}`).then(({ data }) => data),
}
