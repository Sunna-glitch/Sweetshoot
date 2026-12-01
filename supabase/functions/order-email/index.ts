// Supabase Edge Function: correos de pedido al cliente.
//   type 'confirmacion' → al reservar (lo pide el propio cliente, una sola vez)
//   type 'listo'        → cuando el personal marca el pedido como listo
//   type 'cancelado'    → al cancelar (cliente o personal, una sola vez)
//
// Los correos se envían con Brevo (https://www.brevo.com, plan gratis: 300 al día).
//
// Secretos (Supabase → Edge Functions → Secrets):
//   BREVO_API_KEY   clave API de Brevo (SMTP & API → API Keys)       (obligatorio)
//   EMAIL_FROM      remitente verificado en Brevo, p. ej. "Sweetshot <tucorreo@gmail.com>"
//                   (Brevo → Senders: el correo tiene que estar verificado)  (obligatorio)
//   TIME_ZONE       zona horaria para las horas del correo (por defecto America/Santo_Domingo)
//   SITE_URL        dirección de la web publicada, p. ej. https://sweetshoot.vercel.app
//                   (opcional: si está, el correo lleva el botón "Ver mis pedidos")
// El logo sale de images/branding/logo-email.png en el almacenamiento de Supabase.
// SUPABASE_URL, SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY los pone Supabase solo.

import { createClient } from 'npm:@supabase/supabase-js@2.119.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type OrderItem = { quantity: number; product_name: string; unit_price: number }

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

