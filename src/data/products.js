// Datos fijos del sitio. Los productos viven en la base de datos (tabla products);
// los de ejemplo se cargan con supabase/migrations/20261124000000_inicial.sql.

const photo = (id, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=70`



export const SERVICES = [
  { id: 'fotos', name: 'Fotos', text: 'Sesiones y fotografía de producto.' },
  { id: 'creador', name: 'Creador de páginas', text: 'Diseño de páginas web para tu negocio.' },
  { id: 'electricidad', name: 'Electricidad', text: 'Instalaciones y reparaciones eléctricas.' },
]

// Opciones del formulario de contacto (deben coincidir con la base de datos).
export const SERVICE_OPTIONS = [
  { id: 'fotos', label: 'Fotos' },
  { id: 'creador', label: 'Creador de páginas' },
  { id: 'electricidad', label: 'Electricidad' },
  { id: 'crecer', label: '¿Quieres crecer? (apoyo a emprendedores)' },
  { id: 'otro', label: 'Otra consulta' },
]

export const GROW_SERVICES = [
  'Ayuda y acompañamiento para tu negocio',
  'Creación de tu página web',
  'Ideas para emprender',
]

export const PICKUP_OPTIONS = [
  { id: 'virtual', label: 'Virtual' },
  { id: 'presencial', label: 'Presencial' },
]

// Imágenes del sitio que el administrador puede cambiar.
export const COLLAGE_MIN = 12
export const COLLAGE_MAX = 25

export const SITE_IMAGES = {
  dessertsBand: photo('photo-1606313564200-e75d5e30476c', 1920),
  // Sin foto: la sección Pines usa el fondo crema liso.
  pinsBand: null,
  // Alterna postre y pin. Las fotos de /collage están en public/collage.
  loginCollage: [
    '/collage/gomitas-enchiladas-1.webp',
    '/collage/pines-anime.webp',
    photo('photo-1563729784474-d77dbb933a9e', 500),
    '/collage/stickers-aesthetic.webp',
    '/collage/gomitas-enchiladas-2.webp',
    '/collage/pines-variados.webp',
    photo('photo-1499636136210-6f4ee915583e', 500),
    '/collage/stickers-anime.webp',
    photo('photo-1565958011703-44f9829ba187', 500),
    '/collage/stickers-gatos.webp',
    photo('photo-1578985545062-69928b1d9587', 500),
    '/collage/pines-anime.webp',
  ],
}

export function formatPrice(value) {
  return `$${value.toLocaleString('es')}`
}
