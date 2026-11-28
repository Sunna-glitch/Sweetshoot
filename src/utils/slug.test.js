import { describe, expect, it } from 'vitest'
import { makeProductId, normalizeText, slugify } from './slug.js'

describe('normalizeText', () => {
  it('quita mayúsculas y acentos', () => {
    expect(normalizeText('Flán Casero ÑANDÚ')).toBe('flan casero nandu')
  })
})

describe('slugify', () => {
  it('convierte un nombre en identificador', () => {
    expect(slugify('Pedazo de Bizcocho')).toBe('pedazo-de-bizcocho')
  })

  it('quita acentos y símbolos', () => {
    expect(slugify('¡Dulces enchilados! (250 g)')).toBe('dulces-enchilados-250-g')
  })

  it('no deja guiones al principio ni al final al recortar', () => {
    const slug = slugify('a'.repeat(39) + ' bcd')
    expect(slug.length).toBeLessThanOrEqual(40)
    expect(slug.endsWith('-')).toBe(false)
  })
})

describe('makeProductId', () => {
  it('añade un sufijo aleatorio de 4 caracteres', () => {
    expect(makeProductId('Tarta de fresa', () => 0.123456)).toMatch(/^tarta-de-fresa-[a-z0-9]{4}$/)
  })

  it('usa "producto" si el nombre no tiene letras', () => {
    expect(makeProductId('¡¡¡', () => 0.5)).toMatch(/^producto-[a-z0-9]{4}$/)
  })

  it('genera identificadores distintos para el mismo nombre', () => {
    const ids = new Set(Array.from({ length: 50 }, () => makeProductId('Flan')))
    expect(ids.size).toBeGreaterThan(45)
  })
})
