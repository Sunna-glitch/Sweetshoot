import { useState } from 'react'
import { useAuth } from '../auth/authContext.js'

const MOCK_CODE = '123456'

export default function AuthProviders() {
  const { loginWithProvider } = useAuth()
  const [showPhone, setShowPhone] = useState(false)
  const [step, setStep] = useState('number')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  function openPhone() {
    setShowPhone(true)
    setStep('number')
    setPhone('')
    setCode('')
    setError('')
  }

  function handlePhoneSubmit(event) {
    event.preventDefault()
    setError('')

    if (step === 'number') {
      if (phone.trim().length < 8) {
        setError('Ingresá un número de teléfono válido.')
        return
      }
      setStep('code')
      return
    }

    if (code !== MOCK_CODE) {
      setError(`Código incorrecto. El código de prueba es ${MOCK_CODE}.`)
      return
    }

    loginWithProvider('phone', phone.trim())
  }

  return (
    <div className="mt-4">
      <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-white/40">
        <span className="h-px flex-1 bg-white/20" />
        o continuar con
        <span className="h-px flex-1 bg-white/20" />
      </div>

      <div className="mt-4 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => loginWithProvider('google')}
          title="Continuar con Google"
          aria-label="Continuar con Google"
          className="flex h-11 w-11 items-center justify-center border border-white/25 text-white hover:bg-white/10"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => loginWithProvider('apple')}
          title="Continuar con Apple"
          aria-label="Continuar con Apple"
          className="flex h-11 w-11 items-center justify-center border border-white/25 text-white hover:bg-white/10"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 fill-current"
            aria-hidden="true"
          >
            <path d="M17.05 12.536c-.03-3.127 2.55-4.64 2.667-4.711-1.454-2.128-3.72-2.42-4.523-2.45-1.925-.197-3.757 1.133-4.734 1.133-.977 0-2.484-1.105-4.086-1.075-2.1.03-4.042 1.22-5.124 3.099-2.186 3.79-.56 9.386 1.57 12.446 1.04 1.503 2.278 3.188 3.904 3.128 1.567-.06 2.16-1.013 4.056-1.013 1.896 0 2.429 1.013 4.086.983 1.688-.03 2.758-1.534 3.79-3.043 1.192-1.735 1.683-3.418 1.711-3.507-.038-.015-3.284-1.26-3.317-4.99zM14.15 3.733c.864-1.046 1.446-2.499 1.287-3.948-1.246.05-2.756.83-3.65 1.876-.802.927-1.504 2.408-1.316 3.826 1.39.107 2.812-.706 3.679-1.754z" />
          </svg>
        </button>

        <button
          type="button"
          onClick={openPhone}
          title="Continuar con número de teléfono"
          aria-label="Continuar con número de teléfono"
          className="flex h-11 w-11 items-center justify-center border border-white/25 text-white hover:bg-white/10"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <rect x="6" y="2" width="12" height="20" rx="1" />
            <path d="M10 18h4" />
          </svg>
        </button>
      </div>

      {showPhone && (
        <form onSubmit={handlePhoneSubmit} className="mt-3 space-y-2">
          <label htmlFor="phone-input" className="sr-only">
            {step === 'number' ? 'Número de teléfono' : 'Código de verificación'}
          </label>
          <input
            id="phone-input"
            type={step === 'number' ? 'tel' : 'text'}
            inputMode={step === 'number' ? 'tel' : 'numeric'}
            autoComplete={step === 'number' ? 'tel' : 'one-time-code'}
            required
            value={step === 'number' ? phone : code}
            onChange={(event) =>
              step === 'number'
                ? setPhone(event.target.value)
                : setCode(event.target.value)
            }
            placeholder={
              step === 'number' ? 'Número de teléfono' : 'Código de verificación'
            }
            className="w-full border border-white/25 bg-white/5 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/40 focus:border-orange-400"
          />
          <button
            type="submit"
            className="w-full bg-orange-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-600"
          >
            {step === 'number' ? 'Enviar código' : 'Verificar'}
          </button>
          {error && (
            <p
              role="alert"
              className="border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-200"
            >
              {error}
            </p>
          )}
        </form>
      )}

      <p className="mt-3 text-center text-[11px] text-white/40">
        Conexión simulada · sin backend
      </p>
    </div>
  )
}
