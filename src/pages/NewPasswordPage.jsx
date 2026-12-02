import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/AuthLayout.jsx'
import PasswordToggle from '../components/PasswordToggle.jsx'

// Página a la que lleva el enlace del correo de recuperación.
// Supabase ya abrió la sesión con ese enlace; aquí se elige la contraseña nueva.
export default function NewPasswordPage() {
  const { isAuthenticated, loading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showRepeat, setShowRepeat] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres.')
    if (password !== repeat) return setError('Las dos contraseñas no coinciden.')

    setBusy(true)
    const result = await updatePassword(password)
    setBusy(false)
    if (result.ok) navigate('/', { replace: true })
    else setError(result.error)
  }

  return (
    <AuthLayout title="Nueva contraseña" subtitle="Elige una contraseña de al menos 6 caracteres.">
      {loading ? (
        <p className="text-sm text-choco/75">Comprobando el enlace…</p>
      ) : !isAuthenticated ? (
        <div role="alert" className="border-l-2 border-fresa bg-white p-4 text-sm leading-relaxed">
          <p className="font-semibold">El enlace no es válido o ya caducó</p>
          <p className="mt-1 text-choco/80">
            <Link to="/recuperar" className="font-semibold underline underline-offset-4">
              Pide uno nuevo
            </Link>{' '}
            y ábrelo desde el mismo navegador.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="new-password" className="sr-only">
              Contraseña nueva
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Contraseña nueva"
                className="auth-field pr-11"
              />
              <PasswordToggle visible={showPassword} onToggle={setShowPassword} />
            </div>
          </div>
          <div>
            <label htmlFor="repeat-password" className="sr-only">
              Repite la contraseña
            </label>
            <div className="relative">
              <input
                id="repeat-password"
                type={showRepeat ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={repeat}
                onChange={(event) => setRepeat(event.target.value)}
                placeholder="Repite la contraseña"
                className="auth-field pr-11"
              />
              <PasswordToggle visible={showRepeat} onToggle={setShowRepeat} />
            </div>
          </div>

          {error && (
            <p role="alert" className="auth-error">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-red w-full disabled:opacity-60">
            {busy ? 'Guardando…' : 'Guardar contraseña'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
