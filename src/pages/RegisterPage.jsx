import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/AuthLayout.jsx'
import AuthProviders from '../components/AuthProviders.jsx'

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth()
  const navigate = useNavigate()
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
      heroTitle={
        <>
          Únete a
          <br />
          Sweetshoot
        </>
      }
      heroText="Crea tu cuenta en un minuto y empieza a reservar tu comida favorita."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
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

      <p className="mt-5 text-sm text-white/75">
        ¿Ya tienes cuenta?{' '}
        <Link
          to="/login"
          className="text-white underline underline-offset-4 hover:text-white/80"
        >
          Inicia sesión
        </Link>
      </p>

      <AuthProviders />
    </AuthLayout>
  )
}
