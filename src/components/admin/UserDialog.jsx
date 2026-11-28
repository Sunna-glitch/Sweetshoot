import { useEffect, useRef, useState } from 'react'
import { ROLE_LABELS } from '../../admin/roles.js'

const inputClass =
  'mt-1 w-full border border-crema-deep bg-white px-3 py-2.5 text-sm text-choco outline-none focus:border-fresa'

const ROLE_HELP = {
  buyer: 'Compra en la tienda y ve sus pedidos.',
  seller: 'Ve los pedidos y avisa a los clientes cuando están listos.',
  admin: 'Acceso completo: productos, imágenes, equipo y pedidos.',
}

// Panel para crear o editar una cuenta.
// Al crear pide contraseña; al editar es opcional (vacía = no se cambia).
export default function UserDialog({ mode = 'create', user, isSelf = false, onClose, onSubmit }) {
  const isEdit = mode === 'edit'
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'buyer',
    password: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')
  const firstField = useRef(null)

  useEffect(() => {
    const focusTimer = setTimeout(() => firstField.current?.focus(), 50)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKey(event) {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', handleKey)

    return () => {
      clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [saving, onClose])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function validate() {
    const found = {}
    if (!form.name.trim()) found.name = 'Escribe el nombre.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = 'El correo no es válido.'
    if (!isEdit && form.password.length < 6) found.password = 'Mínimo 6 caracteres.'
    if (isEdit && form.password && form.password.length < 6) found.password = 'Mínimo 6 caracteres.'
    return found
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const data = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
      ...(form.password ? { password: form.password } : {}),
    }

    // Al editar, solo se envía lo que cambió.
    const payload = isEdit
      ? Object.fromEntries(
          Object.entries(data).filter(([field, value]) => field === 'password' || value !== user[field]),
        )
      : data

    if (isEdit && Object.keys(payload).length === 0) {
      onClose()
      return
    }

    setSaving(true)
    setServerError('')
    const result = await onSubmit(payload)
    setSaving(false)

    if (result.ok) onClose()
    else setServerError(result.error)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-choco/40" onClick={() => !saving && onClose()} />

      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-dialog-title"
        onSubmit={handleSubmit}
        noValidate
        className="relative flex max-h-[92svh] w-full max-w-lg flex-col bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-crema-deep px-6 py-4">
          <h2 id="user-dialog-title" className="text-xl font-bold">
            {isEdit ? `Editar: ${user.name || user.email}` : 'Nuevo usuario'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Cerrar"
            className="flex h-9 w-9 items-center justify-center text-choco/60 hover:bg-crema hover:text-choco"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-6">
          <label className="block text-sm font-medium">
            Nombre
            <input
              ref={firstField}
              type="text"
              autoComplete="off"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              aria-invalid={Boolean(errors.name)}
              className={inputClass}
            />
            {errors.name && <span className="mt-1 block text-xs font-normal text-fresa-dark">{errors.name}</span>}
          </label>

          <label className="block text-sm font-medium">
            Correo electrónico
            <input
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              aria-invalid={Boolean(errors.email)}
              className={inputClass}
            />
            {errors.email && <span className="mt-1 block text-xs font-normal text-fresa-dark">{errors.email}</span>}
          </label>

          <label className="block text-sm font-medium">
            {isEdit ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder={isEdit ? 'Déjala vacía para no cambiarla' : 'Mínimo 6 caracteres'}
                aria-invalid={Boolean(errors.password)}
                className={`${inputClass} pr-20`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 mt-1 px-3 text-xs text-choco/60 hover:text-choco"
              >
                {showPassword ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {errors.password ? (
              <span className="mt-1 block text-xs font-normal text-fresa-dark">{errors.password}</span>
            ) : (
              <span className="mt-1 block text-xs font-normal text-choco/60">
                {isEdit
                  ? 'Si la cambias, avísale a la persona de su nueva contraseña.'
                  : 'Compártela con la persona; podrá entrar con su correo y esta contraseña.'}
              </span>
            )}
          </label>

          <fieldset>
            <legend className="text-sm font-medium">Rol</legend>
            <div className="mt-2 space-y-2">
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer gap-3 border p-3 text-sm ${
                    form.role === value ? 'border-fresa bg-crema' : 'border-crema-deep'
                  } ${isSelf && value !== 'admin' ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={form.role === value}
                    disabled={isSelf && value !== 'admin'}
                    onChange={() => update('role', value)}
                    className="mt-0.5 h-4 w-4 accent-fresa"
                  />
                  <span>
                    <span className="block font-medium">{label}</span>
                    <span className="block text-xs text-choco/60">{ROLE_HELP[value]}</span>
                  </span>
                </label>
              ))}
            </div>
            {isSelf && <p className="mt-2 text-xs text-choco/60">No puedes quitarte el rol de administrador a ti mismo.</p>}
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-crema-deep bg-crema px-6 py-4">
          {serverError && (
            <p role="alert" className="mr-auto text-sm text-fresa-dark">
              {serverError}
            </p>
          )}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2.5 text-sm text-choco/70 hover:text-choco">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-fresa px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-fresa-dark disabled:opacity-60"
            >
              {saving ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
