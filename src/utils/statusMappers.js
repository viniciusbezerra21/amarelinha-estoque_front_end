export const statusEstoqueMap = {
  NORMAL: { label: 'Normal', variant: 'success' },
  BAIXO: { label: 'Estoque baixo', variant: 'warning' },
  ESGOTADO: { label: 'Esgotado', variant: 'danger' },
}

export const statusValidadeMap = {
  SEM_VALIDADE: { label: 'Sem validade', variant: 'neutral' },
  VALIDO: { label: 'Válido', variant: 'success' },
  PROXIMO_VENCIMENTO: { label: 'Próximo vencimento', variant: 'warning' },
  VENCIDO: { label: 'Vencido', variant: 'danger' },
}

export const tipoMovimentacaoMap = {
  ENTRADA: { label: 'Entrada', variant: 'success' },
  SAIDA: { label: 'Saída', variant: 'danger' },
}

export function getStatus(map, value) {
  return map[value] || { label: value || '-', variant: 'neutral' }
}
