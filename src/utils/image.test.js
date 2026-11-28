import { describe, expect, it } from 'vitest'
import { imageSrc, isSafeImageUrl, safeImage } from './image.js'

describe('isSafeImageUrl', () => {
  it.each([
    'https://images.unsplash.com/photo-1?auto=format&fit=crop&w=500&q=70',
    'http://ejemplo.com/foto.png',
    '/collage/pines-anime.webp',
    'https://anhzbtgotzybfwwlnlvp.supabase.co/storage/v1/object/public/images/productos/1-ab.jpg',
  ])('acepta %s', (url) => {
    expect(isSafeImageUrl(url)).toBe(true)
  })

  it.each([
    ['vacío', ''],
    ['sin protocolo', 'ejemplo.com/foto.png'],
    ['protocolo relativo', '//malo.com/foto.png'],
    ['javascript', 'javascript:alert(1)'],
    ['data', 'data:image/png;base64,AAAA'],
    ['con espacios', 'https://x.com/a b.png'],
    ['con comillas', 'https://x.com/a".png'],
    ['con paréntesis', 'https://x.com/a).png'],
    ['con barra invertida', 'https://x.com/a\\b.png'],
    ['con etiquetas', 'https://x.com/<script>.png'],
    ['no es texto', null],
  ])('rechaza %s', (_, url) => {
    expect(isSafeImageUrl(url)).toBe(false)
  })

  it('rechaza direcciones larguísimas', () => {
    expect(isSafeImageUrl(`https://x.com/${'a'.repeat(2100)}`)).toBe(false)
  })
})

describe('safeImage', () => {
  it('devuelve la imagen si es segura y null si no', () => {
    expect(safeImage('/collage/a.webp')).toBe('/collage/a.webp')
    expect(safeImage('javascript:alert(1)')).toBeNull()
  })
})

describe('imageSrc', () => {
  it('usa la vista previa de una imagen sin subir', () => {
    expect(imageSrc({ blob: {}, preview: 'blob:local' })).toBe('blob:local')
  })

  it('usa el texto de una imagen ya guardada', () => {
    expect(imageSrc('https://x.com/a.png')).toBe('https://x.com/a.png')
  })

  it('devuelve null sin imagen', () => {
    expect(imageSrc(null)).toBeNull()
  })
})
