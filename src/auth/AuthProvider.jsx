import { useCallback, useEffect, useMemo, useState } from 'react'
import { friendlyError, removeImage, supabase, uploadImage } from '../lib/supabase.js'
import { AuthContext } from './authContext.js'

// Cuentas reales con Supabase Auth. El rol (buyer / seller / admin) vive en la
// tabla "profiles"; solo el administrador puede cambiarlo (pestaña Equipo).

async function loadProfile(authUser) {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle()

  return {
    id: authUser.id,
    email: data?.email ?? authUser.email ?? '',
    name:
      data?.name ||
      authUser.user_metadata?.name ||
      authUser.user_metadata?.full_name ||
      authUser.email?.split('@')[0] ||
      authUser.phone ||
      'Cliente',
    role: data?.role ?? 'buyer',
    phone: data?.phone || authUser.phone || '',
    photo: data?.photo_url || '',
  }
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function apply(session) {
      const next = session?.user ? await loadProfile(session.user) : null
      if (active) {
        setUser(next)
        setLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => apply(data.session))

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      // Se difiere para no llamar a Supabase dentro del propio aviso de sesión.
      setTimeout(() => apply(session), 0)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  // captchaToken: código de la casilla "no soy un robot" (si está activada).
  const login = useCallback(async (email, password, captchaToken) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
      options: captchaToken ? { captchaToken } : undefined,
    })
    return error ? { ok: false, error: friendlyError(error) } : { ok: true }
  }, [])

  const register = useCallback(async (name, email, password, captchaToken) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { name: name.trim() },
        emailRedirectTo: window.location.origin,
        ...(captchaToken ? { captchaToken } : {}),
      },
    })

    if (error) return { ok: false, error: friendlyError(error) }

    // Si Supabase pide confirmar el correo, todavía no hay sesión.
    return { ok: true, needsConfirmation: !data.session }
  }, [])

  const loginWithProvider = useCallback(async (provider) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    })
    return error ? { ok: false, error: friendlyError(error) } : { ok: true }
  }, [])

  // Teléfono en formato internacional, por ejemplo +5215512345678.
  const sendPhoneCode = useCallback(async (phone) => {
    const { error } = await supabase.auth.signInWithOtp({ phone })
    return error ? { ok: false, error: friendlyError(error) } : { ok: true }
  }, [])

  const verifyPhoneCode = useCallback(async (phone, token) => {
    const { error } = await supabase.auth.verifyOtp({ phone, token, type: 'sms' })
    return error ? { ok: false, error: friendlyError(error) } : { ok: true }
  }, [])

  // Envía el correo para crear una contraseña nueva.
  const requestPasswordReset = useCallback(async (email, captchaToken) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/nueva-contrasena`,
      ...(captchaToken ? { captchaToken } : {}),
    })
    return error ? { ok: false, error: friendlyError(error) } : { ok: true }
  }, [])

  const updatePassword = useCallback(async (password) => {
    const { error } = await supabase.auth.updateUser({ password })
    return error ? { ok: false, error: friendlyError(error) } : { ok: true }
  }, [])

  // Nombre y teléfono del propio perfil.
  const updateProfile = useCallback(
    async ({ name, phone }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ name: name.trim(), phone: phone.trim() || null })
        .eq('id', user.id)
      if (error) return { ok: false, error: friendlyError(error) }

      setUser((current) => ({ ...current, name: name.trim(), phone: phone.trim() }))
      return { ok: true }
    },
    [user],
  )

  // Foto de perfil: se sube al bucket y su dirección queda en profiles.photo_url.
  // file: Blob listo para subir, o null/undefined para quitar la foto.
  const updatePhoto = useCallback(
    async (file) => {
      const previous = user?.photo || ''
      let photoUrl = ''

      try {
        if (file) photoUrl = await uploadImage(file, `perfiles/${user.id}`)
      } catch (error) {
        return { ok: false, error: friendlyError(error) }
      }

      const { error } = await supabase
        .from('profiles')
        .update({ photo_url: photoUrl || null })
        .eq('id', user.id)
      if (error) return { ok: false, error: friendlyError(error) }

      if (previous && previous !== photoUrl) removeImage(previous).catch(() => {})
      setUser((current) => (current ? { ...current, photo: photoUrl } : current))
      return { ok: true }
    },
    [user],
  )

  const logout = useCallback(async () => {
    await supabase.auth.signOut()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      loginWithProvider,
      sendPhoneCode,
      verifyPhoneCode,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      updatePhoto,
      logout,
    }),
    [
      user,
      loading,
      login,
      register,
      loginWithProvider,
      sendPhoneCode,
      verifyPhoneCode,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      updatePhoto,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
