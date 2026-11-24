import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/AuthLayout.jsx'
import AuthProviders from '../components/AuthProviders.jsx'
import { useWaveNavigate } from '../components/waveContext.js'

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth()
  const navigate = useNavigate()
  const waveNavigate = useWaveNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState('')

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    const result = await register(name, email, password)
    setBusy(false)

    if (result.ok && result.needsConfirmation) {
      setConfirmEmail(email.trim().toLowerCase())
    } else if (result.ok) {
      navigate('/', { replace: true })
    } else {
      setError(result.error)
      setAttempt((value) => value + 1)
    }
  }

  return (
    <AuthLayout title="Crea tu cuenta" subtitle="Solo te llevará un minuto.">
      {confirmEmail ? (
        <div role="status" className="border-l-2 border-fresa bg-white p-4 text-sm leading-relaxed">
          <p className="font-semibold">Revisa tu correo</p>
          <p className="mt-1 text-choco/80">
            Te enviamos un enlace a <strong>{confirmEmail}</strong> para confirmar tu cuenta.
            Después podrás iniciar sesión.
          </p>
        </div>
      ) : (
      <>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-3">
          <div>
            <label htmlFor="name" className="auth-label">
              Nombre
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="auth-field"
            />
          </div>

          <div>
            <label htmlFor="email" className="auth-label">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="auth-field"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="auth-label">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="auth-field"
          />
        </div>

        {error && (
          <p key={attempt} role="alert" className="auth-error shake">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-red w-full disabled:opacity-60">
          {busy ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="mt-4 text-sm text-brown/70">
        ¿Ya tienes cuenta?{' '}
        <button
          type="button"
          onClick={() => waveNavigate('/login', 'down')}
          className="text-pink-strong underline underline-offset-4 hover:text-pink-dark"
        >
          Inicia sesión
        </button>
      </p>

      <AuthProviders compact />
      </>
      )}
    </AuthLayout>
  )
}
