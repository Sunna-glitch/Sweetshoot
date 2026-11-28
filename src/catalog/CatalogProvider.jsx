import { useCallback, useEffect, useMemo, useState } from 'react'
import { SITE_IMAGES } from '../data/products.js'
import { friendlyError, supabase, uploadImage } from '../lib/supabase.js'
import { safeImage } from '../utils/image.js'
import { CatalogContext } from './catalogContext.js'

// Productos e imágenes del sitio desde la base de datos (la única fuente de datos).
// Mientras carga, la tienda muestra "Cargando…"; el login usa las fotos por defecto.

function fromRow(row) {
  return {
    id: row.id,
    category: row.category,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    stock: row.stock,
    image: safeImage(row.image_url),
    color: row.color,
    featured: row.featured,
    active: row.active,
    position: row.position,
  }
}

// Campos que el administrador puede editar → columna en la base de datos.
const FIELD_COLUMNS = {
  position: 'position',
  name: 'name',
  description: 'description',
  category: 'category',
  price: 'price',
  stock: 'stock',
  featured: 'featured',
  active: 'active',
}

// Si la imagen es nueva ({ blob, preview }) la sube y devuelve su URL.
async function resolveImage(value, folder) {
  if (value && typeof value === 'object' && value.blob) {
    return uploadImage(value.blob, folder)
  }
  return value
}

export default function CatalogProvider({ children }) {
  const [products, setProducts] = useState([])
  const [siteImages, setSiteImages] = useState(SITE_IMAGES)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState('')

  const refresh = useCallback(async () => {
    const [productsResult, settingsResult] = await Promise.all([
      supabase.from('products').select('*').order('position'),
      supabase.from('site_settings').select('key, value'),
    ])

    if (productsResult.error || settingsResult.error) {
      setLoadError(friendlyError(productsResult.error ?? settingsResult.error))
      return
    }

    setLoadError('')
    setProducts(productsResult.data.map(fromRow))
    // Las imágenes guardadas se validan antes de usarlas en la página.
    const saved = Object.fromEntries(settingsResult.data.map((row) => [row.key, row.value]))
    const collage = Array.isArray(saved.loginCollage) ? saved.loginCollage.map(safeImage).filter(Boolean) : []
    setSiteImages({
      ...SITE_IMAGES,
      ...saved,
      dessertsBand: safeImage(saved.dessertsBand) ?? SITE_IMAGES.dessertsBand,
      pinsBand: safeImage(saved.pinsBand),
      loginCollage: collage.length > 0 ? collage : SITE_IMAGES.loginCollage,
    })
    setReady(true)
  }, [])

  useEffect(() => {
    // Primera carga y, después, cada vez que alguien cambie productos o ajustes
    // (por ejemplo el administrador, o el stock al hacer un pedido).
    const firstLoad = setTimeout(refresh, 0)

    const channel = supabase
      .channel('catalogo')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, refresh)
      .subscribe()

    return () => {
      clearTimeout(firstLoad)
      supabase.removeChannel(channel)
    }
  }, [refresh])

  // Guarda los cambios del administrador.
  // productChanges: { [id]: { image?, name?, description?, category?, price?,
  //                          stock?, featured?, active?, isNew? } }
  // siteImageChanges: { dessertsBand?, loginCollage? }
  const saveChanges = useCallback(
    async (productChanges = {}, siteImageChanges = {}) => {
      try {
        let nextPosition = Math.max(0, ...products.map((product) => product.position ?? 0)) + 1

        for (const [id, changes] of Object.entries(productChanges)) {
          const row = { updated_at: new Date().toISOString() }
          for (const [field, column] of Object.entries(FIELD_COLUMNS)) {
            if (field in changes) row[column] = changes[field]
          }
          if ('image' in changes) row.image_url = await resolveImage(changes.image, 'productos')

          const { error } = changes.isNew
            ? await supabase.from('products').insert({ id, position: nextPosition++, ...row })
            : await supabase.from('products').update(row).eq('id', id)
          if (error) throw error
        }

        for (const [key, value] of Object.entries(siteImageChanges)) {
          const resolved = Array.isArray(value)
            ? await Promise.all(value.map((item) => resolveImage(item, 'sitio')))
            : await resolveImage(value, 'sitio')

          // "Sin imagen" se guarda como texto vacío (la columna no admite nulos).
          const { error } = await supabase
            .from('site_settings')
            .upsert({ key, value: resolved ?? '', updated_at: new Date().toISOString() })
          if (error) throw error
        }

        await refresh()
        return { ok: true }
      } catch (error) {
        return { ok: false, error: friendlyError(error) }
      }
    },
    [products, refresh],
  )

  // La tienda solo muestra los productos visibles; el admin los ve todos.
  const storeProducts = useMemo(
    () => products.filter((product) => product.active !== false),
    [products],
  )

  const value = useMemo(
    () => ({ products, storeProducts, siteImages, ready, loadError, refresh, saveChanges }),
    [products, storeProducts, siteImages, ready, loadError, refresh, saveChanges],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
