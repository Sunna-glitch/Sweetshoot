import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import { useCart } from '../cart/cartContext.js'
import { useCatalog } from '../catalog/catalogContext.js'
import AddToCartButton from '../components/store/AddToCartButton.jsx'
import BrandLogo from '../components/store/BrandLogo.jsx'
import CartDrawer from '../components/store/CartDrawer.jsx'
import ContactForm from '../components/store/ContactForm.jsx'
import PinArt from '../components/store/PinArt.jsx'
import ProductCarousel from '../components/store/ProductCarousel.jsx'
import ProductModal from '../components/store/ProductModal.jsx'
import SideMenu from '../components/store/SideMenu.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { MENU_ITEMS } from '../data/menu.js'
import { GROW_SERVICES, SERVICES, formatPrice } from '../data/products.js'
import { useTheme } from '../theme/themeContext.js'
import { normalizeText } from '../utils/slug.js'

function ProductThumb({ product, className = '' }) {
  return product.image ? (
    <img src={product.image} alt="" loading="lazy" className={`h-full w-full object-cover ${className}`} />
  ) : (
    <PinArt color={product.color} />
  )
}

export default function HomePage() {
  const { user, logout } = useAuth()
  const { storeProducts: products, siteImages, ready, loadError } = useCatalog()
  const { count, openCart } = useCart()
  const { dark, background } = useTheme()
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [active, setActive] = useState('inicio')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)

  const featured = products.filter((product) => product.featured)
  const desserts = products.filter((product) => product.category === 'postres')
  const pins = products.filter((product) => product.category === 'pines')
  const term = normalizeText(query.trim())
  const results = term
    ? products.filter((product) => normalizeText(`${product.name} ${product.description}`).includes(term))
    : []

  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const closeProduct = useCallback(() => setSelected(null), [])
  const closeUserMenu = useCallback(() => setUserMenuOpen(false), [])

  useEffect(() => {
    if (!userMenuOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setUserMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [userMenuOpen])

  function goToSection(id) {
    const item = MENU_ITEMS.find((entry) => entry.id === id)
    setActive(id)
    setMenuOpen(false)
    document.getElementById(item?.target ?? id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-svh bg-white text-choco" data-theme={dark ? 'dark' : undefined}>
      <header className="sticky top-0 z-30 border-b border-crema-deep bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
            aria-expanded={menuOpen}
            aria-controls="side-menu"
            className="flex h-10 w-10 items-center justify-center text-choco transition-colors hover:bg-crema"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <button type="button" onClick={() => goToSection('inicio')} aria-label="Ir al inicio">
            <BrandLogo />
          </button>

          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((open) => !open)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label={`Menú de ${user.name}`}
                className="flex items-center gap-2 px-1.5 py-1.5 text-sm text-choco transition-colors hover:bg-crema"
              >
                <UserAvatar user={user} size="h-9 w-9" />
                <span className="hidden max-w-[9rem] truncate font-medium sm:block">{user.name}</span>
                <svg
                  viewBox="0 0 24 24"
                  className={`h-4 w-4 shrink-0 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {userMenuOpen && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={closeUserMenu}
                    className="fixed inset-0 z-40 cursor-default"
                  />
                  <div role="menu" className="absolute right-0 z-50 mt-1 w-52 border border-crema-deep bg-white py-1 shadow-lg">
                    <Link
                      role="menuitem"
                      to="/perfil"
                      onClick={closeUserMenu}
                      className="block px-4 py-2.5 text-choco/80 transition-colors hover:bg-crema hover:text-choco"
                    >
                      Configuración
                    </Link>
                    <Link
                      role="menuitem"
                      to="/mis-pedidos"
                      onClick={closeUserMenu}
                      className="block px-4 py-2.5 text-choco/80 transition-colors hover:bg-crema hover:text-choco"
                    >
                      Mis pedidos
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={logout}
                      className="block w-full px-4 py-2.5 text-left text-choco/80 transition-colors hover:bg-crema hover:text-choco"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={openCart}
              aria-label={`Abrir carrito (${count} ${count === 1 ? 'producto' : 'productos'})`}
              className="relative flex h-10 w-10 items-center justify-center text-choco transition-colors hover:bg-crema"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 7h12l-1 12H7L6 7Z" />
                <path d="M9 7a3 3 0 0 1 6 0" />
              </svg>
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-fresa-btn px-1 text-[11px] font-semibold text-white">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <CartDrawer />
      {selected && <ProductModal product={selected} onClose={closeProduct} />}

      <SideMenu open={menuOpen} active={active} onSelect={goToSection} onClose={closeMenu} user={user} onLogout={logout} />

      <main>
        <section
          id="inicio"
          className="relative scroll-mt-16 bg-crema"
          style={
            background
              ? {
                  backgroundImage: `url("${background}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }
              : undefined
          }
        >
          {background && (
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{ backgroundColor: dark ? 'rgb(70 44 34 / 0.78)' : 'rgb(255 241 224 / 0.72)' }}
            />
          )}
          <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6 py-16 sm:py-20">
            <BrandLogo variant="stacked" />
            <div className="mt-10 flex w-full max-w-md flex-col gap-3 sm:flex-row">
              <label htmlFor="buscar" className="sr-only">
                Buscar postres y pines
              </label>
              <input
                id="buscar"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar postres y pines…"
                className="min-w-0 flex-1 border border-crema-deep bg-white px-4 py-3 text-sm outline-none placeholder:text-choco/75 focus:border-fresa"
              />
              <button
                type="button"
                onClick={() => goToSection('postres')}
                className="bg-choco px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-choco-dark"
              >
                Ver postres
              </button>
            </div>
          </div>
        </section>

        {loadError && (
          <p role="alert" className="mx-auto mt-6 max-w-6xl border-l-2 border-fresa px-6 text-sm text-fresa-dark">
            No se pudieron cargar los productos: {loadError}
          </p>
        )}

        {term && (
          <section aria-live="polite" className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight">
                {results.length === 0 ? 'Sin resultados' : `${results.length} resultado${results.length === 1 ? '' : 's'}`}
              </h2>
              <button type="button" onClick={() => setQuery('')} className="text-sm text-choco/75 underline underline-offset-4">
                Limpiar búsqueda
              </button>
            </div>
            {results.length === 0 ? (
              <p className="mt-2 text-sm text-choco/75">Prueba con otra palabra, por ejemplo “flan” o “pin”.</p>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {results.map((product) => (
                  <li key={product.id} className="border border-crema-deep">
                    <button type="button" onClick={() => setSelected(product)} className="block w-full text-left">
                      <div className="aspect-square bg-crema">
                        <ProductThumb product={product} />
                      </div>
                      <p className="px-3 pt-3 font-medium">{product.name}</p>
                    </button>
                    <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1">
                      <p className="text-sm text-fresa-dark">{formatPrice(product.price)}</p>
                      <AddToCartButton product={product} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="mb-6 text-3xl font-bold tracking-tight">Destacados</h2>
          {ready ? (
            <ProductCarousel products={featured} />
          ) : (
            <div aria-label="Cargando productos" className="h-72 animate-pulse bg-crema" />
          )}
        </section>

        <section
          id="postres"
          className="relative scroll-mt-16 bg-choco bg-cover bg-center text-white"
          style={{ backgroundImage: `url("${siteImages.dessertsBand}")` }}
        >
          <div aria-hidden="true" className="absolute inset-0 bg-choco/85" />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
            <div>
              <h2 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">Postres</h2>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-crema">
                Hechos en casa. Reserva el tuyo y te avisamos cuando esté listo.
              </p>
            </div>
            <ul className="divide-y divide-crema/20 border-y border-crema/20">
              {!ready && <li className="py-6 text-sm text-crema">Cargando postres…</li>}
              {desserts.map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-4">
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="flex min-w-0 flex-1 items-center gap-4 text-left"
                    aria-label={`Ver ${item.name}`}
                  >
                    <span className="h-16 w-16 shrink-0 overflow-hidden">
                      <ProductThumb product={item} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-semibold underline-offset-4 hover:underline">{item.name}</span>
                      <span className="mt-0.5 block text-sm text-crema/85">{item.description}</span>
                    </span>
                  </button>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <p className="text-lg font-semibold text-frosting">{formatPrice(item.price)}</p>
                    <AddToCartButton product={item} variant="light" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="pines"
          className="relative scroll-mt-16 bg-crema bg-cover bg-center"
          style={siteImages.pinsBand ? { backgroundImage: `url("${siteImages.pinsBand}")` } : undefined}
        >
          {siteImages.pinsBand && <div aria-hidden="true" className="absolute inset-0 bg-crema/85" />}
          <div className="relative mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_2fr] lg:gap-20">
            <div>
              <h2 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">Pines</h2>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-choco/80">Diseños propios en edición limitada.</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3">
              {!ready && <li className="text-sm text-choco/75">Cargando pines…</li>}
              {pins.map((pin) => (
                <li key={pin.id}>
                  <button type="button" onClick={() => setSelected(pin)} className="block w-full text-left" aria-label={`Ver ${pin.name}`}>
                    <span className="block aspect-square overflow-hidden">
                      <ProductThumb product={pin} />
                    </span>
                    <span className="mt-3 block font-medium underline-offset-4 hover:underline">{pin.name}</span>
                  </button>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="text-sm text-fresa-dark">{formatPrice(pin.price)}</p>
                    <AddToCartButton product={pin} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="servicios" className="scroll-mt-16">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">Servicios</h2>
            <ul className="mt-10 grid border-t border-crema-deep sm:grid-cols-3">
              {SERVICES.map((service) => (
                <li
                  key={service.id}
                  className="border-b border-crema-deep py-6 sm:border-b-0 sm:border-r sm:px-6 sm:first:pl-0 sm:last:border-r-0"
                >
                  <p className="text-lg font-semibold">{service.name}</p>
                  <p className="mt-1 text-sm text-choco/80">{service.text}</p>
                </li>
              ))}
            </ul>
            <div className="mt-10 max-w-2xl">
              <h3 className="text-xl font-bold">Pide información</h3>
              <p className="mt-1 text-sm text-choco/80">Cuéntanos qué necesitas y te contactamos.</p>
              <div className="mt-4">
                <ContactForm defaultService="fotos" />
              </div>
            </div>
          </div>
        </section>

        <section id="crecer" className="scroll-mt-16 bg-fresa-btn text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
            <div>
              <h2 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">¿Quieres crecer?</h2>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white">
                Un espacio para apoyar a emprendedores, con costo adicional.
              </p>
              <ul className="mt-8 divide-y divide-white/30 border-y border-white/30">
                {GROW_SERVICES.map((service) => (
                  <li key={service} className="py-4 text-lg font-medium">
                    {service}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-xl font-bold">Cuéntanos tu idea</h3>
              <div className="mt-4">
                <ContactForm defaultService="crecer" tone="dark" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-crema">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <BrandLogo />
          <span className="text-xs text-choco/75">© Sweetshot · {user.name}</span>
        </div>
      </footer>
    </div>
  )
}
