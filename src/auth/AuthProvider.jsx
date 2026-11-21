import { useMemo, useState } from 'react'
import { AuthContext } from './authContext.js'

const SESSION_KEY = 'sweetshoot:session'
const USERS_KEY = 'sweetshoot:users'

const DEFAULT_USERS = [
  {
    id: 1,
    name: 'Comprador demo',
    email: 'comprador@sweetshoot.com',
    password: '123456',
    role: 'buyer',
  },
  {
    id: 2,
    name: 'Vendedor demo',
    email: 'vendedor@sweetshoot.com',
    password: '123456',
    role: 'seller',
  },
]

function readJSON(key, fallback) {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user))
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.provider ? { provider: user.provider } : {}),
    ...(user.phone ? { phone: user.phone } : {}),
  }
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readJSON(SESSION_KEY, null))

  function login(email, password) {
    const users = readJSON(USERS_KEY, DEFAULT_USERS)
    const found = users.find(
      (candidate) =>
        candidate.email === email.trim().toLowerCase() &&
        candidate.password === password,
    )

    if (!found) {
      return { ok: false, error: 'Correo o contraseña incorrectos.' }
    }

    const sessionUser = publicUser(found)
    saveSession(sessionUser)
    setUser(sessionUser)
    return { ok: true }
  }

  function register(name, email, password) {
    const users = readJSON(USERS_KEY, DEFAULT_USERS)
    const normalizedEmail = email.trim().toLowerCase()

    if (users.some((candidate) => candidate.email === normalizedEmail)) {
      return { ok: false, error: 'Ese correo ya está registrado.' }
    }

    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'buyer',
    }

    localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]))

    const sessionUser = publicUser(newUser)
    saveSession(sessionUser)
    setUser(sessionUser)
    return { ok: true }
  }

  function loginWithProvider(provider, identifier) {
    const users = readJSON(USERS_KEY, DEFAULT_USERS)
    const email =
      provider === 'phone' ? '' : `${provider}.user@sweetshoot.com`

    let found = users.find((candidate) =>
      provider === 'phone'
        ? candidate.phone === identifier
        : candidate.email === email,
    )

    if (!found) {
      found = {
        id: Date.now(),
        name:
          provider === 'google'
            ? 'Usuario Google'
            : provider === 'apple'
              ? 'Usuario Apple'
              : 'Usuario',
        email,
        ...(provider === 'phone' ? { phone: identifier } : {}),
        password: null,
        role: 'buyer',
        provider,
      }

      localStorage.setItem(USERS_KEY, JSON.stringify([...users, found]))
    }

    const sessionUser = publicUser(found)
    saveSession(sessionUser)
    setUser(sessionUser)
    return { ok: true }
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      register,
      loginWithProvider,
      logout,
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
