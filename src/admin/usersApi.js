import { friendlyError, supabase } from '../lib/supabase.js'

// Llama a la función de servidor "admin-users" (ver supabase/functions/admin-users).
async function call(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke('admin-users', {
    body: { action, ...payload },
  })

  if (error) {
    // Si la función respondió con un error, su mensaje viene en el cuerpo.
    let message = error.message
    try {
      const body = await error.context?.json()
      if (body?.error) message = body.error
    } catch {
      // Respuesta sin cuerpo JSON.
    }

    if (/failed to send|not found|404/i.test(message)) {
      message = 'Falta publicar la función "admin-users" en Supabase (ver docs/SUPABASE.md).'
    }
    return { ok: false, error: friendlyError({ message }) }
  }

  return { ok: true, ...data }
}

export const listUsers = () => call('list')
export const createUser = (user) => call('create', user)
export const updateUser = (id, changes) => call('update', { id, ...changes })
export const setUserActive = (id, active) => call('set-active', { id, active })
