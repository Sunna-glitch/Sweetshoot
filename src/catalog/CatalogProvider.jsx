import { useCallback, useEffect, useMemo, useState } from 'react'
import { PRODUCTS, SITE_IMAGES } from '../data/products.js'
import { friendlyError, supabase, uploadImage } from '../lib/supabase.js'
import { CatalogContext } from './catalogContext.js'

// Productos e imágenes del sitio desde la base de datos.
// Mientras carga se muestran los valores de data/products.js.

function fromRow(row) {
  return {
    id: row.id,
    category: row.category,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    stock: row.stock,
    image: row.image_url,
    color: row.color,
    featured: row.featured,
  }
}

// Si la imagen es nueva ({ blob, preview }) la sube y devuelve su URL.
async function resolveImage(value, folder) {
  if (value && typeof value === 'object' && value.blob) {
    return uploadImage(value.blob, folder)
  }
  return value
}

export default function CatalogProvider({ children }) {
  const [products, setProducts] = useState(PRODUCTS)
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
    setSiteImages({
      ...SITE_IMAGES,
      ...Object.fromEntries(settingsResult.data.map((row) => [row.key, row.value])),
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
  // productChanges: { [id]: { image?, price?, stock? } }
  // siteImageChanges: { dessertsBand?, loginCollage? }
  const saveChanges = useCallback(
    async (productChanges = {}, siteImageChanges = {}) => {
      try {
        for (const [id, changes] of Object.entries(productChanges)) {
          const update = { updated_at: new Date().toISOString() }
          if ('image' in changes) update.image_url = await resolveImage(changes.image, 'productos')
          if ('price' in changes) update.price = changes.price
          if ('stock' in changes) update.stock = changes.stock

          const { error } = await supabase.from('products').update(update).eq('id', id)
          if (error) throw error
        }

        for (const [key, value] of Object.entries(siteImageChanges)) {
          const resolved = Array.isArray(value)
            ? await Promise.all(value.map((item) => resolveImage(item, 'sitio')))
            : await resolveImage(value, 'sitio')

          const { error } = await supabase
            .from('site_settings')
            .upsert({ key, value: resolved, updated_at: new Date().toISOString() })
          if (error) throw error
        }

        await refresh()
        return { ok: true }
      } catch (error) {
        return { ok: false, error: friendlyError(error) }
      }
    },
    [refresh],
  )

  // Vuelve a las imágenes, precios y cantidades de data/products.js.
  const resetAll = useCallback(async () => {
    const productChanges = Object.fromEntries(
      PRODUCTS.map((product) => [
        product.id,
        { image: product.image, price: product.price, stock: product.stock },
      ]),
    )
    return saveChanges(productChanges, SITE_IMAGES)
  }, [saveChanges])

  const value = useMemo(
    () => ({ products, siteImages, ready, loadError, refresh, saveChanges, resetAll }),
    [products, siteImages, ready, loadError, refresh, saveChanges, resetAll],
  )

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}
