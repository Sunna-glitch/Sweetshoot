// Site Key pública de Cloudflare Turnstile (ver Captcha.jsx y docs/SUPABASE.md).
// Vacía = sin CAPTCHA: no se muestra la casilla y el login funciona como siempre.
export const CAPTCHA_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
export const CAPTCHA_ENABLED = Boolean(CAPTCHA_SITE_KEY)
