import { useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useMovimentacoes } from '../hooks/useMovimentacoes'
import { useUsuario } from '../contexts/UsuarioContext'
import { validateMovimentacao } from '../utils/validators'
import { formatCurrency, formatDateTime } from '../utils/formatters'
import { tipoMovimentacaoMap } from '../utils/statusMappers'
import StatusBadge from '../components/StatusBadge'
import { Empty, ErrorMessage, Loading } from '../components/Feedback'

const initialForm = {
  tipoMovimentacao: 'ENTRADA',
  quantidade: '',
  idProduto: '',
  motivo: '',
}

function isUnitCountProduct(product) {
  const units = [product.unidadeSigla, product.unidadeNome]
    .filter(Boolean)
    .map((unit) =>
      unit
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\./g, '')
        .trim()
        .toLocaleLowerCase('pt-BR'),
    )

  return units.some((unit) =>
    /^(un|und|unid|unidade|unidades|unitario|unitaria|peca|pecas|pc|pcs)$/.test(unit),
  )
}

export default function Movimentacoes() {
  const { pathname } = useLocation()
  const historyOnly = pathname.endsWith('/historico')
  const { usuarioAtivoId } = useUsuario()
  const { movimentacoes, produtos, loading, error, reload, create, remove } = useMovimentacoes()
  const [form, setForm] = useState(initialForm)
  const [barcode, setBarcode] = useState('')
  const [barcodeStatus, setBarcodeStatus] = useState(null)
  const [errors, setErrors] = useState({})
  const [actionError, setActionError] = useState(null)
  const [saving, setSaving] = useState(false)
  const barcodeInput = useRef(null)

  const selectedProduct =
    produtos.find((produto) => String(produto.idProduto) === String(form.idProduto)) || null

  function findBarcodeMatches(value) {
    const normalized = value.trim().toLocaleLowerCase('pt-BR')
    if (!normalized) return []
    return produtos.filter(
      (produto) => String(produto.codigoBarras || '').trim().toLocaleLowerCase('pt-BR') === normalized,
    )
  }

  function selectProductByBarcode(value) {
    const matches = findBarcodeMatches(value)
    if (matches.length === 1) {
      const product = matches[0]
      const productId = String(product.idProduto)
      const isSameProduct = String(form.idProduto) === productId
      const currentQuantity = Number(form.quantidade)
      const countsByUnit = isUnitCountProduct(product)
      const nextQuantity = countsByUnit
        ? isSameProduct && Number.isFinite(currentQuantity) ? currentQuantity + 1 : 1
        : isSameProduct ? form.quantidade : ''
      setForm((current) => ({
        ...current,
        idProduto: productId,
        quantidade: String(nextQuantity),
      }))
      setBarcode('')
      setBarcodeStatus({
        type: 'success',
        message: countsByUnit
          ? `${product.nome} · quantidade ${nextQuantity}`
          : `${product.nome} selecionado · informe a quantidade em ${product.unidadeSigla || product.unidadeNome || 'sua unidade de medida'}`,
      })
      setErrors((current) => ({ ...current, idProduto: undefined, quantidade: undefined }))
      return true
    }

    setBarcodeStatus({
      type: 'error',
      message: matches.length > 1
        ? 'Este código está associado a mais de um produto. Selecione-o manualmente.'
        : 'Código não encontrado. Confira o código ou escolha o produto na lista.',
    })
    return false
  }

  function handleBarcodeChange(event) {
    const value = event.target.value
    setBarcode(value)
    setBarcodeStatus(null)
    if (!value.trim()) return

    if (value.trim().length === 13) {
      selectProductByBarcode(value)
      return
    }

    const matches = findBarcodeMatches(value)
    if (matches.length === 1) {
      setBarcodeStatus({
        type: 'success',
        message: `${matches[0].nome} localizado · complete 13 dígitos ou pressione Enter para confirmar`,
      })
    } else if (matches.length > 1) {
      setBarcodeStatus({
        type: 'error',
        message: 'Código duplicado. Selecione o produto correto na lista.',
      })
    } else {
      setForm((current) => ({ ...current, idProduto: '' }))
    }
  }

  function handleBarcodeKeyDown(event) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (barcode.trim()) selectProductByBarcode(barcode)
  }

  function handleProductChange(event) {
    const idProduto = event.target.value
    const product = produtos.find((item) => String(item.idProduto) === idProduto)
    setForm((current) => ({
      ...current,
      idProduto,
      quantidade: String(current.idProduto) === idProduto ? current.quantidade : '',
    }))
    setBarcode('')
    setBarcodeStatus(product ? { type: 'success', message: `${product.nome} selecionado` } : null)
    setErrors((current) => ({ ...current, idProduto: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    if (barcode.trim()) {
      setBarcodeStatus({
        type: 'error',
        message: 'A leitura ainda não foi concluída. Complete o código ou confirme com Enter.',
      })
      return
    }

    const validation = { ...validateMovimentacao(form) }
    if (!usuarioAtivoId) validation.idUsuario = 'Selecione um operador ativo.'
    setErrors(validation)
    if (Object.keys(validation).length) return

    setSaving(true)
    setActionError(null)
    try {
      await create({
        tipoMovimentacao: form.tipoMovimentacao,
        quantidade: Number(form.quantidade),
        idProduto: Number(form.idProduto),
        idUsuario: usuarioAtivoId,
        motivo: form.motivo.trim() || null,
      })
      setForm(initialForm)
      setBarcode('')
      setBarcodeStatus(null)
      setErrors({})
      requestAnimationFrame(() => barcodeInput.current?.focus())
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleRemove(id) {
    if (!window.confirm('Excluir esta movimentação?')) return
    setActionError(null)
    try {
      await remove(id)
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }

  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div className="movement-page">
      <header className="movement-page-heading">
        <div>
          <h2>{historyOnly ? 'Histórico de movimentações' : 'Entrada e saída de produtos'}</h2>
          <p>
            {historyOnly
              ? 'Consulte e acompanhe as movimentações registradas no estoque.'
              : 'Leia o código de barras ou selecione um produto para registrar a movimentação.'}
          </p>
        </div>
        {!historyOnly && (
          <span className="operator-indicator">
            <span className="operator-dot" />
            {usuarioAtivoId ? 'Operador selecionado' : 'Selecione um operador'}
          </span>
        )}
      </header>

      {actionError && <ErrorMessage message={actionError} />}
      {!historyOnly && !usuarioAtivoId && (
        <p className="feedback feedback-error">Selecione um operador ativo antes de registrar movimentações.</p>
      )}

      {!historyOnly && (
        <form className="movement-form-card" onSubmit={handleSubmit}>
          <div className="movement-form-heading">
            <div>
              <h3>Nova movimentação</h3>
                <p>Escaneie o mesmo código várias vezes para somar unidades ao lançamento.</p>
            </div>
            <span className={`movement-type-pill ${form.tipoMovimentacao.toLowerCase()}`}>
              {form.tipoMovimentacao === 'ENTRADA' ? '↓ Entrada' : '↑ Saída'}
            </span>
          </div>

          <div className="movement-form-grid">
            <fieldset className="movement-type-field">
              <legend>Tipo de movimentação</legend>
              <div className="movement-type-toggle">
                <button
                  type="button"
                  className={form.tipoMovimentacao === 'ENTRADA' ? 'selected entrada' : ''}
                  aria-pressed={form.tipoMovimentacao === 'ENTRADA'}
                  onClick={() => setForm((current) => ({ ...current, tipoMovimentacao: 'ENTRADA' }))}
                >
                  <span aria-hidden="true">↓</span> Entrada
                </button>
                <button
                  type="button"
                  className={form.tipoMovimentacao === 'SAIDA' ? 'selected saida' : ''}
                  aria-pressed={form.tipoMovimentacao === 'SAIDA'}
                  onClick={() => setForm((current) => ({ ...current, tipoMovimentacao: 'SAIDA' }))}
                >
                  <span aria-hidden="true">↑</span> Saída
                </button>
              </div>
            </fieldset>

            <label className="movement-field barcode-field">
              <span>Código de barras</span>
              <input
                ref={barcodeInput}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                list="product-barcode-options"
                autoFocus
                placeholder="Escaneie ou digite o código"
                value={barcode}
                onChange={handleBarcodeChange}
                onKeyDown={handleBarcodeKeyDown}
                aria-describedby={barcodeStatus ? 'barcode-status' : undefined}
                aria-invalid={barcodeStatus?.type === 'error'}
              />
              <datalist id="product-barcode-options">
                {produtos.map((produto) => (
                  <option
                    key={produto.idProduto}
                    value={produto.codigoBarras}
                    label={produto.nome}
                  />
                ))}
              </datalist>
              {barcodeStatus && (
                <small id="barcode-status" className={`barcode-status ${barcodeStatus.type}`}>
                  {barcodeStatus.message}
                </small>
              )}
              {!barcodeStatus && <small className="barcode-hint">Com 13 dígitos, produtos por unidade são somados automaticamente; produtos por peso pedem quantidade.</small>}
            </label>

            <label className="movement-field">
              <span>Quantidade</span>
              <input
                name="quantidade"
                type="number"
                min="0.01"
                step="any"
                placeholder="Ex.: 1"
                value={form.quantidade}
                onChange={(event) => setForm((current) => ({ ...current, quantidade: event.target.value }))}
                aria-invalid={Boolean(errors.quantidade)}
              />
              {errors.quantidade && <small className="field-message">{errors.quantidade}</small>}
            </label>

            <label className="movement-field product-select-field">
              <span>Produto</span>
              <select
                value={form.idProduto}
                onChange={handleProductChange}
                aria-invalid={Boolean(errors.idProduto)}
              >
                <option value="">Selecione ou leia um código</option>
                {produtos.map((produto) => (
                  <option key={produto.idProduto} value={produto.idProduto}>
                    {produto.nome} — {produto.codigoBarras}
                  </option>
                ))}
              </select>
              {errors.idProduto && <small className="field-message">{errors.idProduto}</small>}
            </label>

            <label className="movement-field reason-field">
              <span>Motivo <small>(opcional)</small></span>
              <input
                name="motivo"
                type="text"
                maxLength={255}
                placeholder="Ex.: reposição, venda, ajuste..."
                value={form.motivo}
                onChange={(event) => setForm((current) => ({ ...current, motivo: event.target.value }))}
              />
              {errors.motivo && <small className="field-message">{errors.motivo}</small>}
            </label>
          </div>

          {selectedProduct && (
            <div className="selected-product-card">
              <span className="selected-product-image">
                {selectedProduct.fotoUrl
                  ? <img src={selectedProduct.fotoUrl} alt="" />
                  : <span aria-hidden="true">📦</span>}
              </span>
              <span className="selected-product-details">
                <strong>{selectedProduct.nome}</strong>
                <small>Código: {selectedProduct.codigoBarras}</small>
              </span>
              <span className="selected-product-stock">
                <small>Estoque atual</small>
                <strong>{selectedProduct.quantidadeEstoque} {selectedProduct.unidadeSigla || 'un.'}</strong>
              </span>
              <span className="selected-product-price">
                <small>Preço unitário</small>
                <strong>{formatCurrency(selectedProduct.preco)}</strong>
              </span>
            </div>
          )}

          {errors.idUsuario && <small className="field-message">{errors.idUsuario}</small>}
          <div className="movement-form-footer">
            <span>O registro será associado ao operador ativo.</span>
            <button className="register-movement-button" type="submit" disabled={saving}>
              {saving ? 'Registrando...' : `Registrar ${form.tipoMovimentacao === 'ENTRADA' ? 'entrada' : 'saída'}`}
            </button>
          </div>
        </form>
      )}

      <section className="movement-history-card">
        <div className="movement-history-heading">
          <div>
            <h3>{historyOnly ? 'Movimentações registradas' : 'Movimentações recentes'}</h3>
            <p>{movimentacoes.length} {movimentacoes.length === 1 ? 'registro' : 'registros'}</p>
          </div>
        </div>

        {movimentacoes.length === 0 ? <Empty /> : (
          <div className="table-wrap">
            <table className="movement-table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Produto</th>
                  <th>Quantidade</th>
                  <th>Operador</th>
                  <th>Data e hora</th>
                  <th>Motivo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {movimentacoes.map((movimentacao) => (
                  <tr key={movimentacao.movimentacaoId}>
                    <td><StatusBadge map={tipoMovimentacaoMap} value={movimentacao.tipoMovimentacao} /></td>
                    <td className="movement-table-product">{movimentacao.produtoNome}</td>
                    <td>{movimentacao.quantidade}</td>
                    <td>{movimentacao.usuarioNome}</td>
                    <td>{formatDateTime(movimentacao.dataHora)}</td>
                    <td>{movimentacao.motivo || '—'}</td>
                    <td>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => handleRemove(movimentacao.movimentacaoId)}
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
