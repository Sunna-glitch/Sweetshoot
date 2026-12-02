import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import BrandLogo from '../components/store/BrandLogo.jsx'
import { formatPrice } from '../data/products.js'
import { supabase } from '../lib/supabase.js'
import { CANCEL_REASONS, ORDER_STATUS, PAGE_SIZE, cancelOrder, listOrders, setOrderStatus } from '../orders/api.js'
import { useTheme } from '../theme/themeContext.js'

const TABS = [
  { id: 'pendiente', label: 'Pendientes' },
  { id: 'listo', label: 'Listos para recoger' },
  { id: 'entregado', label: 'Entregados' },
  { id: 'cancelado', label: 'Cancelados' },
]

const PERIODS = [
  { id: 'todo', label: 'Todas las fechas', days: null },
  { id: 'hoy', label: 'Hoy', days: 0 },
  { id: '7', label: 'Últimos 7 días', days: 7 },
  { id: '30', label: 'Últimos 30 días', days: 30 },
]

// Cómo queda el pedido después de cada botón (para el aviso de arriba).
const DONE_TEXT = {
  listo: 'listo para recoger',
  entregado: 'entregado',
  cancelado: 'cancelado y con el stock devuelto',
}

const SOUND_KEY = 'sweetshot:sonido-pedidos'

const timeFormat = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function sinceFor(periodId) {
  const period = PERIODS.find((item) => item.id === periodId)
  if (!period || period.days === null) return undefined
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - period.days)
  return date.toISOString()
}

// "Ding" corto para avisar de un pedido nuevo (sin archivos de audio).
function playChime() {
  try {
    const context = new AudioContext()
    ;[880, 1320].forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, context.currentTime + index * 0.18)
      gain.gain.exponentialRampToValueAtTime(0.25, context.currentTime + index * 0.18 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.18 + 0.3)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(context.currentTime + index * 0.18)
      oscillator.stop(context.currentTime + index * 0.18 + 0.32)
    })
  } catch {
    // Sin audio disponible.
  }
}

