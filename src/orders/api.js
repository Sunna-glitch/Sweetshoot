import { invokeFunction } from '../lib/functions.js'
import { friendlyError, supabase } from '../lib/supabase.js'

export const ORDER_STATUS = {
  pendiente: 'Pendiente',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

export const CANCEL_REASONS = {
  cliente: 'Cancelado por el cliente',
  tienda: 'Cancelado por la tienda',
  caducado: 'Caducó sin prepararse',
}

export const PAGE_SIZE = 50

// Envía al cliente el correo de un pedido: 'confirmacion' | 'listo' | 'cancelado'.
export function notifyOrder(orderId, type) {
  return invokeFunction('order-email', { order_id: orderId, type })
}

// Crea un pedido. Precio, stock y límites los comprueba la base de datos.
// items: [{ product_id, quantity }]
export async function placeOrder(items, { pickup = 'presencial', notes = '', pickupAt = null } = {}) {
  let { data, error } = await supabase.rpc('place_order', {
    items,
    pickup,
    notes: notes.trim() || null,
    pickup_at: pickupAt,
  })

  // Si la base de datos aún no tiene el SQL del 28-11, usa la versión anterior
  // (sin notas ni hora de recogida) para que se pueda seguir comprando.
  if (error?.code === 'PGRST202') {
    ;({ data, error } = await supabase.rpc('place_order', { items, pickup }))
  }
  if (error) return { ok: false, error: friendlyError(error) }

  // El correo de confirmación no debe bloquear la reserva si falla.
  notifyOrder(data, 'confirmacion').catch(() => {})
  return { ok: true, orderId: data }
}

// Pedidos, del más nuevo al más antiguo, de PAGE_SIZE en PAGE_SIZE.
// options: { customerId?, status?, since? (fecha ISO), page? (0, 1, 2…) }
export async function listOrders({ customerId, status, since, page = 0 } = {}) {
  let query = supabase
    .from('orders')
    .select('*, order_items(*)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1)

  if (customerId) query = query.eq('customer_id', customerId)
  if (status) query = query.eq('status', status)
  if (since) query = query.gte('created_at', since)

  const { data, error, count } = await query
  if (error) throw new Error(friendlyError(error))
  return { orders: data, total: count ?? data.length }
}

// Cambia el estado. Al marcar "listo" se envía el correo al cliente.
export async function setOrderStatus(orderId, status) {
  const { error } = await supabase.rpc('set_order_status', { order_id: orderId, new_status: status })
  if (error) return { ok: false, error: friendlyError(error) }
  if (status !== 'listo') return { ok: true }

  const mail = await notifyOrder(orderId, 'listo')
  return mail.ok
    ? { ok: true, emailSent: true }
    : { ok: true, emailError: `El pedido quedó como listo, pero no se envió el correo: ${mail.error}` }
}

// Cancela un pedido, devuelve el stock y avisa al cliente por correo.
export async function cancelOrder(orderId) {
  const { error } = await supabase.rpc('cancel_order', { order_id: orderId })
  if (error) return { ok: false, error: friendlyError(error) }
  notifyOrder(orderId, 'cancelado').catch(() => {})
  return { ok: true }
}
