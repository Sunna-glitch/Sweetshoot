import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import AuthLayout from '../components/AuthLayout.jsx'
import Captcha from '../components/Captcha.jsx'
import { CAPTCHA_ENABLED } from '../components/captchaConfig.js'

// Pide el correo y envía el enlace para crear una contraseña nueva.
export default function RecoverPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [captchaToken, setCaptchaToken] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const result = await requestPasswordReset(email, captchaToken)
    setBusy(false)
    if (result.ok) {
      setSent(true)
    } else {
      setError(result.error)
      setAttempt((value) => value + 1)
    }
  }

  return (
    <AuthLayout title="Recuperar contraseña" subtitle="Te enviaremos un enlace para crear una nueva.">
      {sent ? (
        <div role="status" className="border-l-2 border-fresa bg-white p-4 text-sm leading-relaxed">
          <p className="font-semibold">Revisa tu correo</p>
          <p className="mt-1 text-choco/80">
            Si <strong>{email.trim()}</strong> tiene una cuenta, te llegará un enlace para crear una contraseña nueva.
            Mira también en spam.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="recover-email" className="sr-only">
              Correo electrónico
            </label>
            <input
              id="recover-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Correo electrónico"
              className="auth-field"
            />
          </div>

          {error && (
            <p role="alert" className="auth-error">
              {error}
            </p>
          )}

          <Captcha onToken={setCaptchaToken} resetKey={attempt} />

          <button
            type="submit"
            disabled={busy || (CAPTCHA_ENABLED && !captchaToken)}
            className="btn-red w-full disabled:opacity-60"
          >
            {busy ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>
      )}

      <p className="mt-5 text-sm text-brown/75">
        <Link to="/login" className="font-semibold text-pink-dark underline underline-offset-4">
          Volver a iniciar sesión
        </Link>
      </p>
    </AuthLayout>
  )
}
