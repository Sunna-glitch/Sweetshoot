import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MENU_ITEMS } from './menu.js'
import { COLLAGE_MAX, COLLAGE_MIN, SERVICE_OPTIONS, SITE_IMAGES, formatPrice } from './products.js'
import { isSafeImageUrl } from '../utils/image.js'

const sql = readFileSync(new URL('../../supabase/migrations/20261128000000_seguridad_y_funciones.sql', import.meta.url), 'utf8')

describe('formatPrice', () => {
  it('pone el símbolo de pesos', () => {
    expect(formatPrice(90)).toBe('$90')
  })
})

describe('menú lateral', () => {
  it('cada opción lleva a una sección o a una página', () => {
    for (const item of MENU_ITEMS) {
      expect(Boolean(item.target) !== Boolean(item.href)).toBe(true)
    }
  })

  it('no repite identificadores', () => {
    const ids = MENU_ITEMS.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('formulario de contacto', () => {
  it('solo ofrece servicios que acepta la base de datos', () => {
    const allowed = sql.match(/service in \(([^)]+)\)/)[1]
    for (const option of SERVICE_OPTIONS) {
      expect(allowed).toContain(`'${option.id}'`)
    }
  })
})

describe('imágenes por defecto', () => {
  it('el collage respeta el mínimo y el máximo', () => {
    expect(SITE_IMAGES.loginCollage.length).toBeGreaterThanOrEqual(COLLAGE_MIN)
    expect(SITE_IMAGES.loginCollage.length).toBeLessThanOrEqual(COLLAGE_MAX)
  })

  it('todas las imágenes son direcciones seguras', () => {
    for (const src of [SITE_IMAGES.dessertsBand, ...SITE_IMAGES.loginCollage]) {
      expect(isSafeImageUrl(src)).toBe(true)
    }
  })

  it('las fotos propias existen en public/', () => {
    for (const src of SITE_IMAGES.loginCollage.filter((item) => item.startsWith('/'))) {
      expect(() => readFileSync(new URL(`../../public${src}`, import.meta.url))).not.toThrow()
    }
  })
})
