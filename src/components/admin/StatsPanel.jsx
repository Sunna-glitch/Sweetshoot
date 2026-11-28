import { useCallback, useEffect, useMemo, useState } from 'react'
import { formatPrice } from '../../data/products.js'
import { friendlyError, supabase } from '../../lib/supabase.js'

const LOW_STOCK = 5
const DAYS = 30

function startOfToday() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

function StatTile({ label, value, hint }) {
  return (
    <div className="border border-crema-deep bg-white p-5">
      <p className="text-sm text-choco/75">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-choco/75">{hint}</p>}
    </div>
  )
}

// Resumen para el administrador: ventas, pedidos, más vendidos y poco stock.
export default function StatsPanel({ products, onEditProduct }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const since = startOfToday()
    since.setDate(since.getDate() - (DAYS - 1))
    const { data, error: loadError } = await supabase
      .from('orders')
      .select('id, status, total, created_at, order_items(product_id, product_name, quantity, unit_price)')
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: false })
      .limit(2000)

    if (loadError) setError(friendlyError(loadError))
    else setOrders(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    const firstLoad = setTimeout(load, 0)
    const channel = supabase
      .channel('resumen-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, load)
      .subscribe()
    return () => {
      clearTimeout(firstLoad)
      supabase.removeChannel(channel)
    }
  }, [load])

  const stats = useMemo(() => {
    const today = startOfToday()
    const valid = orders.filter((order) => order.status !== 'cancelado')
    const todays = valid.filter((order) => new Date(order.created_at) >= today)
    const sum = (list) => list.reduce((total, order) => total + Number(order.total), 0)

    const byProduct = new Map()
    for (const order of valid) {
      for (const item of order.order_items) {
        const entry = byProduct.get(item.product_id) ?? { name: item.product_name, units: 0, revenue: 0 }
        entry.units += item.quantity
        entry.revenue += item.quantity * Number(item.unit_price)
        byProduct.set(item.product_id, entry)
      }
    }
    const top = [...byProduct.values()].sort((a, b) => b.units - a.units).slice(0, 5)

    return {
      todaySales: sum(todays),
      todayOrders: todays.length,
      pending: orders.filter((order) => order.status === 'pendiente').length,
      monthSales: sum(valid),
      monthOrders: valid.length,
      cancelled: orders.length - valid.length,
      top,
    }
  }, [orders])

  const lowStock = products
    .filter((product) => product.active !== false && product.stock <= LOW_STOCK)
    .sort((a, b) => a.stock - b.stock)
  const maxUnits = Math.max(1, ...stats.top.map((item) => item.units))

  return (
    <section className="mt-10 space-y-10">
      {error && <p className="border-l-2 border-fresa pl-3 text-sm text-fresa-dark">{error}</p>}

      <div>
        <h2 className="text-2xl font-bold tracking-tight">Hoy</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <StatTile label="Ventas de hoy" value={loading ? '…' : formatPrice(stats.todaySales)} hint="Pedidos no cancelados" />
          <StatTile label="Pedidos de hoy" value={loading ? '…' : stats.todayOrders} />
          <StatTile label="Pendientes ahora" value={loading ? '…' : stats.pending} hint="Por preparar" />
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold tracking-tight">Últimos {DAYS} días</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <StatTile label="Ventas" value={loading ? '…' : formatPrice(stats.monthSales)} />
          <StatTile label="Pedidos" value={loading ? '…' : stats.monthOrders} />
          <StatTile label="Cancelados" value={loading ? '…' : stats.cancelled} hint="Incluye los que caducaron" />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Más vendidos</h2>
          <p className="mt-1 text-sm text-choco/75">Unidades vendidas en los últimos {DAYS} días.</p>
          {!loading && stats.top.length === 0 ? (
            <p className="mt-4 text-sm text-choco/75">Todavía no hay ventas en este periodo.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {stats.top.map((item) => (
                <li
                  key={item.name}
                  title={`${item.name}: ${item.units} ${item.units === 1 ? 'unidad' : 'unidades'} · ${formatPrice(item.revenue)}`}
                >
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{item.name}</span>
                    <span className="text-choco/75">
                      {item.units} u · {formatPrice(item.revenue)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 bg-crema" aria-hidden="true">
                    <div className="h-2 rounded-r bg-fresa-btn" style={{ width: `${(item.units / maxUnits) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div>
          <h2 className="text-2xl font-bold tracking-tight">Poco stock</h2>
          <p className="mt-1 text-sm text-choco/75">Productos visibles con {LOW_STOCK} unidades o menos.</p>
          {lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-choco/75">✓ Todo tiene stock suficiente.</p>
          ) : (
            <ul className="mt-4 divide-y divide-crema-deep border-y border-crema-deep bg-white">
              {lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <span>
                    <span className="font-medium">{product.name}</span>
                    <span className={`ml-2 font-semibold ${product.stock === 0 ? 'text-fresa-dark' : 'text-choco/80'}`}>
                      {product.stock === 0 ? '⚠ Agotado' : `⚠ Quedan ${product.stock}`}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditProduct(product)}
                    className="border border-choco px-3 py-1 text-xs font-medium hover:bg-choco hover:text-white"
                  >
                    Reponer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
