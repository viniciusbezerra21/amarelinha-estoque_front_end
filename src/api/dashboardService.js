import httpClient from './httpClient'

export const dashboardService = {
  get: () => httpClient.get('/dashboard').then(({ data }) => data),
}
