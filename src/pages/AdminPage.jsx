import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import { useCatalog } from '../catalog/catalogContext.js'
import ImageDialog from '../components/admin/ImageDialog.jsx'
import MessagesPanel from '../components/admin/MessagesPanel.jsx'
import ProductCard from '../components/admin/ProductCard.jsx'
import ProductDialog from '../components/admin/ProductDialog.jsx'
import StatsPanel from '../components/admin/StatsPanel.jsx'
import TeamPanel from '../components/admin/TeamPanel.jsx'
import BrandLogo from '../components/store/BrandLogo.jsx'
import { COLLAGE_MAX, COLLAGE_MIN } from '../data/products.js'
import { useTheme } from '../theme/themeContext.js'
import { makeProductId } from '../utils/slug.js'

const CATEGORY_LABELS = { postres: 'Postres', pines: 'Pines' }

// Fondos de sección que el administrador puede cambiar.
const BACKGROUNDS = [
  {
    key: 'dessertsBand',
    title: 'Fondo de la sección Postres',
    hint: 'La foto que se ve detrás de la carta de postres.',
    description: 'Mejor una foto horizontal y de buena calidad: se verá oscurecida detrás de la carta de postres.',
    removable: false,
  },
  {
    key: 'pinsBand',
    title: 'Fondo de la sección Pines',
    hint: 'La foto que se ve detrás de los pines. Sin foto se usa el fondo crema.',
    description: 'Mejor una foto horizontal: se verá aclarada detrás de los pines. Si la quitas, vuelve el fondo crema liso.',
    removable: true,
  },
]

const TABS = [
  ['resumen', 'Resumen'],
  ['productos', 'Productos'],
  ['imagenes', 'Imágenes del sitio'],
  ['mensajes', 'Mensajes'],
  ['equipo', 'Equipo'],
]

