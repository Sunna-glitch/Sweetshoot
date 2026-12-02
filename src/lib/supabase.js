import { createClient } from '@supabase/supabase-js'

// Se configuran en el archivo .env.local (ver docs/SUPABASE.md).
// La "anon key" es pública por diseño: la seguridad la dan los permisos (RLS)
// de la base de datos. Nunca pongas aquí la "service_role key".
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null

const IMAGE_BUCKET = 'images'

// Sube una imagen al almacenamiento y devuelve su dirección pública.
export async function uploadImage(blob, folder) {
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, blob, { contentType: 'image/jpeg', upsert: false })

  if (error) throw new Error(`No se pudo subir la imagen: ${error.message}`)

  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl
}

// Borra una imagen subida con uploadImage (mejor esfuerzo: si falla, no pasa nada).
export async function removeImage(publicUrl) {
  const marker = `/${IMAGE_BUCKET}/`
  const start = publicUrl.lastIndexOf(marker)
  if (start === -1) return

  const { error } = await supabase.storage.from(IMAGE_BUCKET).remove([publicUrl.slice(start + marker.length)])
  if (error) throw new Error(`No se pudo borrar la imagen: ${error.message}`)
}

// Traduce los mensajes de error más comunes de Supabase al español.
export function friendlyError(error) {
  const message = error?.message ?? String(error ?? '')

  const known = [
    [/captcha/i, 'No pudimos comprobar que no eres un robot. Marca la casilla otra vez y vuelve a intentarlo.'],
    [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
    [/user already registered/i, 'Ese correo ya está registrado.'],
    [/email not confirmed/i, 'Confirma tu correo antes de entrar (revisa tu bandeja de entrada).'],
    [/password should be at least/i, 'La contraseña debe tener al menos 6 caracteres.'],
    [/unable to validate email|invalid email/i, 'El correo no es válido.'],
    [/rate limit|too many requests/i, 'Demasiados intentos. Espera un momento y vuelve a probar.'],
    [/provider is not enabled|unsupported provider/i, 'Este método de acceso aún no está activado.'],
    [/failed to fetch|network/i, 'No hay conexión con el servidor. Revisa tu internet.'],
    [/could not find the function|schema cache|does not exist/i, 'Esta función aún no está activada en la base de datos: falta ejecutar el SQL nuevo (ver docs/SUPABASE.md).'],
    [/row-level security|permission denied/i, 'No se pudo guardar: falta permiso en la base de datos (falta ejecutar el SQL nuevo, ver docs/SUPABASE.md).'],
    [/new password should be different/i, 'La contraseña nueva debe ser distinta de la anterior.'],
    [/auth session missing|session.*expired|invalid.*token/i, 'El enlace caducó. Pide uno nuevo.'],
  ]

  for (const [pattern, text] of known) {
    if (pattern.test(message)) return text
  }

  return message || 'Algo salió mal. Inténtalo de nuevo.'
}
