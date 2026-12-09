import httpClient from './httpClient'

export const usuarioService = {
  list: () => httpClient.get('/usuarios').then(({ data }) => data),
  getById: (id) => httpClient.get(`/usuarios/${id}`).then(({ data }) => data),
  create: (payload) => httpClient.post('/usuarios', payload).then(({ data }) => data),
  update: (id, payload) => httpClient.put(`/usuarios/${id}`, payload).then(({ data }) => data),
  remove: (id) => httpClient.delete(`/usuarios/${id}`).then(({ data }) => data),
}
