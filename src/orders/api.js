import { friendlyError, supabase } from '../lib/supabase.js'

export const ORDER_STATUS = {
  pendiente: 'Pendiente',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

// Crea un pedido. El precio y el stock los comprueba la base de datos.
// items: [{ product_id, quantity }]
export async function placeOrder(items, pickup) {
  const { data, error } = await supabase.rpc('place_order', { items, pickup })
  return error ? { ok: false, error: friendlyError(error) } : { ok: true, orderId: data }
}

export async function listOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) throw new Error(friendlyError(error))
  return data
}

// Cambia el estado. Al marcar "listo" se envía el correo al cliente.
export async function setOrderStatus(orderId, status) {
  const { error } = await supabase.rpc('set_order_status', {
    order_id: orderId,
    new_status: status,
  })
  if (error) return { ok: false, error: friendlyError(error) }

  if (status !== 'listo') return { ok: true }

  const { data, error: mailError } = await supabase.functions.invoke('order-ready', {
    body: { order_id: orderId },
  })

  if (mailError || data?.error) {
    return {
      ok: true,
      emailError: data?.error ?? 'El pedido quedó como listo, pero no se pudo enviar el correo.',
    }
  }

  return { ok: true, emailSent: true }
}
