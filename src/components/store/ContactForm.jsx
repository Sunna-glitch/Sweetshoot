import { useState } from 'react'
import { useAuth } from '../../auth/authContext.js'
import { SERVICE_OPTIONS } from '../../data/products.js'
import { friendlyError, supabase } from '../../lib/supabase.js'


const inputClass =
  'mt-1 w-full border border-crema-deep bg-white px-3 py-2.5 text-sm text-choco outline-none focus:border-fresa'

// Formulario para pedir información de un servicio. Llega al panel del admin.
export default function ContactForm({ defaultService = 'fotos', tone = 'light' }) {
  const { user } = useAuth()
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    service: defaultService,
    message: '',
  })
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const dark = tone === 'dark'

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!form.message.trim()) return setResult({ ok: false, error: 'Cuéntanos qué necesitas.' })

    setBusy(true)
    const { error } = await supabase.rpc('submit_contact_request', {
      name: form.name,
      email: form.email,
      service: form.service,
      message: form.message,
      phone: form.phone || null,
    })
    setBusy(false)

    if (error) {
      setResult({ ok: false, error: friendlyError(error) })
    } else {
      setResult({ ok: true })
      setForm((current) => ({ ...current, message: '' }))
    }
  }

  if (result?.ok) {
    return (
      <div role="status" className={`p-5 ${dark ? 'bg-white/10 text-white' : 'border border-crema-deep bg-crema'}`}>
        <p className="font-semibold">¡Gracias! Recibimos tu solicitud.</p>
        <p className={`mt-1 text-sm ${dark ? 'text-white' : 'text-choco/80'}`}>Te contactaremos pronto por correo o teléfono.</p>
        <button type="button" onClick={() => setResult(null)} className="mt-3 text-sm underline underline-offset-4">
          Enviar otra
        </button>
      </div>
    )
  }

  const labelClass = `block text-sm font-medium ${dark ? 'text-white' : ''}`

  return (
    <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
      <label className={labelClass}>
        Nombre
        <input required value={form.name} onChange={(event) => update('name', event.target.value)} className={inputClass} />
      </label>
      <label className={labelClass}>
        Correo
        <input
          type="email"
          required
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Teléfono (opcional)
        <input type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} className={inputClass} />
      </label>
      <label className={labelClass}>
        Servicio
        <select value={form.service} onChange={(event) => update('service', event.target.value)} className={inputClass}>
          {SERVICE_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className={`${labelClass} sm:col-span-2`}>
        ¿Qué necesitas?
        <textarea
          required
          rows={3}
          maxLength={2000}
          value={form.message}
          onChange={(event) => update('message', event.target.value)}
          className={`${inputClass} resize-y`}
        />
      </label>
      {result && !result.ok && (
        <p role="alert" className={`sm:col-span-2 text-sm ${dark ? 'font-medium text-white' : 'text-fresa-dark'}`}>
          {result.error}
        </p>
      )}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={busy}
          className={`px-6 py-2.5 text-sm font-medium transition-colors disabled:opacity-60 ${
            dark ? 'bg-white text-choco hover:bg-crema' : 'bg-choco text-white hover:bg-choco-dark'
          }`}
        >
          {busy ? 'Enviando…' : 'Enviar solicitud'}
        </button>
      </div>
    </form>
  )
}
