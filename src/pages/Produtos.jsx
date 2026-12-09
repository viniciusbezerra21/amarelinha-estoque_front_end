import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useProdutos } from '../hooks/useProdutos'
import { optionalValue, formatCurrency, formatDate } from '../utils/formatters'
import { validateProduto } from '../utils/validators'
import { statusEstoqueMap, statusValidadeMap } from '../utils/statusMappers'
import StatusBadge from '../components/StatusBadge'
import { Empty, ErrorMessage, Loading } from '../components/Feedback'

const initialForm = {
  nome: '', codigoBarras: '', preco: '', quantidadeEstoque: '',
  estoqueMinimo: '', dataValidade: '', fotoUrl: '',
  idCategoria: '', idUnidadeMedida: '', idSituacaoProduto: '',
}

export default function Produtos() {
  const { produtos, categorias, unidades, loading, error, reload, create, update, remove } = useProdutos()
  const [searchParams] = useSearchParams()
  const [searchTerm, setSearchTerm] = useState('')
  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [imageError, setImageError] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [uploadedImagePath, setUploadedImagePath] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  const imageInputRef = useRef(null)

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    if (event.target.name === 'fotoUrl') {
      setSelectedImage(null)
      setImagePreview('')
      setUploadedImagePath('')
      setImageError(false)
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  function selectImage(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!supportedTypes.includes(file.type)) {
      setActionError('Formato não suportado. Escolha JPEG, PNG, WebP ou GIF.')
      event.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setActionError('A imagem deve ter no máximo 5 MB.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setSelectedImage(file)
      setImagePreview(String(reader.result))
      setUploadedImagePath('')
      setImageError(false)
      setActionError(null)
      setForm((current) => ({ ...current, fotoUrl: '' }))
    }
    reader.onerror = () => {
      setActionError('Não foi possível ler o arquivo de imagem.')
      event.target.value = ''
    }
    reader.readAsDataURL(file)
  }

  async function uploadImage(file) {
    const response = await fetch('/__local-images', {
      method: 'POST',
      headers: { 'Content-Type': file.type },
      body: file,
    })

    let result
    try {
      result = await response.json()
    } catch {
      throw new Error('O servidor local retornou uma resposta inválida ao salvar a imagem.')
    }
    if (!response.ok) throw new Error(result.error || 'Não foi possível salvar a imagem.')
    if (typeof result.path !== 'string' || !result.path.startsWith('/images/')) {
      throw new Error('O servidor local não retornou um caminho válido para a imagem.')
    }
    return result.path
  }

  function edit(produto) {
    setEditingId(produto.idProduto)
    setSelectedImage(null)
    setImagePreview('')
    setUploadedImagePath('')
    setImageError(false)
    if (imageInputRef.current) imageInputRef.current.value = ''
    setForm({
      nome: produto.nome || '', codigoBarras: produto.codigoBarras || '',
      preco: produto.preco ?? '', quantidadeEstoque: produto.quantidadeEstoque ?? '',
      estoqueMinimo: produto.estoqueMinimo ?? '', dataValidade: produto.dataValidade || '',
      fotoUrl: produto.fotoUrl || '', idCategoria: produto.idCategoria || '',
      idUnidadeMedida: produto.idUnidadeMedida || '',
      idSituacaoProduto: produto.idSituacaoProduto || '',
    })
  }

  function reset() {
    setEditingId(null)
    setForm(initialForm)
    setErrors({})
    setImageError(false)
    setSelectedImage(null)
    setImagePreview('')
    setUploadedImagePath('')
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving) return
    const validation = validateProduto(form)
    setErrors(validation)
    if (Object.keys(validation).length) return
    setSaving(true)
    setActionError(null)
    try {
      let photoPath = optionalValue(form.fotoUrl)
      if (selectedImage) {
        setUploadingImage(true)
        photoPath = uploadedImagePath || await uploadImage(selectedImage)
        setUploadedImagePath(photoPath)
      }
      const payload = {
        nome: form.nome,
        codigoBarras: form.codigoBarras,
        preco: Number(form.preco),
        quantidadeEstoque: Number(form.quantidadeEstoque),
        estoqueMinimo: Number(form.estoqueMinimo),
        idCategoria: Number(form.idCategoria),
        idUnidadeMedida: Number(form.idUnidadeMedida),
        dataValidade: optionalValue(form.dataValidade),
        fotoUrl: photoPath,
        idSituacaoProduto: form.idSituacaoProduto ? Number(form.idSituacaoProduto) : null,
      }
      if (editingId) await update(editingId, payload)
      else await create(payload)
      reset()
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setSaving(false)
      setUploadingImage(false)
    }
  }

  async function handleRemove(id) {
    if (!window.confirm('Excluir este produto?')) return
    setActionError(null)
    try {
      await remove(id)
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }

  const searchByCode = searchParams.get('busca') === 'codigo'
  const alertOnly = searchParams.get('status') === 'alerta'
  const categoryFilter = searchParams.get('categoria')
  const pageTitle = searchByCode
    ? 'Consultar por Código de Barras'
    : searchParams.get('modo') === 'cadastro'
      ? 'Cadastrar Produtos'
      : alertOnly
        ? 'Estoque Baixo e Vencidos'
        : 'Consultar Estoque'
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase('pt-BR')
  const filteredProdutos = produtos.filter((produto) => {
    const matchesText = !normalizedSearch || (
      searchByCode
        ? String(produto.codigoBarras || '').toLocaleLowerCase('pt-BR').includes(normalizedSearch)
        : `${produto.nome} ${produto.codigoBarras}`.toLocaleLowerCase('pt-BR').includes(normalizedSearch)
    )
    const matchesAlert = !alertOnly || ['BAIXO', 'ESGOTADO'].includes(produto.statusEstoque) ||
      ['PROXIMO_VENCIMENTO', 'VENCIDO'].includes(produto.statusValidade)
    const matchesCategory = !categoryFilter || produto.categoriaNome === categoryFilter
    return matchesText && matchesAlert && matchesCategory
  })

  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <h2>{pageTitle}</h2>
      {actionError && <ErrorMessage message={actionError} />}
      <div className="list-toolbar">
        <input
          aria-label={searchByCode ? 'Código de barras' : 'Buscar produto'}
          placeholder={searchByCode ? 'Digite o código de barras' : 'Buscar por nome ou código de barras'}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        {categoryFilter && <span className="filter-chip">{categoryFilter}</span>}
      </div>
      <form className="form-grid" onSubmit={handleSubmit}>
        <label>Nome<input name="nome" value={form.nome} onChange={change} maxLength={120} />{errors.nome && <small>{errors.nome}</small>}</label>
        <label>Código de barras<input name="codigoBarras" value={form.codigoBarras} onChange={change} maxLength={120} />{errors.codigoBarras && <small>{errors.codigoBarras}</small>}</label>
        <label>Preço<input name="preco" type="number" min="0.01" step="0.01" value={form.preco} onChange={change} />{errors.preco && <small>{errors.preco}</small>}</label>
        <label>Quantidade<input name="quantidadeEstoque" type="number" min="0" step="any" value={form.quantidadeEstoque} onChange={change} />{errors.quantidadeEstoque && <small>{errors.quantidadeEstoque}</small>}</label>
        <label>Estoque mínimo<input name="estoqueMinimo" type="number" min="0" step="any" value={form.estoqueMinimo} onChange={change} />{errors.estoqueMinimo && <small>{errors.estoqueMinimo}</small>}</label>
        <label>Validade<input name="dataValidade" type="date" value={form.dataValidade} onChange={change} /></label>
        <label className="image-field">Imagem do produto
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={selectImage}
            disabled={saving}
          />
          <small>
            {uploadingImage
              ? 'Salvando em public/images...'
              : 'JPEG, PNG, WebP ou GIF. Máximo 5 MB; a imagem será salva em public/images no ambiente local.'}
          </small>
          <span className="image-path-label">Ou informe um caminho público ou URL existente</span>
          <input name="fotoUrl" value={form.fotoUrl} onChange={change} placeholder="/images/produto.png ou https://..." disabled={saving} />
          <span className="image-preview">
            {(imagePreview || form.fotoUrl) && !imageError
              ? <img src={imagePreview || form.fotoUrl} alt={`Prévia de ${form.nome || 'produto'}`} onError={() => setImageError(true)} />
              : <span>{imageError ? 'Não foi possível carregar a imagem' : 'Prévia da imagem'}</span>}
          </span>
        </label>
        <label>Categoria<select name="idCategoria" value={form.idCategoria} onChange={change}><option value="">Selecione</option>{categorias.map((item) => <option key={item.idCategoria} value={item.idCategoria}>{item.nome}</option>)}</select>{errors.idCategoria && <small>{errors.idCategoria}</small>}</label>
        <label>Unidade<select name="idUnidadeMedida" value={form.idUnidadeMedida} onChange={change}><option value="">Selecione</option>{unidades.map((item) => <option key={item.idUnidadeMedida} value={item.idUnidadeMedida}>{item.nome} ({item.sigla})</option>)}</select>{errors.idUnidadeMedida && <small>{errors.idUnidadeMedida}</small>}</label>
        <div className="form-actions"><button type="submit" disabled={saving}>{uploadingImage ? 'Salvando imagem...' : editingId ? 'Salvar' : 'Cadastrar'}</button>{editingId && <button type="button" onClick={reset}>Cancelar</button>}</div>
      </form>

      {filteredProdutos.length === 0 ? <Empty message={produtos.length ? 'Nenhum produto corresponde aos filtros.' : 'Nenhum registro encontrado.'} /> : (
        <div className="table-wrap"><table>
          <thead><tr><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Validade</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>{filteredProdutos.map((produto) => (
            <tr key={produto.idProduto}>
              <td>{produto.nome}<br /><small>{produto.codigoBarras}</small></td>
              <td>{produto.categoriaNome}</td><td>{formatCurrency(produto.preco)}</td>
              <td>{produto.quantidadeEstoque} {produto.unidadeSigla}</td><td>{formatDate(produto.dataValidade)}</td>
              <td><StatusBadge map={statusEstoqueMap} value={produto.statusEstoque} /><StatusBadge map={statusValidadeMap} value={produto.statusValidade} /></td>
              <td><button type="button" onClick={() => edit(produto)}>Editar</button><button type="button" className="danger" onClick={() => handleRemove(produto.idProduto)}>Excluir</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  )
}
