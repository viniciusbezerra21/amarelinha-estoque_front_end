import httpClient from './httpClient'

export const unidadeService = {
  list: () => httpClient.get('/unidades-medida').then(({ data }) => data),
  getById: (id) => httpClient.get(`/unidades-medida/${id}`).then(({ data }) => data),
  create: (payload) => httpClient.post('/unidades-medida', payload).then(({ data }) => data),
  update: (id, payload) =>
    httpClient.put(`/unidades-medida/${id}`, payload).then(({ data }) => data),
  remove: (id) => httpClient.delete(`/unidades-medida/${id}`).then(({ data }) => data),
}
