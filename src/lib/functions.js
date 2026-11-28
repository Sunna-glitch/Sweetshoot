import { friendlyError, supabase } from './supabase.js'

// Llama a una Edge Function de Supabase y devuelve { ok, ...datos } o { ok: false, error }.
// Si la función responde con error, su mensaje viene en el cuerpo de la respuesta.
export async function invokeFunction(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body })

  if (!error) {
    return data?.error ? { ok: false, error: data.error } : { ok: true, ...data }
  }

  let message = error.message
  try {
    const payload = await error.context?.json()
    if (payload?.error) message = payload.error
  } catch {
    // Respuesta sin cuerpo JSON.
  }

  if (/failed to send|not found|404/i.test(message)) {
    message = `Falta publicar la función "${name}" en Supabase (ver docs/SUPABASE.md).`
  }

  return { ok: false, error: friendlyError({ message }) }
}
