import { useCallback, useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './themeContext.js'

// Apariencia de la tienda, guardada en este navegador (localStorage):
// - tema: 'oscuro' = fondos en chocolate (se aplica en las páginas con data-theme="dark").
// - fondo de prueba: imagen en base64 del inicio, para probar sin tocar Supabase.
const THEME_KEY = 'sweetshot:tema'
const BACKGROUND_KEY = 'sweetshot:fondo-inicio'

function read(key, fallback = '') {
  try {
    return localStorage.getItem(key) ?? fallback
  } catch {
    return fallback
  }
}

export default function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => read(THEME_KEY) === 'oscuro')
  const [background, setBackground] = useState(() => read(BACKGROUND_KEY))

  useEffect(() => {
    try {
      if (dark) localStorage.setItem(THEME_KEY, 'oscuro')
      else localStorage.removeItem(THEME_KEY)
    } catch {
      // Sin localStorage el tema solo dura lo que dure la pestaña.
    }
  }, [dark])

  // value: imagen en base64 (data URL) o '' para volver al fondo normal.
  const saveBackground = useCallback((value) => {
    try {
      if (value) localStorage.setItem(BACKGROUND_KEY, value)
      else localStorage.removeItem(BACKGROUND_KEY)
    } catch {
      return { ok: false, error: 'No se pudo guardar la imagen en este navegador: pesa demasiado.' }
    }

    setBackground(value)
    return { ok: true }
  }, [])

  const value = useMemo(
    () => ({ dark, setDark, background, saveBackground }),
    [dark, background, saveBackground],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
