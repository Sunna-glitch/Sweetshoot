import { useCallback, useEffect, useState } from 'react'
import { SERVICE_OPTIONS } from '../../data/products.js'
import { friendlyError, supabase } from '../../lib/supabase.js'

const dateFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const serviceLabel = (id) => SERVICE_OPTIONS.find((option) => option.id === id)?.label ?? id

// Bandeja de solicitudes del formulario de contacto (Servicios y "¿Quieres crecer?").
export default function MessagesPanel({ onCountChange }) {
  const [messages, setMessages] = useState([])
  const [filter, setFilter] = useState('nuevo')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from('contact_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300)

    if (loadError) {
      setError(
        /contact_requests/.test(loadError.message)
          ? 'Falta ejecutar en Supabase el SQL 20261128000000_seguridad_y_funciones.sql.'
          : friendlyError(loadError),
      )
    } else {
      setError('')
      setMessages(data)
      onCountChange?.(data.filter((message) => message.status === 'nuevo').length)
    }
    setLoading(false)
  }, [onCountChange])

  useEffect(() => {
    const firstLoad = setTimeout(load, 0)
    const channel = supabase
      .channel('solicitudes-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_requests' }, load)
      .subscribe()
    return () => {
      clearTimeout(firstLoad)
      supabase.removeChannel(channel)
    }
  }, [load])

  async function setStatus(message, status) {
    const { error: updateError } = await supabase.from('contact_requests').update({ status }).eq('id', message.id)
    if (updateError) setError(friendlyError(updateError))
    else load()
  }

  const visible = filter === 'todos' ? messages : messages.filter((message) => message.status === filter)

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Solicitudes de contacto</h2>
          <p className="mt-1 text-sm text-choco/75">Mensajes de los formularios de Servicios y “¿Quieres crecer?”.</p>
        </div>
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filtrar solicitudes"
          className="border border-crema-deep bg-white px-3 py-2 text-sm outline-none focus:border-fresa"
        >
          <option value="nuevo">Sin atender</option>
          <option value="atendido">Atendidas</option>
          <option value="todos">Todas</option>
        </select>
      </div>

      {error && <p className="mt-4 border-l-2 border-fresa pl-3 text-sm text-fresa-dark">{error}</p>}

      {loading ? (
        <p className="mt-6 text-sm text-choco/75">Cargando solicitudes…</p>
      ) : visible.length === 0 ? (
        <p className="mt-6 text-sm text-choco/75">No hay solicitudes aquí.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {visible.map((message) => (
            <li key={message.id} className="border border-crema-deep bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {message.name}
                    <span className="ml-2 bg-crema px-2 py-0.5 text-xs font-medium">{serviceLabel(message.service)}</span>
                  </p>
                  <p className="mt-0.5 text-sm text-choco/75">
                    <a href={`mailto:${message.email}`} className="underline underline-offset-2">
                      {message.email}
                    </a>
                    {message.phone && (
                      <>
                        {' · '}
                        <a href={`tel:${message.phone}`} className="underline underline-offset-2">
                          {message.phone}
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <p className="text-sm text-choco/75">{dateFormat.format(new Date(message.created_at))}</p>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{message.message}</p>
              <div className="mt-4">
                {message.status === 'nuevo' ? (
                  <button
                    type="button"
                    onClick={() => setStatus(message, 'atendido')}
                    className="bg-choco px-4 py-2 text-sm font-medium text-white hover:bg-choco-dark"
                  >
                    Marcar como atendida
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStatus(message, 'nuevo')}
                    className="text-sm text-choco/75 underline underline-offset-4 hover:text-fresa-dark"
                  >
                    Volver a “sin atender”
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
