import axios from 'axios'

const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
})

export function normalizeApiError(error) {
  if (!error.response) {
    return new Error('Não foi possível acessar a API. Verifique se o servidor está ativo e se CORS está habilitado.')
  }

  const status = error.response.status
  const serverMessage =
    error.response.data?.message ||
    error.response.data?.error ||
    (typeof error.response.data === 'string' ? error.response.data : null)

  const messages = {
    400: 'Dados inválidos.',
    401: 'Não autorizado.',
    403: 'Acesso negado.',
    404: 'Recurso não encontrado.',
    409: 'Conflito ao processar a operação.',
  }

  return new Error(serverMessage || messages[status] || `Erro HTTP ${status}.`)
}

httpClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error)),
)

export default httpClient
