import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import BrandLogo from '../components/store/BrandLogo.jsx'
import { formatPrice } from '../data/products.js'
import { supabase } from '../lib/supabase.js'
import { CANCEL_REASONS, ORDER_STATUS, cancelOrder, listOrders } from '../orders/api.js'
import { useTheme } from '../theme/themeContext.js'

const STATUS_STYLES = {
  pendiente: 'bg-crema text-choco',
  listo: 'bg-fresa-btn text-white',
  entregado: 'bg-choco text-white',
  cancelado: 'bg-white text-choco/75 border border-crema-deep',
}

const STATUS_HELP = {
  pendiente: 'Lo estamos preparando. Te avisaremos por correo.',
  listo: '¡Ya puedes pasar a recogerlo!',
  entregado: 'Entregado. ¡Que lo disfrutes!',
  cancelado: 'Este pedido se canceló.',
}

const dateFormat = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

// Pedidos del cliente con su estado, actualizados en tiempo real.
export default function MyOrdersPage() {
  const { user, logout } = useAuth()
  const { dark } = useTheme()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [working, setWorking] = useState(null)

  const refresh = useCallback(async () => {
    try {
      setOrders((await listOrders({ customerId: user.id })).orders)
      setError('')
    } catch (problem) {
      setError(problem.message)
    } finally {
      setLoading(false)
    }
  }, [user.id])

  useEffect(() => {
    const firstLoad = setTimeout(refresh, 0)

    // Cuando el personal marca el pedido como listo, el estado cambia aquí solo.
    const channel = supabase
      .channel(`mis-pedidos-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `customer_id=eq.${user.id}` },
        refresh,
      )
      .subscribe()

    return () => {
      clearTimeout(firstLoad)
      supabase.removeChannel(channel)
    }
  }, [refresh, user.id])

  async function handleCancel(order) {
    if (!window.confirm(`¿Cancelar el pedido #${order.id}?`)) return
    setWorking(order.id)
    const result = await cancelOrder(order.id)
    setWorking(null)
    if (!result.ok) setError(result.error)
    refresh()
  }

  return (
    <div className="min-h-svh bg-crema text-choco" data-theme={dark ? 'dark' : undefined}>
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-2.5 sm:px-6">
          <Link to="/" aria-label="Volver a la tienda">
            <BrandLogo />
          </Link>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <Link to="/" className="text-choco/75 hover:text-fresa-dark">
              Volver a la tienda
            </Link>
            <button type="button" onClick={logout} className="text-choco/75 hover:text-fresa-dark">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight">Mis pedidos</h1>
        <p className="mt-1 text-sm text-choco/75">
          El estado se actualiza solo. Cuando tu pedido esté listo también te llegará un correo.
        </p>

        {error && <p className="mt-6 border-l-2 border-fresa pl-3 text-sm text-fresa-dark">{error}</p>}

        {loading ? (
          <p className="mt-10 text-sm text-choco/75">Cargando tus pedidos…</p>
        ) : orders.length === 0 ? (
          <div className="mt-10 border border-crema-deep bg-white p-8 text-center">
            <p className="font-semibold">Todavía no has hecho ningún pedido</p>
            <Link to="/" className="mt-4 inline-block bg-choco px-5 py-2.5 text-sm font-medium text-white hover:bg-choco-dark">
              Ver postres y pines
            </Link>
          </div>
        ) : (
          <ul className="mt-8 space-y-4">
            {orders.map((order) => (
              <li key={order.id} className="border border-crema-deep bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">Pedido #{order.id}</p>
                    <p className="text-sm text-choco/75">
                      {dateFormat.format(new Date(order.created_at))} ·{' '}
                      <span className="capitalize">{order.pickup_mode}</span>
                    </p>
                  </div>
                  <span className={`px-3 py-1 text-xs font-semibold ${STATUS_STYLES[order.status]}`}>
                    {ORDER_STATUS[order.status]}
                  </span>
                </div>

                <p className="mt-2 text-sm text-choco/80">
                  {order.status === 'cancelado' && order.cancel_reason
                    ? CANCEL_REASONS[order.cancel_reason] ?? STATUS_HELP.cancelado
                    : STATUS_HELP[order.status]}
                </p>

                {(order.pickup_at || order.notes || (order.status === 'pendiente' && order.expires_at)) && (
                  <div className="mt-3 space-y-1 bg-crema px-3 py-2 text-sm">
                    {order.pickup_at && (
                      <p>
                        <strong>Recogida:</strong> {dateFormat.format(new Date(order.pickup_at))}
                      </p>
                    )}
                    {order.notes && (
                      <p>
                        <strong>Notas:</strong> {order.notes}
                      </p>
                    )}
                    {order.status === 'pendiente' && order.expires_at && (
                      <p className="text-choco/80">
                        Si no se prepara antes del {dateFormat.format(new Date(order.expires_at))}, se cancela solo.
                      </p>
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
                  {order.status === 'pendiente' && (
                    <button
                      type="button"
                      onClick={() => handleCancel(order)}
                      disabled={working === order.id}
                      className="text-sm text-choco/75 underline-offset-4 hover:text-fresa-dark hover:underline disabled:opacity-60"
                    >
                      {working === order.id ? 'Cancelando…' : 'Cancelar pedido'}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
