import { useState } from 'react'
import { useAuxiliares } from '../hooks/useAuxiliares'
import { validateCategoria, validateUnidade, validateUsuario } from '../utils/validators'
import { Empty, ErrorMessage, Loading } from '../components/Feedback'

function AuxiliarCrud({ title, items, idKey, fields, validate, actions, formatItem }) {
  const makeInitial = () => Object.fromEntries(fields.map((field) => [field.name, '']))
  const [form, setForm] = useState(makeInitial)
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [actionError, setActionError] = useState(null)

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }
  function reset() {
    setEditingId(null)
    setForm(makeInitial())
    setErrors({})
  }
  async function submit(event) {
    event.preventDefault()
    const validation = validate(form)
    setErrors(validation)
    if (Object.keys(validation).length) return
    setActionError(null)
    try {
      if (editingId) await actions.update(editingId, form)
      else await actions.create(form)
      reset()
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }
  async function remove(id) {
    if (!window.confirm('Excluir este cadastro?')) return
    setActionError(null)
    try {
      await actions.remove(id)
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }

  return (
    <article className="auxiliar-card">
      <h3>{title}</h3>
      {actionError && <ErrorMessage message={actionError} />}
      <form className="form-grid compact" onSubmit={submit}>
        {fields.map((field) => (
          <label key={field.name}>{field.label}
            <input name={field.name} value={form[field.name]} onChange={change} maxLength={field.maxLength} />
            {errors[field.name] && <small>{errors[field.name]}</small>}
          </label>
        ))}
        <div className="form-actions">
          <button type="submit">{editingId ? 'Salvar' : 'Adicionar'}</button>
          {editingId && <button type="button" onClick={reset}>Cancelar</button>}
        </div>
      </form>
      {items.length === 0 ? <Empty /> : (
        <ul className="simple-list">{items.map((item) => (
          <li key={item[idKey]}>
            <span>{formatItem(item)}</span>
            <span>
              <button type="button" onClick={() => { setEditingId(item[idKey]); setForm(Object.fromEntries(fields.map((field) => [field.name, item[field.name] ?? '']))) }}>Editar</button>
              <button type="button" className="danger" onClick={() => remove(item[idKey])}>Excluir</button>
            </span>
          </li>
        ))}</ul>
      )}
    </article>
  )
}

export default function ConfiguracoesAuxiliares() {
  const { categorias, unidades, usuarios, loading, error, reload, categoriaActions, unidadeActions, usuarioActions } = useAuxiliares()
  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error} onRetry={reload} />

  return (
    <div>
      <h2>Cadastros auxiliares</h2>
      <div className="auxiliar-grid">
        <AuxiliarCrud title="Categorias" items={categorias} idKey="idCategoria" fields={[{ name: 'nome', label: 'Nome', maxLength: 60 }]} validate={validateCategoria} actions={categoriaActions} formatItem={(item) => item.nome} />
        <AuxiliarCrud title="Unidades de medida" items={unidades} idKey="idUnidadeMedida" fields={[{ name: 'nome', label: 'Nome', maxLength: 30 }, { name: 'sigla', label: 'Sigla', maxLength: 10 }]} validate={validateUnidade} actions={unidadeActions} formatItem={(item) => `${item.nome} (${item.sigla})`} />
        <AuxiliarCrud title="Usuários" items={usuarios} idKey="idUsuario" fields={[{ name: 'nome', label: 'Nome', maxLength: 100 }, { name: 'unidadeLoja', label: 'Unidade/loja', maxLength: 50 }, { name: 'perfil', label: 'Perfil', maxLength: 30 }]} validate={validateUsuario} actions={usuarioActions} formatItem={(item) => `${item.nome} - ${item.unidadeLoja} (${item.perfil})`} />
      </div>
    </div>
  )
}