// Panel del personal: ve los pedidos y avisa al cliente cuando están listos.
export default function OrdersPage() {
  const { user, logout } = useAuth()
  const { dark } = useTheme()
  const [tab, setTab] = useState('pendiente')
  const [period, setPeriod] = useState('todo')
  const [search, setSearch] = useState('')
  const [orders, setOrders] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notices, setNotices] = useState({})
  const [lastNotice, setLastNotice] = useState(null)
  const [working, setWorking] = useState(null)
  const [soundOn, setSoundOn] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== 'no'
    } catch {
      return true
    }
  })
  const [newCount, setNewCount] = useState(0)
  const [permission, setPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  )
  const soundRef = useRef(soundOn)

  useEffect(() => {
    soundRef.current = soundOn
  }, [soundOn])

  const loadCounts = useCallback(async () => {
    const entries = await Promise.all(
      TABS.map(async ({ id }) => {
        const { count } = await supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', id)
        return [id, count ?? 0]
      }),
    )
    setCounts(Object.fromEntries(entries))
  }, [])

  // Carga la página `pageNumber` (0 = reemplaza la lista; 1, 2… = añade al final).
  const load = useCallback(
    async (pageNumber = 0) => {
      try {
        const result = await listOrders({ status: tab, since: sinceFor(period), page: pageNumber })
        setOrders((current) => (pageNumber === 0 ? result.orders : [...current, ...result.orders]))
        setTotal(result.total)
        setPage(pageNumber)
        setError('')
      } catch (problem) {
        setError(problem.message)
      } finally {
        setLoading(false)
      }
    },
    [tab, period],
  )

  const refresh = useCallback(() => {
    load(0)
    loadCounts()
  }, [load, loadCounts])

  useEffect(() => {
    const firstLoad = setTimeout(refresh, 0)
    return () => clearTimeout(firstLoad)
  }, [refresh])

  // Tiempo real: los pedidos nuevos aparecen solos y suenan.
  useEffect(() => {
    const channel = supabase
      .channel('pedidos-personal')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, (payload) => {
        setNewCount((value) => value + 1)
        if (soundRef.current) playChime()
        if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
          new Notification('Nuevo pedido en Sweetshot', {
            body: `Pedido #${payload.new.id} de ${payload.new.customer_name || 'un cliente'}`,
          })
        }
        refresh()
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, refresh)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [refresh])

  // El título de la pestaña muestra los pendientes, para verlos aunque esté en segundo plano.
  useEffect(() => {
    const pending = counts.pendiente ?? 0
    document.title = pending > 0 ? `(${pending}) Pedidos · Sweetshot` : 'Pedidos · Sweetshot'
    return () => {
      document.title = 'Sweetshot'
    }
  }, [counts.pendiente])

  function toggleSound() {
    const next = !soundOn
    setSoundOn(next)
    try {
      localStorage.setItem(SOUND_KEY, next ? 'si' : 'no')
    } catch {
      // Preferencia solo para esta visita.
    }
    if (next) playChime()
  }

  async function enableNotifications() {
    if (!('Notification' in window)) return
    setPermission(await Notification.requestPermission())
  }

  async function changeStatus(order, status) {
    if (status === 'cancelado' && !window.confirm(`¿Cancelar el pedido #${order.id}? Se devolverá el stock.`)) {
      return
    }
    setWorking(order.id)
    const result = status === 'cancelado' ? await cancelOrder(order.id) : await setOrderStatus(order.id, status)
    setWorking(null)

    let notice
    if (!result.ok) notice = { type: 'error', text: result.error }
    else if (result.emailSent) notice = { type: 'ok', text: `Correo enviado a ${order.customer_email}.` }
    else if (result.emailError) notice = { type: 'error', text: result.emailError }

    if (notice) setNotices((current) => ({ ...current, [order.id]: notice }))

    // Al cambiar de estado, el pedido pasa a otra pestaña y su tarjeta deja de verse,
    // así que el resultado (incluido si salió el correo) se muestra también arriba.
    const done = result.ok && !result.emailError ? `${DONE_TEXT[status]}. ` : ''
    setLastNotice({ type: notice?.type ?? 'ok', text: `Pedido #${order.id}: ${done}${notice?.text ?? ''}`.trim() })
    refresh()
  }

  const term = search.trim().toLowerCase().replace(/^#/, '')
  const visible = term
    ? orders.filter((order) =>
        [String(order.id), order.customer_name, order.customer_email, order.customer_phone]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term)),
      )
    : orders
  const notificationsAvailable = permission !== 'unsupported'
  const notificationsGranted = permission === 'granted'

  return (
    <div className="min-h-svh bg-crema text-choco" data-theme={dark ? 'dark' : undefined}>
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6">
          <BrandLogo />
          <span className="border-l border-crema-deep pl-4 text-sm font-medium text-fresa-dark">Pedidos</span>
          <div className="ml-auto flex items-center gap-4 text-sm">
            {user.role === 'admin' && (
              <Link to="/admin" className="text-choco/75 hover:text-fresa-dark">
                Administración
              </Link>
            )}
            <Link to="/tienda" className="text-choco/75 hover:text-fresa-dark">
              Ver tienda
            </Link>
            <button type="button" onClick={logout} className="text-choco/75 hover:text-fresa-dark">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Pedidos</h1>
            <p className="mt-1 text-sm text-choco/75">
              Cuando un pedido esté preparado, márcalo como listo y el cliente recibirá un correo. Los pendientes se
              cancelan solos si nadie los prepara en 24 h.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              className="border border-crema-deep bg-white px-3 py-1.5 hover:border-choco"
            >
              {soundOn ? '🔔 Sonido activado' : '🔕 Sonido desactivado'}
            </button>
            {notificationsAvailable && !notificationsGranted && (
              <button
                type="button"
                onClick={enableNotifications}
                className="border border-crema-deep bg-white px-3 py-1.5 hover:border-choco"
              >
                Activar avisos del navegador
              </button>
            )}
          </div>
        </div>

        {newCount > 0 && (
          <p role="status" className="mt-4 flex items-center justify-between gap-3 bg-choco px-4 py-2 text-sm text-white">
            {newCount === 1 ? 'Entró 1 pedido nuevo.' : `Entraron ${newCount} pedidos nuevos.`}
            <button type="button" onClick={() => setNewCount(0)} className="underline underline-offset-4">
              Entendido
            </button>
          </p>
        )}

        {lastNotice && (
          <p
            role={lastNotice.type === 'error' ? 'alert' : 'status'}
            className={`mt-4 flex items-center justify-between gap-3 px-4 py-2 text-sm ${
              lastNotice.type === 'error' ? 'bg-fresa-dark text-white' : 'border border-crema-deep bg-white text-choco'
            }`}
          >
            {lastNotice.text}
            <button
              type="button"
              onClick={() => setLastNotice(null)}
              aria-label="Cerrar aviso"
              className="shrink-0 underline underline-offset-4"
            >
              Cerrar
            </button>
          </p>
        )}

        <div role="tablist" className="mt-8 flex flex-wrap gap-x-6 border-b border-crema-deep">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => {
                setLoading(true)
                setTab(item.id)
              }}
              className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors ${
                tab === item.id ? 'border-fresa text-choco' : 'border-transparent text-choco/75 hover:text-choco'
              }`}
            >
              {item.label}
              <span className="ml-2 text-xs text-choco/75">{counts[item.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nº, nombre, correo o teléfono"
            aria-label="Buscar pedidos"
            className="w-full max-w-sm border border-crema-deep bg-white px-3 py-2 text-sm outline-none focus:border-fresa"
          />
          <select
            value={period}
            onChange={(event) => {
              setLoading(true)
              setPeriod(event.target.value)
            }}
            aria-label="Filtrar por fecha"
            className="border border-crema-deep bg-white px-3 py-2 text-sm outline-none focus:border-fresa"
          >
            {PERIODS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {error && <p className="mt-6 border-l-2 border-fresa pl-3 text-sm text-fresa-dark">{error}</p>}

        {loading ? (
          <p className="mt-10 text-sm text-choco/75">Cargando pedidos…</p>
        ) : visible.length === 0 ? (
          <p className="mt-10 text-sm text-choco/75">
            {term ? 'Ningún pedido coincide con la búsqueda.' : 'No hay pedidos aquí por ahora.'}
          </p>
        ) : (
          <ul className="mt-6 space-y-4">
            {visible.map((order) => (
              <li key={order.id} className="border border-crema-deep bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">
                      Pedido #{order.id}
                      <span className="ml-3 text-xs font-medium uppercase tracking-wider text-fresa-dark">
                        {ORDER_STATUS[order.status]}
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm text-choco/75">
                      {order.customer_name || 'Cliente'}
                      {order.customer_email && ` · ${order.customer_email}`}
                      {order.customer_phone && (
                        <>
                          {' · '}
                          <a href={`tel:${order.customer_phone}`} className="underline underline-offset-2">
                            {order.customer_phone}
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right text-sm text-choco/75">
                    <p>Pedido: {timeFormat.format(new Date(order.created_at))}</p>
                    <p className="capitalize">{order.pickup_mode}</p>
                  </div>
                </div>

                {(order.pickup_at || order.notes || (order.status === 'pendiente' && order.expires_at) || order.cancel_reason) && (
                  <div className="mt-3 space-y-1 bg-crema px-3 py-2 text-sm">
                    {order.pickup_at && (
                      <p>
                        <strong>Recogida:</strong> {timeFormat.format(new Date(order.pickup_at))}
                      </p>
                    )}
                    {order.notes && (
                      <p>
                        <strong>Notas:</strong> {order.notes}
                      </p>
                    )}
                    {order.status === 'pendiente' && order.expires_at && (
                      <p className="text-choco/80">Caduca: {timeFormat.format(new Date(order.expires_at))}</p>
                    )}
                    {order.status === 'cancelado' && order.cancel_reason && (
                      <p className="text-choco/80">{CANCEL_REASONS[order.cancel_reason] ?? order.cancel_reason}</p>
                    )}
                  </div>
                )}

                <ul className="mt-4 divide-y divide-crema-deep border-y border-crema-deep text-sm">
                  {order.order_items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4 py-2">
                      <span>
                        {item.quantity} × {item.product_name}
                      </span>
                      <span>{formatPrice(Number(item.unit_price) * item.quantity)}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold">Total {formatPrice(Number(order.total))}</p>
                  <div className="flex flex-wrap gap-2">
                    {(order.status === 'pendiente' || order.status === 'listo') && (
                      <button
                        type="button"
                        onClick={() => changeStatus(order, 'cancelado')}
                        disabled={working === order.id}
                        className="px-3 py-2 text-sm text-choco/75 hover:text-fresa-dark disabled:opacity-60"
                      >
                        Cancelar
                      </button>
                    )}
                    {order.status === 'pendiente' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(order, 'listo')}
                        disabled={working === order.id}
                        className="bg-fresa-btn px-4 py-2 text-sm font-medium text-white hover:bg-fresa-dark disabled:opacity-60"
                      >
                        {working === order.id ? 'Avisando…' : 'Listo · avisar al cliente'}
                      </button>
                    )}
                    {order.status === 'listo' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(order, 'entregado')}
                        disabled={working === order.id}
                        className="bg-choco px-4 py-2 text-sm font-medium text-white hover:bg-choco-dark disabled:opacity-60"
                      >
                        Entregado
                      </button>
                    )}
                  </div>
                </div>

                {notices[order.id] && (
                  <p
                    role="status"
                    className={`mt-3 text-xs ${notices[order.id].type === 'error' ? 'text-fresa-dark' : 'text-choco/80'}`}
                  >
                    {notices[order.id].text}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}

        {!loading && orders.length < total && !term && (
          <button
            type="button"
            onClick={() => load(page + 1)}
            className="mx-auto mt-6 block border border-choco px-5 py-2 text-sm font-medium hover:bg-choco hover:text-white"
          >
            Cargar {Math.min(PAGE_SIZE, total - orders.length)} más ({orders.length} de {total})
          </button>
        )}
      </main>
    </div>
  )
}
