// Catálogo de ejemplo hasta que conectemos la base de datos.
// Las fotos son provisionales (Unsplash); se cambiarán por las de los productos reales.

const photo = (id, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=70`

export const PRODUCTS = [
  {
    id: 'dulces-enchilados',
    category: 'postres',
    name: 'Dulces enchilados',
    description: 'Gomitas cubiertas de chile y chamoy. Bolsa de 250 g.',
    price: 90,
    stock: 20,
    image: photo('photo-1582058091505-f87a2e55a40f'),
    featured: true,
  },
  {
    id: 'flan',
    category: 'postres',
    name: 'Flan',
    description: 'Flan casero de vainilla con caramelo. Porción individual.',
    price: 60,
    stock: 12,
    image: photo('photo-1488477181946-6428a0291777'),
    featured: true,
  },
  {
    id: 'galletitas',
    category: 'postres',
    name: 'Galletitas',
    description: 'Galletas con chispas de chocolate, recién horneadas. Paquete de 6.',
    price: 75,
    stock: 30,
    image: photo('photo-1499636136210-6f4ee915583e'),
    featured: true,
  },
  {
    id: 'bizcocho',
    category: 'postres',
    name: 'Pedazo de bizcocho',
    description: 'Bizcocho esponjoso relleno de crema y fresas. Una porción.',
    price: 55,
    stock: 10,
    image: photo('photo-1565958011703-44f9829ba187'),
    featured: true,
  },
  {
    id: 'pin-cupcake',
    category: 'pines',
    name: 'Pin cupcake',
    description: 'Pin metálico esmaltado de 3 cm con cierre de mariposa.',
    price: 120,
    stock: 25,
    image: null,
    color: 'frosting',
    featured: true,
  },
  {
    id: 'pin-fresa',
    category: 'pines',
    name: 'Pin fresa',
    description: 'Pin metálico esmaltado de 3 cm.',
    price: 120,
    stock: 25,
    image: null,
    color: 'fresa',
  },
  {
    id: 'pin-chocolate',
    category: 'pines',
    name: 'Pin chocolate',
    description: 'Pin metálico esmaltado de 3 cm.',
    price: 120,
    stock: 25,
    image: null,
    color: 'choco',
  },
]


export const SERVICES = [
  { id: 'fotos', name: 'Fotos', text: 'Sesiones y fotografía de producto.' },
  { id: 'creador', name: 'Creador de páginas', text: 'Diseño de páginas web para tu negocio.' },
  { id: 'electricidad', name: 'Electricidad', text: 'Instalaciones y reparaciones eléctricas.' },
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
    '/collage/gomitas-enchiladas-1.jpg',
    '/collage/pines-anime.jpg',
    photo('photo-1563729784474-d77dbb933a9e', 500),
    '/collage/stickers-aesthetic.jpg',
    '/collage/gomitas-enchiladas-2.jpg',
    '/collage/pines-variados.jpg',
    photo('photo-1499636136210-6f4ee915583e', 500),
    '/collage/stickers-anime.jpg',
    photo('photo-1565958011703-44f9829ba187', 500),
    '/collage/stickers-gatos.jpg',
    photo('photo-1578985545062-69928b1d9587', 500),
    '/collage/pines-anime.jpg',
  ],
}

export function formatPrice(value) {
  return `$${value.toLocaleString('es')}`
}
