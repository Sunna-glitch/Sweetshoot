// Marcas de acento que quedan sueltas tras normalize('NFD') (de U+0300 a U+036F).
const ACCENTS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'g')

// Minúsculas y sin acentos, para comparar textos: "Flán Casero" -> "flan casero".
export function normalizeText(text) {
  return text.toLowerCase().normalize('NFD').replace(ACCENTS, '')
}

// Convierte un texto en un identificador para URLs: "Tarta de Fresa" -> "tarta-de-fresa".
export function slugify(text, maxLength = 40) {
  return normalizeText(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLength)
    .replace(/-$/, '')
}

// Identificador legible y único para un producto nuevo: "tarta-de-fresa-x7k2".
export function makeProductId(name, random = Math.random) {
  return `${slugify(name) || 'producto'}-${random().toString(36).slice(2, 6).padEnd(4, '0')}`
}
