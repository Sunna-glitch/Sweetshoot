// Supabase Edge Function: gestión de cuentas para el administrador.
// Crear o editar cuentas de otras personas necesita la clave de servicio,
// que solo existe aquí (en el servidor), nunca en la web.
//
// Acciones (POST con JSON):
//   { action: 'list' }
//   { action: 'create', name, email, password, role }
//   { action: 'update', id, name?, email?, role?, password? }
//   { action: 'set-active', id, active }
//
// SUPABASE_URL, SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY los pone Supabase solo.

import { createClient } from 'npm:@supabase/supabase-js@2.119.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const ROLES = ['buyer', 'seller', 'admin']
const FOREVER = '876000h' // unos 100 años: cuenta desactivada

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function cleanEmail(value: unknown) {
  const email = String(value ?? '').trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null
}

function translate(message: string) {
  if (/already been registered|already exists/i.test(message)) return 'Ya existe una cuenta con ese correo.'
  if (/password/i.test(message) && /6|short|weak/i.test(message)) return 'La contraseña debe tener al menos 6 caracteres.'
  return message
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Método no permitido.' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  // 1. Solo el administrador.
  const asCaller = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  })
  const { data: callerData } = await asCaller.auth.getUser()
  const caller = callerData?.user
  if (!caller) return json({ error: 'Debes iniciar sesión.' }, 401)

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
  const { data: callerProfile } = await admin.from('profiles').select('role').eq('id', caller.id).maybeSingle()
  if (callerProfile?.role !== 'admin') return json({ error: 'Solo el administrador puede gestionar cuentas.' }, 403)

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Petición no válida.' }, 400)
  }

  // 2. Acciones.
  switch (body.action) {
    case 'list': {
      const [{ data: profiles, error }, { data: authData, error: authError }] = await Promise.all([
        admin.from('profiles').select('id, name, email, role, created_at').order('created_at', { ascending: false }),
        admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      ])
      if (error || authError) return json({ error: (error ?? authError)!.message }, 500)

      const authById = new Map(authData.users.map((user) => [user.id, user]))
      const users = profiles.map((profile) => {
        const authUser = authById.get(profile.id)
        const bannedUntil = authUser?.banned_until ? new Date(authUser.banned_until) : null
        return {
          ...profile,
          active: !bannedUntil || bannedUntil < new Date(),
          last_sign_in_at: authUser?.last_sign_in_at ?? null,
        }
      })
      return json({ users })
    }

    case 'create': {
      const email = cleanEmail(body.email)
      const name = String(body.name ?? '').trim()
      const password = String(body.password ?? '')
      const role = String(body.role ?? 'buyer')

      if (!name) return json({ error: 'Escribe el nombre.' }, 422)
      if (!email) return json({ error: 'El correo no es válido.' }, 422)
      if (password.length < 6) return json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, 422)
      if (!ROLES.includes(role)) return json({ error: 'Rol no válido.' }, 422)

      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
      })
      if (error) return json({ error: translate(error.message) }, 422)

      // El perfil lo crea el trigger de la base de datos; aquí se fija nombre y rol.
      const { error: profileError } = await admin
        .from('profiles')
        .upsert({ id: data.user.id, name, email, role })
      if (profileError) return json({ error: profileError.message }, 500)

      return json({ ok: true, id: data.user.id })
    }

    case 'update': {
      const id = String(body.id ?? '')
      if (!id) return json({ error: 'Falta la cuenta.' }, 422)

      const authChanges: Record<string, unknown> = {}
      const profileChanges: Record<string, unknown> = {}

      if (body.name !== undefined) {
        const name = String(body.name).trim()
        if (!name) return json({ error: 'El nombre no puede quedar vacío.' }, 422)
        profileChanges.name = name
        authChanges.user_metadata = { name }
      }
      if (body.email !== undefined) {
        const email = cleanEmail(body.email)
        if (!email) return json({ error: 'El correo no es válido.' }, 422)
        authChanges.email = email
        authChanges.email_confirm = true
        profileChanges.email = email
      }
      if (body.password !== undefined && body.password !== '') {
        const password = String(body.password)
        if (password.length < 6) return json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, 422)
        authChanges.password = password
      }
      if (body.role !== undefined) {
        const role = String(body.role)
        if (!ROLES.includes(role)) return json({ error: 'Rol no válido.' }, 422)
        if (id === caller.id && role !== 'admin') {
          return json({ error: 'No puedes quitarte el rol de administrador a ti mismo.' }, 422)
        }
        profileChanges.role = role
      }

      if (Object.keys(authChanges).length > 0) {
        const { error } = await admin.auth.admin.updateUserById(id, authChanges)
        if (error) return json({ error: translate(error.message) }, 422)
      }
      if (Object.keys(profileChanges).length > 0) {
        const { error } = await admin.from('profiles').update(profileChanges).eq('id', id)
        if (error) return json({ error: error.message }, 500)
      }

      return json({ ok: true })
    }

    case 'set-active': {
      const id = String(body.id ?? '')
      if (!id) return json({ error: 'Falta la cuenta.' }, 422)
      if (id === caller.id) return json({ error: 'No puedes desactivar tu propia cuenta.' }, 422)

      const { error } = await admin.auth.admin.updateUserById(id, {
        ban_duration: body.active ? 'none' : FOREVER,
      })
      if (error) return json({ error: error.message }, 422)
      return json({ ok: true })
    }

    default:
      return json({ error: 'Acción no válida.' }, 400)
  }
})
