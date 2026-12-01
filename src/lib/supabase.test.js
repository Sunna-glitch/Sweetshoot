import { describe, expect, it } from 'vitest'
import { friendlyError } from './supabase.js'

describe('friendlyError', () => {
  it.each([
    ['Invalid login credentials', 'Correo o contraseña incorrectos.'],
    ['User already registered', 'Ese correo ya está registrado.'],
    ['Email not confirmed', 'Confirma tu correo'],
    ['Password should be at least 6 characters', 'al menos 6 caracteres'],
    ['For security purposes, rate limit exceeded', 'Demasiados intentos'],
    ['Unsupported provider: provider is not enabled', 'aún no está activado'],
    ['TypeError: Failed to fetch', 'No hay conexión'],
    ['New password should be different from the old password.', 'distinta de la anterior'],
    ['captcha protection: request disallowed (invalid-input-response)', 'no eres un robot'],
  ])('traduce "%s"', (message, expected) => {
    expect(friendlyError({ message })).toContain(expected)
  })

  it('deja pasar los mensajes que ya vienen en español de la base de datos', () => {
    expect(friendlyError({ message: 'Ya tienes 3 pedidos pendientes.' })).toBe('Ya tienes 3 pedidos pendientes.')
  })

  it('tiene un mensaje por defecto', () => {
    expect(friendlyError(null)).toBe('Algo salió mal. Inténtalo de nuevo.')
  })
})
