import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import { useCatalog } from '../catalog/catalogContext.js'
import ImagePicker from '../components/admin/ImagePicker.jsx'
import BrandLogo from '../components/store/BrandLogo.jsx'
import PinArt from '../components/store/PinArt.jsx'

const CATEGORY_LABELS = { postres: 'Postres', pines: 'Pines' }

function toNumber(value) {
  return value === '' ? NaN : Number(value)
}

export default function AdminPage() {
  const { user, logout } = useAuth()
  const { products, siteImages, saveChanges, resetAll } = useCatalog()
  const [tab, setTab] = useState('productos')
  const [productDrafts, setProductDrafts] = useState({})
  const [siteDrafts, setSiteDrafts] = useState({})
  const [status, setStatus] = useState(null)
  const [saving, setSaving] = useState(false)

  const dirty = Object.keys(productDrafts).length > 0 || Object.keys(siteDrafts).length > 0

  const grouped = useMemo(() => {
    const groups = {}
    for (const product of products) {
      ;(groups[product.category] ??= []).push(product)
    }
    return groups
  }, [products])

  const errors = useMemo(() => {
    const found = {}
    for (const [id, draft] of Object.entries(productDrafts)) {
      if ('price' in draft && !(toNumber(draft.price) >= 0)) found[id] = 'Precio no válido'
      if ('stock' in draft && !(Number.isInteger(toNumber(draft.stock)) && toNumber(draft.stock) >= 0)) {
        found[id] = 'La cantidad debe ser un número entero, 0 o más'
      }
    }
    return found
  }, [productDrafts])

  function editProduct(id, field, value) {
    setStatus(null)
    setProductDrafts((drafts) => ({ ...drafts, [id]: { ...drafts[id], [field]: value } }))
  }

  function editSiteImage(key, value) {
    setStatus(null)
    setSiteDrafts((drafts) => ({ ...drafts, [key]: value }))
  }

  function editCollage(index, value) {
    const current = siteDrafts.loginCollage ?? siteImages.loginCollage
    editSiteImage(
      'loginCollage',
      current.map((src, position) => (position === index ? value : src)),
    )
  }

  function discard() {
    setProductDrafts({})
    setSiteDrafts({})
    setStatus(null)
  }

  async function save() {
    if (Object.keys(errors).length > 0) {
      setStatus({ type: 'error', text: 'Revisa los campos marcados antes de guardar.' })
      return
    }

    const productChanges = Object.fromEntries(
      Object.entries(productDrafts).map(([id, draft]) => [
        id,
        {
          ...draft,
          ...('price' in draft ? { price: toNumber(draft.price) } : {}),
          ...('stock' in draft ? { stock: toNumber(draft.stock) } : {}),
        },
      ]),
    )

    setSaving(true)
    setStatus({ type: 'info', text: 'Guardando…' })
    const result = await saveChanges(productChanges, siteDrafts)
    setSaving(false)
    if (result.ok) {
      discard()
      setStatus({ type: 'ok', text: 'Cambios guardados. Ya se ven en la tienda.' })
    } else {
      setStatus({ type: 'error', text: result.error })
    }
  }

  async function handleReset() {
    if (!window.confirm('¿Volver a las imágenes, precios y cantidades originales? Se perderán los cambios guardados.')) {
      return
    }
    discard()
    setSaving(true)
    const result = await resetAll()
    setSaving(false)
    setStatus(
      result.ok
        ? { type: 'ok', text: 'Se restablecieron los valores originales.' }
        : { type: 'error', text: result.error },
    )
  }

  const collage = siteDrafts.loginCollage ?? siteImages.loginCollage

  return (
    <div className="min-h-svh bg-crema text-choco">
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6">
          <BrandLogo />
          <span className="border-l border-crema-deep pl-4 text-sm font-medium text-fresa">
            Administración
          </span>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <Link to="/pedidos" className="text-choco/70 hover:text-fresa">
              Pedidos
            </Link>
            <Link to="/tienda" className="text-choco/70 hover:text-fresa">
              Ver tienda
            </Link>
            <button type="button" onClick={logout} className="text-choco/70 hover:text-fresa">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-32 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Hola, {user.name}</h1>
            <p className="mt-1 text-sm text-choco/70">
              Cambia imágenes, precios y cantidades. Al guardar, todos los clientes ven los cambios al momento.
            </p>
          </div>
          <button type="button" onClick={handleReset} className="text-sm text-choco/60 underline-offset-4 hover:text-fresa hover:underline">
            Restablecer valores originales
          </button>
        </div>

        <div role="tablist" className="mt-8 flex gap-6 border-b border-crema-deep">
          {[
            ['productos', 'Productos'],
            ['imagenes', 'Imágenes del sitio'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors ${
                tab === id ? 'border-fresa text-choco' : 'border-transparent text-choco/50 hover:text-choco'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'productos' &&
          Object.entries(grouped).map(([category, items]) => (
            <section key={category} className="mt-10">
              <h2 className="text-2xl font-bold tracking-tight">{CATEGORY_LABELS[category] ?? category}</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((product) => {
                  const draft = productDrafts[product.id] ?? {}
                  const image = draft.image ?? product.image
                  const price = draft.price ?? product.price
                  const stock = draft.stock ?? product.stock
                  const soldOut = toNumber(stock) === 0

                  return (
                    <li
                      key={product.id}
                      className={`border bg-white p-4 ${
                        Object.keys(draft).length ? 'border-fresa' : 'border-crema-deep'
                      }`}
                    >
                      <ImagePicker
                        src={image}
                        label={product.name}
                        aspect="aspect-[4/3]"
                        fallback={<PinArt color={product.color} />}
                        onChange={(value) => editProduct(product.id, 'image', value)}
                      />

                      <div className="mt-4 flex items-start justify-between gap-2">
                        <p className="font-semibold">{product.name}</p>
                        {soldOut && (
                          <span className="shrink-0 bg-choco px-2 py-0.5 text-[11px] font-medium text-white">
                            Agotado
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <label className="text-xs text-choco/70">
                          Precio ($)
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            value={price}
                            onChange={(event) => editProduct(product.id, 'price', event.target.value)}
                            className="mt-1 w-full border border-crema-deep bg-white px-2 py-2 text-sm text-choco outline-none focus:border-fresa"
                          />
                        </label>
                        <label className="text-xs text-choco/70">
                          Cantidad
                          <input
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            value={stock}
                            onChange={(event) => editProduct(product.id, 'stock', event.target.value)}
                            className="mt-1 w-full border border-crema-deep bg-white px-2 py-2 text-sm text-choco outline-none focus:border-fresa"
                          />
                        </label>
                      </div>

                      {errors[product.id] && (
                        <p className="mt-2 text-xs text-fresa-dark">{errors[product.id]}</p>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}

        {tab === 'imagenes' && (
          <>
            <section className="mt-10">
              <h2 className="text-2xl font-bold tracking-tight">Fondo de la sección Postres</h2>
              <div className="mt-4 max-w-md border border-crema-deep bg-white p-4">
                <ImagePicker
                  src={siteDrafts.dessertsBand ?? siteImages.dessertsBand}
                  label="Fondo de Postres"
                  aspect="aspect-[16/7]"
                  maxSize={1600}
                  onChange={(value) => editSiteImage('dessertsBand', value)}
                />
              </div>
            </section>

            <section className="mt-12">
              <h2 className="text-2xl font-bold tracking-tight">Collage del login</h2>
              <p className="mt-1 text-sm text-choco/70">Las fotos que se mueven en la pantalla de inicio de sesión.</p>
              <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {collage.map((src, index) => (
                  <li key={index} className="border border-crema-deep bg-white p-2">
                    <ImagePicker
                      src={src}
                      label={`Foto ${index + 1} del collage`}
                      aspect="aspect-[4/5]"
                      onChange={(value) => editCollage(index, value)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>

      {(dirty || status) && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-crema-deep bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
            <p
              role="status"
              className={`mr-auto text-sm ${status?.type === 'error' ? 'text-fresa-dark' : 'text-choco/80'}`}
            >
              {status ? status.text : 'Tienes cambios sin guardar.'}
            </p>
            {dirty && (
              <>
                <button type="button" onClick={discard} disabled={saving} className="px-4 py-2 text-sm text-choco/70 hover:text-choco">
                  Descartar
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="bg-fresa px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-fresa-dark disabled:opacity-60"
                >
                  {saving ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
