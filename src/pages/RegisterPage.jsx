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

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const result = register(name, email, password)

    if (result.ok) {
      navigate('/', { replace: true })
    } else {
      setError(result.error)
    }
  }

  return (
    <AuthLayout
      title="Crear cuenta"
      compact
      heroTitle={
        <>
          Únete a
          <br />
          Sweetshoot
        </>
      }
      heroText="Crea tu cuenta en un minuto y empieza a reservar tu comida favorita."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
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
          <p role="alert" className="auth-error">
            {error}
          </p>
        )}

        <button type="submit" className="btn-red">
          Crear cuenta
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
    </AuthLayout>
  )
}