// "Sweetshot <hola@ejemplo.com>" -> { name: 'Sweetshot', email: 'hola@ejemplo.com' }
function parseSender(value: string) {
  const match = value.match(/^\s*(.*?)\s*<([^>]+)>\s*$/)
  return match ? { name: match[1] || 'Sweetshot', email: match[2].trim() } : { name: 'Sweetshot', email: value.trim() }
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
  const brevoKey = Deno.env.get('BREVO_API_KEY')
  const from = Deno.env.get('EMAIL_FROM')
  const timeZone = Deno.env.get('TIME_ZONE') ?? 'America/Santo_Domingo'

  // 1. Quién llama.
  const asCaller = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: userData } = await asCaller.auth.getUser()
  const caller = userData?.user
  if (!caller) return json({ error: 'Debes iniciar sesión.' }, 401)

  // La configuración se comprueba después de la sesión, para no mostrarla a desconocidos.
  if (!brevoKey) return json({ error: 'Falta configurar BREVO_API_KEY en Supabase.' }, 500)
  if (!from) return json({ error: 'Falta configurar EMAIL_FROM (remitente verificado en Brevo) en Supabase.' }, 500)

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
  const { data: profile } = await admin.from('profiles').select('role').eq('id', caller.id).maybeSingle()
  const isStaff = ['seller', 'admin'].includes(profile?.role ?? '')

  // 2. Qué correo y de qué pedido.
  let orderId: number
  let type: string
  try {
    const body = await req.json()
    orderId = Number(body.order_id)
    type = String(body.type ?? 'listo')
  } catch {
    return json({ error: 'Petición no válida.' }, 400)
  }

  if (!['confirmacion', 'listo', 'cancelado'].includes(type)) return json({ error: 'Tipo de correo no válido.' }, 400)

  const { data: order, error } = await admin
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .maybeSingle()

  if (error || !order) return json({ error: `No existe el pedido ${orderId}.` }, 404)

  const isOwner = order.customer_id === caller.id
  if (type === 'listo' && !isStaff) return json({ error: 'Solo el personal puede avisar que un pedido está listo.' }, 403)
  if (type !== 'listo' && !isOwner && !isStaff) return json({ error: 'Este pedido no es tuyo.' }, 403)

  // Cada correo solo se envía en su estado y, salvo "listo", una sola vez.
  if (type === 'confirmacion' && (order.status !== 'pendiente' || order.confirmation_sent_at)) {
    return json({ ok: true, skipped: true })
  }
  if (type === 'listo' && order.status !== 'listo') {
    return json({ error: 'El pedido todavía no está marcado como listo.' }, 409)
  }
  if (type === 'cancelado' && (order.status !== 'cancelado' || order.cancel_notified_at)) {
    return json({ ok: true, skipped: true })
  }
  if (!order.customer_email) return json({ error: 'El cliente no tiene correo registrado.' }, 422)

  // 3. El correo.
  const formatDate = (value: string) =>
    new Date(value).toLocaleString('es', { timeZone, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

  const name = escapeHtml(order.customer_name || 'cliente')
  const rows = (order.order_items as OrderItem[])
    .map(
      (item) => `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #f1dcc3">${item.quantity} × ${escapeHtml(item.product_name)}</td>
          <td style="padding:8px 0;border-bottom:1px solid #f1dcc3;text-align:right">${money(item.unit_price * item.quantity)}</td>
        </tr>`,
    )
    .join('')

  const extras = [
    order.pickup_at ? `<p style="margin:0 0 8px;font-size:14px"><strong>Recogida:</strong> ${escapeHtml(formatDate(order.pickup_at))}</p>` : '',
    order.notes ? `<p style="margin:0 0 8px;font-size:14px"><strong>Notas:</strong> ${escapeHtml(order.notes)}</p>` : '',
  ].join('')

  const content = {
    confirmacion: {
      subject: `Recibimos tu pedido #${order.id}`,
      title: `¡Gracias, ${name}! Recibimos tu pedido`,
      text: `Tu pedido <strong>#${order.id}</strong> quedó reservado. Te escribiremos cuando esté listo para recoger.${
        order.expires_at ? ` Si no lo preparamos antes del ${escapeHtml(formatDate(order.expires_at))}, se cancelará solo.` : ''
      }`,
    },
    listo: {
      subject: `Tu pedido #${order.id} está listo para recoger`,
      title: `¡Hola, ${name}! Tu pedido está listo 🧁`,
      text: `Tu pedido <strong>#${order.id}</strong> ya está preparado. Puedes pasar a recogerlo cuando quieras.`,
    },
    cancelado: {
      subject: `Tu pedido #${order.id} fue cancelado`,
      title: `Hola, ${name}. Tu pedido se canceló`,
      text:
        order.cancel_reason === 'caducado'
          ? `Tu pedido <strong>#${order.id}</strong> se canceló porque pasó el tiempo de espera. Si aún lo quieres, puedes hacer uno nuevo.`
          : `Tu pedido <strong>#${order.id}</strong> fue cancelado. Si no fuiste tú, escríbenos.`,
    },
  }[type as 'confirmacion' | 'listo' | 'cancelado']

  // Logo en PNG (Gmail no muestra SVG), guardado en el almacenamiento público de Supabase.
  const logoUrl = `${url}/storage/v1/object/public/images/branding/logo-email.png`
  const siteUrl = (Deno.env.get('SITE_URL') ?? '').replace(/\/+$/, '')
  const modality = order.pickup_mode === 'virtual' ? 'Virtual' : 'Presencial (recoger en tienda)'
  const status = { confirmacion: 'Reservado', listo: 'Listo para recoger', cancelado: 'Cancelado' }[
    type as 'confirmacion' | 'listo' | 'cancelado'
  ]
  const statusColor = type === 'cancelado' ? '#a83e62' : type === 'listo' ? '#2f7a4f' : '#5b3a2e'
  const button = siteUrl
    ? `<p style="margin:28px 0 0;text-align:center">
         <a href="${escapeHtml(siteUrl)}/mis-pedidos" style="display:inline-block;background:#c9416b;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:12px 28px">Ver mis pedidos</a>
       </p>`
    : ''

  const html = `
    <div style="display:none;max-height:0;overflow:hidden">${escapeHtml(content.subject)} · Sweetshot</div>
    <div style="background:#fff1e0;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#5b3a2e">
      <div style="max-width:480px;margin:0 auto;background:#ffffff">
        <div style="background:#f4a3b8;padding:24px 32px;text-align:center">
          <img src="${logoUrl}" width="48" height="67" alt="" style="display:block;margin:0 auto 8px;border:0">
          <p style="margin:0;font-size:24px;font-weight:bold;color:#5b3a2e">Sweetshot</p>
          <p style="margin:4px 0 0;font-size:11px;letter-spacing:3px;color:#5b3a2e">DULZURA EN UN CLICK</p>
        </div>
        <div style="padding:32px">
          <h1 style="margin:0 0 8px;font-size:22px">${content.title}</h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.6">${content.text}</p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;margin:0 0 20px;background:#fff8f0">
            <tr>
              <td style="padding:10px 12px">Pedido<br><strong style="font-size:15px">#${order.id}</strong></td>
              <td style="padding:10px 12px">Fecha<br><strong style="font-size:15px">${escapeHtml(
                new Date(order.created_at).toLocaleDateString('es', { timeZone, day: 'numeric', month: 'short' }),
              )}</strong></td>
              <td style="padding:10px 12px">Estado<br><strong style="font-size:15px;color:${statusColor}">${status}</strong></td>
            </tr>
          </table>
          <p style="margin:0 0 8px;font-size:14px"><strong>Entrega:</strong> ${modality}</p>
          ${extras}
          <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px">${rows}</table>
          <p style="margin:16px 0 0;font-size:16px;text-align:right"><strong>Total ${money(order.total)}</strong></p>
          <p style="margin:20px 0 0;font-size:13px;line-height:1.6">${
            type === 'cancelado' ? 'No se te cobrará nada.' : 'Pagas al recoger. ¡Gracias por tu compra!'
          }</p>
          ${button}
        </div>
        <div style="border-top:1px solid #f1dcc3;padding:16px 32px;font-size:11px;line-height:1.6;color:#7d5d50;text-align:center">
          Recibes este correo porque hiciste un pedido en Sweetshot.<br>
          ¿Dudas con tu pedido? Responde a este correo.
        </div>
      </div>
    </div>`

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': brevoKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: parseSender(from),
      // Con remitentes de Gmail, Brevo cambia el "De" a @brevosend.com; así las respuestas llegan igual.
      replyTo: { email: parseSender(from).email, name: parseSender(from).name },
      to: [{ email: order.customer_email, name: order.customer_name || undefined }],
      subject: content.subject,
      htmlContent: html,
    }),
  })

  if (!response.ok) {
    const detail = await response.text()
    console.error('Brevo error', response.status, detail)
    const hint = /unrecogni[sz]ed ip|authori[sz]ed_?ips/i.test(detail)
      ? 'Brevo bloqueó la dirección IP de Supabase (en Brevo → Seguridad → IPs autorizadas, desactiva el bloqueo)'
      : /not (yet )?activated/i.test(detail)
        ? 'tu cuenta de Brevo aún no tiene activados los correos transaccionales'
        : response.status === 401
          ? 'la clave BREVO_API_KEY no es válida'
          : /sender/i.test(detail)
            ? 'el remitente EMAIL_FROM no está verificado en Brevo'
            : 'Brevo rechazó el envío'
    return json({ error: `No se pudo enviar el correo: ${hint}.` }, 502)
  }

  const stamp = new Date().toISOString()
  const column = { confirmacion: 'confirmation_sent_at', listo: 'notified_at', cancelado: 'cancel_notified_at' }[
    type as 'confirmacion' | 'listo' | 'cancelado'
  ]
  await admin.from('orders').update({ [column]: stamp }).eq('id', order.id)

  return json({ ok: true })
})
