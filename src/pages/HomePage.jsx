import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/authContext.js'
import { useCart } from '../cart/cartContext.js'
import { useCatalog } from '../catalog/catalogContext.js'
import AddToCartButton from '../components/store/AddToCartButton.jsx'
import BrandLogo from '../components/store/BrandLogo.jsx'
import CartDrawer from '../components/store/CartDrawer.jsx'
import PinArt from '../components/store/PinArt.jsx'
import ProductCarousel from '../components/store/ProductCarousel.jsx'
import SideMenu from '../components/store/SideMenu.jsx'
import { MENU_ITEMS } from '../data/menu.js'
import { GROW_SERVICES, SERVICES, formatPrice } from '../data/products.js'

export default function HomePage() {
  const { user, logout } = useAuth()
  const { storeProducts: products, siteImages } = useCatalog()
  const { count, openCart } = useCart()
  const featured = products.filter((product) => product.featured)
  const desserts = products.filter((product) => product.category === 'postres')
  const pins = products.filter((product) => product.category === 'pines')
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('inicio')

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  function goToSection(id) {
    const item = MENU_ITEMS.find((entry) => entry.id === id)
    setActive(id)
    setMenuOpen(false)
    document
      .getElementById(item?.target ?? id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-svh bg-white text-choco">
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

          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <Link to="/mis-pedidos" className="hidden text-sm text-choco/70 hover:text-fresa sm:block">
              Mis pedidos
            </Link>
            <button
              type="button"
              onClick={openCart}
              aria-label={`Abrir carrito (${count} productos)`}
              className="relative flex h-10 w-10 items-center justify-center text-choco transition-colors hover:bg-crema"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 7h12l-1 12H7L6 7Z" />
                <path d="M9 7a3 3 0 0 1 6 0" />
              </svg>
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-fresa px-1 text-[11px] font-semibold text-white">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <CartDrawer />

      <SideMenu
        open={menuOpen}
        active={active}
        onSelect={goToSection}
        onClose={closeMenu}
        user={user}
        onLogout={logout}
      />

      <main>
        <section id="inicio" className="scroll-mt-16 bg-crema">
          <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-16 sm:py-24">
            <BrandLogo variant="stacked" />
            <button
              type="button"
              onClick={() => goToSection('postres')}
              className="mt-10 bg-choco px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-choco-dark"
            >
              Ver postres
            </button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="mb-6 text-3xl font-bold tracking-tight">Destacados</h2>
          <ProductCarousel products={featured} />
        </section>

        <section
          id="postres"
          className="relative scroll-mt-16 bg-choco bg-cover bg-center text-white"
          style={{ backgroundImage: `url(${siteImages.dessertsBand})` }}
        >
          <div aria-hidden="true" className="absolute inset-0 bg-choco/85" />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
            <div>
              <h2 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">Postres</h2>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-crema/80">
                Hechos en casa. Reserva el tuyo y te avisamos cuando esté listo.
              </p>
            </div>
            <ul className="divide-y divide-crema/20 border-y border-crema/20">
              {desserts.map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-4">
                  <img
                    src={item.image}
                    alt=""
                    className="h-16 w-16 shrink-0 object-cover"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-semibold">{item.name}</p>
                    <p className="mt-0.5 text-sm text-crema/70">{item.description}</p>
                  </div>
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
          style={siteImages.pinsBand ? { backgroundImage: `url(${siteImages.pinsBand})` } : undefined}
        >
          {siteImages.pinsBand && <div aria-hidden="true" className="absolute inset-0 bg-crema/85" />}
          <div className="relative mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_2fr] lg:gap-20">
            <div>
              <h2 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">Pines</h2>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-choco/70">
                Diseños propios en edición limitada.
              </p>
            </div>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3">
              {pins.map((pin) => (
                <li key={pin.id}>
                  <div className="aspect-square">
                    {pin.image ? (
                      <img src={pin.image} alt={pin.name} className="h-full w-full object-cover" />
                    ) : (
                      <PinArt color={pin.color} />
                    )}
                  </div>
                  <p className="mt-3 font-medium">{pin.name}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="text-sm text-fresa">{formatPrice(pin.price)}</p>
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
                  <p className="mt-1 text-sm text-choco/70">{service.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="crecer" className="scroll-mt-16 bg-fresa text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
            <div>
              <h2 className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">
                ¿Quieres crecer?
              </h2>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/85">
                Un espacio para apoyar a emprendedores, con costo adicional.
              </p>
            </div>
            <ul className="divide-y divide-white/30 border-y border-white/30">
              {GROW_SERVICES.map((service) => (
                <li key={service} className="py-5 text-lg font-medium">
                  {service}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="bg-crema">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
          <BrandLogo />
          <span className="text-xs text-choco/60">© Sweetshot · {user.name}</span>
        </div>
      </footer>
    </div>
  )
}
