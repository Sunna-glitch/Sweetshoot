import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/AuthLayout.jsx'
import AuthProviders from '../components/AuthProviders.jsx'
import Captcha from '../components/Captcha.jsx'
import { CAPTCHA_ENABLED } from '../components/captchaConfig.js'
import { useWaveNavigate } from '../components/waveContext.js'

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const waveNavigate = useWaveNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [captchaToken, setCaptchaToken] = useState('')

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    const result = await login(email, password, captchaToken)
    setBusy(false)

    if (result.ok) {
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } else {
      setError(result.error)
      setAttempt((value) => value + 1)
    }
  }

  return (
    <AuthLayout
      title="Iniciar sesión"
      subtitle="Por favor, ingresa tus credenciales"
      heroTitle={
        <>
          Bien<span className="text-pink-bright">venido</span>
        </>
      }
      heroText="Ingresa a tu cuenta para continuar"
    >
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        <div>
          <label htmlFor="email" className="sr-only">
            Correo electrónico
          </label>
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-brown/75"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3.5 7 8.5 6 8.5-6" />
            </svg>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Correo electrónico"
              className="auth-field pl-11"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="sr-only">
            Contraseña
          </label>
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-brown/75"
              aria-hidden="true"
            >
              <rect x="4.5" y="10" width="15" height="10" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Contraseña"
              className="auth-field pl-11 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute inset-y-0 right-0 flex items-center px-3.5 text-brown/75 transition-colors hover:text-brown"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px]"
                aria-hidden="true"
              >
                {!showPassword ? (
                  <>
                    <path d="m3 3 18 18" />
                    <path d="M10.6 10.6a3 3 0 0 0 4.2 4.2" />
                    <path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.2 6.2A17 17 0 0 0 2 12s3.5 7 10 7a10 10 0 0 0 3.8-.7" />
                  </>
                ) : (
                  <>
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        <p className="-mt-1 text-right text-sm">
          <Link to="/recuperar" className="text-brown/75 underline-offset-4 hover:text-pink-dark hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </p>

        {error && (
          <p key={attempt} role="alert" className="auth-error shake">
            {error}
          </p>
        )}

        <Captcha onToken={setCaptchaToken} resetKey={attempt} />

        <button
          type="submit"
          disabled={busy || (CAPTCHA_ENABLED && !captchaToken)}
          className="btn-red w-full disabled:opacity-60"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-[18px] w-[18px]"
            aria-hidden="true"
          >
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <path d="m10 17 5-5-5-5" />
            <path d="M15 12H3" />
          </svg>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <p className="mt-4 text-sm text-brown/75">
        ¿No tienes cuenta?{' '}
        <button
          type="button"
          onClick={() => waveNavigate('/registro', 'up')}
          className="font-semibold text-pink-dark underline underline-offset-4"
        >
          Regístrate
        </button>
      </p>

      <AuthProviders compact />
    </AuthLayout>
  )
}