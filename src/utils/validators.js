function isPresent(value) {
  return String(value ?? '').trim() !== ''
}

function isFiniteNumber(value) {
  return isPresent(value) && Number.isFinite(Number(value))
}

function isPositiveInteger(value) {
  return isFiniteNumber(value) && Number.isInteger(Number(value)) && Number(value) > 0
}

function validateText(value, label, maxLength) {
  if (!isPresent(value)) return `${label} é obrigatório.`
  if (String(value).length > maxLength) return `${label} deve ter no máximo ${maxLength} caracteres.`
  return null
}

export function validateProduto(values) {
  const errors = {}
  const nomeError = validateText(values.nome, 'Nome', 120)
  const codigoError = validateText(values.codigoBarras, 'Código de barras', 120)
  if (nomeError) errors.nome = nomeError
  if (codigoError) errors.codigoBarras = codigoError

  if (!isFiniteNumber(values.preco) || Number(values.preco) <= 0) {
    errors.preco = 'Preço deve ser um número maior que zero.'
  }
  if (!isFiniteNumber(values.quantidadeEstoque) || Number(values.quantidadeEstoque) < 0) {
    errors.quantidadeEstoque = 'Quantidade deve ser um número igual ou maior que zero.'
  }
  if (!isFiniteNumber(values.estoqueMinimo) || Number(values.estoqueMinimo) < 0) {
    errors.estoqueMinimo = 'Estoque mínimo deve ser um número igual ou maior que zero.'
  }
  if (!isPositiveInteger(values.idCategoria)) errors.idCategoria = 'Categoria é obrigatória.'
  if (!isPositiveInteger(values.idUnidadeMedida)) errors.idUnidadeMedida = 'Unidade de medida é obrigatória.'
  return errors
}

export function validateMovimentacao(values) {
  const errors = {}
  if (!['ENTRADA', 'SAIDA'].includes(values.tipoMovimentacao)) {
    errors.tipoMovimentacao = 'Tipo de movimentação é obrigatório.'
  }
  if (!isFiniteNumber(values.quantidade) || Number(values.quantidade) <= 0) {
    errors.quantidade = 'Quantidade deve ser um número maior que zero.'
  }
  if (!isPositiveInteger(values.idProduto)) errors.idProduto = 'Produto é obrigatório.'
  if (values.motivo && String(values.motivo).length > 255) {
    errors.motivo = 'Motivo deve ter no máximo 255 caracteres.'
  }
  return errors
}

export function validateCategoria(values) {
  const errors = {}
  const error = validateText(values.nome, 'Nome', 60)
  if (error) errors.nome = error
  return errors
}

export function validateUnidade(values) {
  const errors = {}
  const nomeError = validateText(values.nome, 'Nome', 30)
  if (nomeError) errors.nome = nomeError
  const siglaError = validateText(values.sigla, 'Sigla', 10)
  if (siglaError) errors.sigla = siglaError
  return errors
}

export function validateUsuario(values) {
  const errors = {}
  const nomeError = validateText(values.nome, 'Nome', 100)
  const unidadeError = validateText(values.unidadeLoja, 'Unidade/loja', 50)
  const perfilError = validateText(values.perfil, 'Perfil', 30)
  if (nomeError) errors.nome = nomeError
  if (unidadeError) errors.unidadeLoja = unidadeError
  if (perfilError) errors.perfil = perfilError
  return errors
}
