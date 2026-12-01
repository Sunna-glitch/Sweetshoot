import { useEffect, useRef } from 'react'
import { CAPTCHA_ENABLED, CAPTCHA_SITE_KEY } from './captchaConfig.js'

// Casilla "no soy un robot" de Cloudflare Turnstile (gratis).
// Solo aparece si VITE_TURNSTILE_SITE_KEY está en .env.local / Vercel; sin ella
// no se muestra nada y el login funciona como siempre. La parte secreta se
// configura en Supabase → Authentication → Attack Protection (ver docs/SUPABASE.md).

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise = null

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve(window.turnstile)
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('No se pudo cargar Turnstile'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

// onToken recibe el código de la casilla ('' si caduca o falla).
// Cada código sirve una sola vez: cambia resetKey tras un intento fallido
// para que la casilla se vuelva a resolver.
export default function Captcha({ onToken, resetKey = 0 }) {
  const box = useRef(null)
  const widget = useRef(null)
  const onTokenRef = useRef(onToken)

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    if (!CAPTCHA_ENABLED) return undefined
    let cancelled = false

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !box.current) return
        widget.current = turnstile.render(box.current, {
          sitekey: CAPTCHA_SITE_KEY,
          language: 'es',
          theme: 'light',
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(''),
          'error-callback': () => onTokenRef.current(''),
        })
      })
      .catch(() => onTokenRef.current(''))

    return () => {
      cancelled = true
      if (widget.current !== null) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [])

  useEffect(() => {
    if (!resetKey || widget.current === null) return
    window.turnstile?.reset(widget.current)
    onTokenRef.current('')
  }, [resetKey])

  if (!CAPTCHA_ENABLED) return null
  return <div ref={box} className="flex min-h-[65px] justify-center" />
}
