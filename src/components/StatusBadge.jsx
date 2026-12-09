import { getStatus } from '../utils/statusMappers'

export default function StatusBadge({ map, value }) {
  const status = getStatus(map, value)
  return <span className={`badge badge-${status.variant}`}>{status.label}</span>
}
