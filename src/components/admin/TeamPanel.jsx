import { useCallback, useEffect, useState } from 'react'
import { ROLE_LABELS } from '../../admin/roles.js'
import { createUser, listUsers, setUserActive, updateUser } from '../../admin/usersApi.js'
import UserDialog from './UserDialog.jsx'

const ROLE_STYLES = {
  admin: 'bg-choco text-white',
  seller: 'bg-fresa-btn text-white',
  buyer: 'bg-crema text-choco',
}

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' })

// Cuentas de la tienda: crear, editar y desactivar (solo administrador).
export default function TeamPanel({ currentUserId }) {
  const [people, setPeople] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('todos')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [working, setWorking] = useState(null)

  const refresh = useCallback(async () => {
    const result = await listUsers()
    if (result.ok) setPeople(result.users)
    else setNotice({ type: 'error', text: result.error })
    setLoading(false)
  }, [])

  useEffect(() => {
    const firstLoad = setTimeout(refresh, 0)
    return () => clearTimeout(firstLoad)
  }, [refresh])

  async function handleSubmit(payload) {
    const isEdit = dialog.mode === 'edit'
    const result = isEdit ? await updateUser(dialog.user.id, payload) : await createUser(payload)

    if (result.ok) {
      const name = payload.name ?? dialog.user?.name ?? payload.email
      setNotice({
        type: 'ok',
        text: isEdit
          ? `Cuenta de ${name} actualizada.${payload.role ? ' Debe cerrar sesión y volver a entrar para ver su nuevo rol.' : ''}`
          : `Cuenta de ${name} creada. Ya puede entrar con su correo y la contraseña que pusiste.`,
      })
      refresh()
    }
    return result
  }

  async function toggleActive(person) {
    const activate = !person.active
    if (!activate && !window.confirm(`¿Desactivar la cuenta de ${person.name || person.email}? No podrá iniciar sesión.`)) {
      return
    }
    setWorking(person.id)
    const result = await setUserActive(person.id, activate)
    setWorking(null)
    setNotice(
      result.ok
        ? { type: 'ok', text: `Cuenta de ${person.name || person.email} ${activate ? 'activada' : 'desactivada'}.` }
        : { type: 'error', text: result.error },
    )
    if (result.ok) refresh()
  }

  const term = search.trim().toLowerCase()
  const visible = people.filter(
    (person) =>
      (roleFilter === 'todos' || person.role === roleFilter) &&
      (!term || `${person.name} ${person.email}`.toLowerCase().includes(term)),
  )
  const staff = people.filter((person) => person.role !== 'buyer').length

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Equipo y clientes</h2>
          <p className="mt-1 text-sm text-choco/75">
            {people.length} {people.length === 1 ? 'cuenta' : 'cuentas'} · {staff} del personal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDialog({ mode: 'create' })}
          className="bg-choco px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-choco-dark"
        >
          + Nuevo usuario
        </button>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por nombre o correo"
          aria-label="Buscar cuentas"
          className="w-full max-w-xs border border-crema-deep bg-white px-3 py-2 text-sm outline-none focus:border-fresa"
        />
        <select
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
          aria-label="Filtrar por rol"
          className="border border-crema-deep bg-white px-3 py-2 text-sm outline-none focus:border-fresa"
        >
          <option value="todos">Todos los roles</option>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {notice && (
        <p
          role="status"
          className={`mt-4 border-l-2 pl-3 text-sm ${
            notice.type === 'error' ? 'border-fresa text-fresa-dark' : 'border-choco/30 text-choco/80'
          }`}
        >
          {notice.text}
        </p>
      )}

      {loading ? (
        <p className="mt-6 text-sm text-choco/75">Cargando cuentas…</p>
      ) : (
        <ul className="mt-4 divide-y divide-crema-deep border-y border-crema-deep bg-white">
          {visible.map((person) => {
            const isMe = person.id === currentUserId
            return (
              <li
                key={person.id}
                className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 ${person.active ? '' : 'bg-crema/50'}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {person.name || 'Sin nombre'}
                    {isMe && <span className="ml-2 text-xs text-fresa-dark">(tú)</span>}
                    {!person.active && <span className="ml-2 text-xs text-choco/75">· desactivada</span>}
                  </p>
                  <p className="truncate text-sm text-choco/75">
                    {person.email || 'Sin correo'}
                    {person.created_at && ` · desde ${dateFormat.format(new Date(person.created_at))}`}
                  </p>
                </div>

                <span className={`px-2.5 py-1 text-xs font-semibold ${ROLE_STYLES[person.role]}`}>
                  {ROLE_LABELS[person.role]}
                </span>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDialog({ mode: 'edit', user: person })}
                    className="border border-choco px-3 py-1.5 text-xs font-medium transition-colors hover:bg-choco hover:text-white"
                  >
                    Editar
                  </button>
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => toggleActive(person)}
                      disabled={working === person.id}
                      className="px-3 py-1.5 text-xs text-choco/75 hover:text-fresa-dark disabled:opacity-60"
                    >
                      {person.active ? 'Desactivar' : 'Activar'}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
          {visible.length === 0 && <li className="px-4 py-6 text-sm text-choco/75">No hay cuentas que coincidan.</li>}
        </ul>
      )}

      {dialog && (
        <UserDialog
          key={dialog.mode === 'edit' ? dialog.user.id : 'nuevo'}
          mode={dialog.mode}
          user={dialog.user}
          isSelf={dialog.user?.id === currentUserId}
          onClose={() => setDialog(null)}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  )
}
