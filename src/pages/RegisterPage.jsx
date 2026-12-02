import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/AuthLayout.jsx'
import AuthProviders from '../components/AuthProviders.jsx'
import Captcha from '../components/Captcha.jsx'
import { CAPTCHA_ENABLED } from '../components/captchaConfig.js'
import PasswordToggle from '../components/PasswordToggle.jsx'
import { useWaveNavigate } from '../components/waveContext.js'

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth()
  const navigate = useNavigate()
  const waveNavigate = useWaveNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    const result = await register(name, email, password, captchaToken)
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
    <AuthLayout
      title="Crear cuenta"
      subtitle="Completa tus datos para comenzar"
      compact
      flipped
      heroTitle={
        <>
          Crea tu <span className="text-pink-bright">cuenta</span>
        </>
      }
      heroText="Únete en un minuto y empieza a disfrutar de Sweetshot."
    >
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
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="name" className="sr-only">Nombre</label>
              <input
                id="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nombre"
                className="auth-field"
              />
            </div>

            <div>
              <label htmlFor="email" className="sr-only">Correo electrónico</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Correo electrónico"
                className="auth-field"
              />
            </div>

            <div>
              <label htmlFor="password" className="sr-only">Contraseña</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Contraseña"
                  className="auth-field pr-11"
                />
                <PasswordToggle visible={showPassword} onToggle={setShowPassword} />
              </div>
            </div>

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
              {busy ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-brown/75">
            ¿Ya tienes cuenta?{' '}
            <button
              type="button"
              onClick={() => waveNavigate('/login', 'down')}
              className="font-semibold text-pink-dark underline underline-offset-4"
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
