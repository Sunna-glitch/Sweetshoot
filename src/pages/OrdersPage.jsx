import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import BrandLogo from '../components/store/BrandLogo.jsx'
import { formatPrice } from '../data/products.js'
import { supabase } from '../lib/supabase.js'
import { ORDER_STATUS, cancelOrder, listOrders, setOrderStatus } from '../orders/api.js'

const TABS = [
  { id: 'pendiente', label: 'Pendientes' },
  { id: 'listo', label: 'Listos para recoger' },
  { id: 'entregado', label: 'Entregados' },
  { id: 'cancelado', label: 'Cancelados' },
]

const timeFormat = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

// Panel del personal: ve los pedidos y avisa al cliente cuando están listos.
export default function OrdersPage() {
  const { user, logout } = useAuth()
  const [orders, setOrders] = useState([])
  const [tab, setTab] = useState('pendiente')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notices, setNotices] = useState({})
  const [working, setWorking] = useState(null)

  const refresh = useCallback(async () => {
    try {
      setOrders(await listOrders())
      setError('')
    } catch (problem) {
      setError(problem.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const firstLoad = setTimeout(refresh, 0)

    // Los pedidos nuevos aparecen solos, sin recargar.
    const channel = supabase
      .channel('pedidos')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, refresh)
      .subscribe()

    return () => {
      clearTimeout(firstLoad)
      supabase.removeChannel(channel)
    }
  }, [refresh])

  const counts = useMemo(() => {
    const result = {}
    for (const order of orders) result[order.status] = (result[order.status] ?? 0) + 1
    return result
  }, [orders])

  const visible = orders.filter((order) => order.status === tab)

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
    refresh()
  }

  return (
    <div className="min-h-svh bg-crema text-choco">
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6">
          <BrandLogo />
          <span className="border-l border-crema-deep pl-4 text-sm font-medium text-fresa">Pedidos</span>
          <div className="ml-auto flex items-center gap-4 text-sm">
            {user.role === 'admin' && (
              <Link to="/admin" className="text-choco/70 hover:text-fresa">
                Administración
              </Link>
            )}
            <Link to="/tienda" className="text-choco/70 hover:text-fresa">
              Ver tienda
            </Link>
            <button type="button" onClick={logout} className="text-choco/70 hover:text-fresa">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">Pedidos</h1>
        <p className="mt-1 text-sm text-choco/70">
          Cuando un pedido esté preparado, márcalo como listo y el cliente recibirá un correo.
        </p>

        <div role="tablist" className="mt-8 flex flex-wrap gap-x-6 border-b border-crema-deep">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors ${
                tab === item.id ? 'border-fresa text-choco' : 'border-transparent text-choco/50 hover:text-choco'
              }`}
            >
              {item.label}
              <span className="ml-2 text-xs text-choco/50">{counts[item.id] ?? 0}</span>
            </button>
          ))}
        </div>

        {error && <p className="mt-6 border-l-2 border-fresa pl-3 text-sm text-fresa-dark">{error}</p>}

        {loading ? (
          <p className="mt-10 text-sm text-choco/60">Cargando pedidos…</p>
        ) : visible.length === 0 ? (
          <p className="mt-10 text-sm text-choco/60">No hay pedidos aquí por ahora.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {visible.map((order) => (
              <li key={order.id} className="border border-crema-deep bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">
                      Pedido #{order.id}
                      <span className="ml-3 text-xs font-medium uppercase tracking-wider text-fresa">
                        {ORDER_STATUS[order.status]}
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm text-choco/70">
                      {order.customer_name || 'Cliente'}
                      {order.customer_email && ` · ${order.customer_email}`}
                    </p>
                  </div>
                  <div className="text-right text-sm text-choco/70">
                    <p>{timeFormat.format(new Date(order.created_at))}</p>
                    <p className="capitalize">{order.pickup_mode}</p>
                  </div>
                </div>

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
                        className="px-3 py-2 text-sm text-choco/60 hover:text-fresa disabled:opacity-60"
                      >
                        Cancelar
                      </button>
                    )}
                    {order.status === 'pendiente' && (
                      <button
                        type="button"
                        onClick={() => changeStatus(order, 'listo')}
                        disabled={working === order.id}
                        className="bg-fresa px-4 py-2 text-sm font-medium text-white hover:bg-fresa-dark disabled:opacity-60"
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
                    className={`mt-3 text-xs ${
                      notices[order.id].type === 'error' ? 'text-fresa-dark' : 'text-choco/70'
                    }`}
                  >
                    {notices[order.id].text}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
