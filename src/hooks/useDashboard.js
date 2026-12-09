import { useCallback, useEffect, useState } from 'react'
import { dashboardService } from '../api/dashboardService'

export function useDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setDashboard(await dashboardService.get())
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { reload() }, [reload])
  return { dashboard, loading, error, reload }
}