export default function AdminPage() {
  const { user, logout } = useAuth()
  const { dark } = useTheme()
  const { products, siteImages, saveChanges, ready } = useCatalog()
  const [tab, setTab] = useState('resumen')
  const [unread, setUnread] = useState(0)
  const handleUnread = useCallback((value) => setUnread(value), [])
  // Panel abierto: { mode: 'create', category } o { mode: 'edit', product }.
  const [dialog, setDialog] = useState(null)
  // Imagen del sitio que se está cambiando: { key: 'dessertsBand' } o { key: 'loginCollage', index }
  // (index 'nuevo' = añadir una foto al collage).
  const [imageDialog, setImageDialog] = useState(null)
  const [status, setStatus] = useState(null)

  const grouped = useMemo(() => {
    const groups = { postres: [], pines: [] }
    for (const product of products) (groups[product.category] ??= []).push(product)
    return groups
  }, [products])

  // Guarda al momento una imagen del sitio.
  async function saveSiteImage(value) {
    const { key, index } = imageDialog
    const adding = key === 'loginCollage' && index === 'nuevo'
    const newValue =
      key !== 'loginCollage'
        ? value
        : adding
          ? [...siteImages.loginCollage, value]
          : siteImages.loginCollage.map((src, position) => (position === index ? value : src))

    const result = await saveChanges({}, { [key]: newValue })
    if (result.ok) {
      setStatus({
        type: 'ok',
        text: adding
          ? 'Foto añadida al collage.'
          : value
            ? 'Imagen actualizada. Ya se ve en la tienda.'
            : 'Imagen quitada. Se usa el fondo crema.',
      })
    }
    return result
  }

  // Quita una foto del collage (nunca por debajo del mínimo).
  async function removeCollagePhoto(index) {
    if (siteImages.loginCollage.length <= COLLAGE_MIN) return
    if (!window.confirm(`¿Quitar la foto ${index + 1} del collage?`)) return

    setStatus({ type: 'info', text: 'Quitando foto…' })
    const result = await saveChanges({}, {
      loginCollage: siteImages.loginCollage.filter((_, position) => position !== index),
    })
    setStatus(result.ok ? { type: 'ok', text: 'Foto quitada del collage.' } : { type: 'error', text: result.error })
  }

  // Mueve un producto un puesto antes (-1) o después (+1) dentro de su categoría.
  async function moveProduct(product, direction) {
    const list = grouped[product.category]
    const index = list.findIndex((item) => item.id === product.id)
    const other = list[index + direction]
    if (!other) return

    // Reasigna posiciones consecutivas para que el orden quede siempre limpio.
    const reordered = [...list]
    reordered[index] = other
    reordered[index + direction] = product
    const base = Math.min(...list.map((item) => item.position ?? 0))
    const changes = {}
    reordered.forEach((item, position) => {
      if (item.position !== base + position) changes[item.id] = { position: base + position }
    })

    setStatus({ type: 'info', text: 'Cambiando el orden…' })
    const result = await saveChanges(changes)
    setStatus(result.ok ? { type: 'ok', text: 'Orden actualizado.' } : { type: 'error', text: result.error })
  }

  // Mueve una foto del collage un puesto a la izquierda (-1) o a la derecha (+1).
  async function moveCollagePhoto(index, direction) {
    const list = [...siteImages.loginCollage]
    const target = index + direction
    if (target < 0 || target >= list.length) return
    const moved = list[index]
    list[index] = list[target]
    list[target] = moved
    const result = await saveChanges({}, { loginCollage: list })
    if (!result.ok) setStatus({ type: 'error', text: result.error })
  }

  // Los productos se guardan al momento desde su panel.
  async function submitProduct(changes) {
    const isEdit = dialog.mode === 'edit'
    const id = isEdit ? dialog.product.id : makeProductId(changes.name)
    const result = await saveChanges({ [id]: isEdit ? changes : { isNew: true, ...changes } })

    if (result.ok) {
      const name = changes.name ?? dialog.product?.name
      setStatus({
        type: 'ok',
        text: isEdit ? `"${name}" actualizado.` : `"${name}" creado. Ya aparece en la tienda.`,
      })
    }
    return result
  }

  const collage = siteImages.loginCollage

  return (
    <div className="min-h-svh bg-crema text-choco" data-theme={dark ? 'dark' : undefined}>
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:px-6">
          <BrandLogo />
          <span className="border-l border-crema-deep pl-4 text-sm font-medium text-fresa-dark">
            Administración
          </span>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <Link to="/pedidos" className="text-choco/75 hover:text-fresa-dark">
              Pedidos
            </Link>
            <Link to="/tienda" className="text-choco/75 hover:text-fresa-dark">
              Ver tienda
            </Link>
            <button type="button" onClick={logout} className="text-choco/75 hover:text-fresa-dark">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-32 pt-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Hola, {user.name}</h1>
            <p className="mt-1 text-sm text-choco/75">
              Gestiona productos, imágenes y equipo. Al guardar, todos los clientes ven los cambios al momento.
            </p>
          </div>
        </div>

        <div role="tablist" className="mt-8 flex gap-6 border-b border-crema-deep">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors ${
                tab === id ? 'border-fresa text-choco' : 'border-transparent text-choco/75 hover:text-choco'
              }`}
            >
              {label}
              {id === 'mensajes' && unread > 0 && (
                <span className="ml-1.5 rounded-full bg-fresa-btn px-1.5 text-[11px] font-semibold text-white">{unread}</span>
              )}
            </button>
          ))}
        </div>

        {tab === 'resumen' && (
          <StatsPanel products={products} onEditProduct={(item) => setDialog({ mode: 'edit', product: item })} />
        )}

        {tab === 'productos' && !ready && <p className="mt-10 text-sm text-choco/75">Cargando productos…</p>}

        {tab === 'productos' &&
          ready &&
          Object.entries(grouped).map(([category, items]) => (
            <section key={category} className="mt-10">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-2xl font-bold tracking-tight">{CATEGORY_LABELS[category] ?? category}</h2>
                <button
                  type="button"
                  onClick={() => setDialog({ mode: 'create', category })}
                  className="border border-choco px-3 py-1.5 text-sm font-medium transition-colors hover:bg-choco hover:text-white"
                >
                  + Nuevo producto
                </button>
              </div>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onEdit={(item) => setDialog({ mode: 'edit', product: item })}
                    onMove={(direction) => moveProduct(product, direction)}
                    isFirst={index === 0}
                    isLast={index === items.length - 1}
                  />
                ))}
              </ul>
            </section>
          ))}

        {tab === 'imagenes' && (
          <>
            <section className="mt-10">
              <h2 className="text-2xl font-bold tracking-tight">Fondos de sección</h2>
              <ul className="mt-4 grid gap-4 md:grid-cols-2">
                {BACKGROUNDS.map((background) => {
                  const src = siteImages[background.key]
                  return (
                    <li key={background.key} className="border border-crema-deep bg-white p-4">
                      <p className="font-semibold">{background.title}</p>
                      <p className="mt-0.5 text-sm text-choco/75">{background.hint}</p>
                      <div className="mt-3 aspect-[16/7] overflow-hidden bg-crema">
                        {src ? (
                          <img src={src} alt={background.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-choco/75">
                            Sin foto · fondo crema liso
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setImageDialog({ key: background.key })}
                        className="mt-3 w-full border border-choco px-4 py-2 text-sm font-medium transition-colors hover:bg-choco hover:text-white"
                      >
                        Cambiar imagen
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>

            <section className="mt-12">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Collage del login</h2>
                  <p className="mt-1 text-sm text-choco/75">
                    Las fotos que se mueven en la pantalla de inicio de sesión. Alterna postres y pines para que se vea variado.
                  </p>
                </div>
                <p className="text-sm font-medium">
                  {collage.length} de {COLLAGE_MAX} fotos
                  <span className="ml-1 font-normal text-choco/75">(mínimo {COLLAGE_MIN})</span>
                </p>
              </div>
              <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {collage.map((src, index) => (
                  <li key={`${index}-${src}`} className="border border-crema-deep bg-white p-2">
                    <div className="relative aspect-[4/5] overflow-hidden bg-crema">
                      <img src={src} alt={`Foto ${index + 1} del collage`} className="h-full w-full object-cover" />
                      <span className="absolute left-1.5 top-1.5 bg-white/90 px-1.5 text-[11px] font-semibold">
                        {index + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setImageDialog({ key: 'loginCollage', index })}
                      className="mt-2 w-full border border-crema-deep px-2 py-1.5 text-xs font-medium transition-colors hover:border-choco hover:bg-choco hover:text-white"
                    >
                      Cambiar imagen
                    </button>
                    <div className="mt-1 flex">
                      <button
                        type="button"
                        onClick={() => moveCollagePhoto(index, -1)}
                        disabled={index === 0}
                        aria-label={`Mover la foto ${index + 1} antes`}
                        className="flex-1 py-1 text-xs text-choco/75 hover:text-choco disabled:opacity-30"
                      >
                        ◀
                      </button>
                      <button
                        type="button"
                        onClick={() => moveCollagePhoto(index, 1)}
                        disabled={index === collage.length - 1}
                        aria-label={`Mover la foto ${index + 1} después`}
                        className="flex-1 py-1 text-xs text-choco/75 hover:text-choco disabled:opacity-30"
                      >
                        ▶
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCollagePhoto(index)}
                      disabled={collage.length <= COLLAGE_MIN}
                      title={collage.length <= COLLAGE_MIN ? `Debe haber al menos ${COLLAGE_MIN} fotos` : undefined}
                      className="mt-1 w-full px-2 py-1 text-xs text-choco/75 hover:text-fresa-dark disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-choco/75"
                    >
                      Quitar
                    </button>
                  </li>
                ))}
                {collage.length < COLLAGE_MAX && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setImageDialog({ key: 'loginCollage', index: 'nuevo' })}
                      className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1 border-2 border-dashed border-crema-deep bg-white text-sm font-medium text-choco/75 transition-colors hover:border-fresa hover:text-fresa-dark"
                    >
                      <span className="text-3xl leading-none">+</span>
                      Añadir foto
                    </button>
                  </li>
                )}
              </ul>
              {collage.length <= COLLAGE_MIN && (
                <p className="mt-3 text-xs text-choco/75">
                  Hay {COLLAGE_MIN} fotos, el mínimo: para quitar una, añade otra primero.
                </p>
              )}
            </section>
          </>
        )}

        {tab === 'mensajes' && <MessagesPanel onCountChange={handleUnread} />}

        {tab === 'equipo' && <TeamPanel currentUserId={user.id} />}
      </main>

      {dialog && (
        <ProductDialog
          key={dialog.mode === 'edit' ? dialog.product.id : `nuevo-${dialog.category}`}
          open
          mode={dialog.mode}
          product={dialog.product}
          category={dialog.category}
          onClose={() => setDialog(null)}
          onSubmit={submitProduct}
        />
      )}

      {imageDialog && (() => {
        const background = BACKGROUNDS.find((item) => item.key === imageDialog.key)
        return background ? (
          <ImageDialog
            title={background.title}
            description={background.description}
            current={siteImages[background.key]}
            aspect="aspect-[16/7]"
            maxSize={1600}
            removable={background.removable}
            emptyText="Sin foto · se usará el fondo crema liso"
            onClose={() => setImageDialog(null)}
            onSave={saveSiteImage}
          />
        ) : (
          <ImageDialog
            title={imageDialog.index === 'nuevo' ? 'Nueva foto del collage' : `Foto ${imageDialog.index + 1} del collage`}
            description="Mejor una foto vertical: se verá moviéndose en la pantalla de inicio de sesión."
            current={imageDialog.index === 'nuevo' ? null : siteImages.loginCollage[imageDialog.index]}
            aspect="aspect-[4/5] max-w-60 mx-auto"
            maxSize={900}
            onClose={() => setImageDialog(null)}
            onSave={saveSiteImage}
          />
        )
      })()}

      {status && ['resumen', 'productos', 'imagenes'].includes(tab) && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-crema-deep bg-white">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
            <p
              role="status"
              className={`mr-auto text-sm ${status.type === 'error' ? 'text-fresa-dark' : 'text-choco/80'}`}
            >
              {status.text}
            </p>
            <button
              type="button"
              onClick={() => setStatus(null)}
              aria-label="Cerrar aviso"
              className="px-2 text-sm text-choco/75 hover:text-choco"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
