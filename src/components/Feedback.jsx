export function Loading() {
  return <p className="feedback">Carregando...</p>
}

export function ErrorMessage({ message, onRetry }) {
  return (
    <div className="feedback feedback-error" role="alert">
      <span>{message}</span>
      {onRetry && <button type="button" onClick={onRetry}>Tentar novamente</button>}
    </div>
  )
}

export function Empty({ message = 'Nenhum registro encontrado.' }) {
  return <p className="feedback">{message}</p>
}
