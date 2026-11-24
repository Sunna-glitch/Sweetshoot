// Supabase Edge Function: envía al cliente el correo "tu pedido está listo".
// La llama el panel de pedidos después de marcar un pedido como "listo".
//
// Secretos necesarios (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY  clave de https://resend.com
//   EMAIL_FROM      remitente, p. ej. "Sweetshot <pedidos@tudominio.com>"
//                   (sin dominio propio sirve "Sweetshot <onboarding@resend.dev>",
//                   pero Resend solo deja enviar a tu propio correo).
// SUPABASE_URL, SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY los pone Supabase solo.

import { createClient } from 'npm:@supabase/supabase-js@2.119.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!,
  )
}

function money(value: number) {
  return `$${Number(value).toLocaleString('es', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Método no permitido.' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const resendKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('EMAIL_FROM') ?? 'Sweetshot <onboarding@resend.dev>'

  if (!resendKey) return json({ error: 'Falta configurar RESEND_API_KEY en Supabase.' }, 500)

  // 1. Quién llama: solo el personal (vendedor o administrador).
  const authHeader = req.headers.get('Authorization') ?? ''
  const asCaller = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } })
  const { data: userData } = await asCaller.auth.getUser()
  if (!userData?.user) return json({ error: 'Debes iniciar sesión.' }, 401)

  const admin = createClient(url, serviceKey)
  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', userData.user.id)
    .maybeSingle()

  if (!profile || !['seller', 'admin'].includes(profile.role)) {
    return json({ error: 'Solo el personal puede avisar a los clientes.' }, 403)
  }

  // 2. El pedido.
  let orderId: number
  try {
    orderId = Number((await req.json()).order_id)
  } catch {
    return json({ error: 'Petición no válida.' }, 400)
  }

  const { data: order, error } = await admin
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .maybeSingle()

  if (error || !order) return json({ error: `No existe el pedido ${orderId}.` }, 404)
  if (order.status !== 'listo') return json({ error: 'El pedido todavía no está marcado como listo.' }, 409)
  if (!order.customer_email) return json({ error: 'El cliente no tiene correo registrado.' }, 422)

  // 3. El correo.
  const name = escapeHtml(order.customer_name || 'cliente')
  const rows = order.order_items
    .map(
      (item: { quantity: number; product_name: string; unit_price: number }) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #f1dcc3">${item.quantity} × ${escapeHtml(item.product_name)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #f1dcc3;text-align:right">${money(item.unit_price * item.quantity)}</td>
        </tr>`,
    )
    .join('')

  const html = `
    <div style="background:#fff1e0;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#5b3a2e">
      <div style="max-width:480px;margin:0 auto;background:#ffffff;padding:32px">
        <p style="margin:0;font-size:24px">Sweetshot</p>
        <p style="margin:4px 0 0;font-size:12px;letter-spacing:3px;color:#d9728f">DULZURA EN UN CLICK</p>
        <h1 style="margin:28px 0 8px;font-size:22px">¡Hola, ${name}! Tu pedido está listo 🧁</h1>
        <p style="margin:0 0 20px;font-size:14px;line-height:1.6">
          Tu pedido <strong>#${order.id}</strong> ya está preparado. Puedes pasar a recogerlo cuando quieras.
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}</table>
        <p style="margin:16px 0 0;font-size:16px;text-align:right"><strong>Total ${money(order.total)}</strong></p>
        <p style="margin:28px 0 0;font-size:12px;color:#5b3a2e99">Pagas al recoger. ¡Gracias por tu compra!</p>
      </div>
    </div>`

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [order.customer_email],
      subject: `Tu pedido #${order.id} está listo para recoger`,
      html,
    }),
  })

  if (!response.ok) {
    const detail = await response.text()
    console.error('Resend error', response.status, detail)
    return json({ error: 'El pedido quedó como listo, pero el servicio de correo rechazó el envío.' }, 502)
  }

  await admin.from('orders').update({ notified_at: new Date().toISOString() }).eq('id', order.id)

  return json({ ok: true })
})
