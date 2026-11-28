import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../../cart/cartContext.js'
import { PICKUP_OPTIONS, formatPrice } from '../../data/products.js'
import PinArt from './PinArt.jsx'

// Panel lateral derecho con el carrito y el botón para reservar.
export default function CartDrawer() {
  const { lines, total, open, closeCart, setQuantity, remove, checkout } = useCart()
  const [pickup, setPickup] = useState(PICKUP_OPTIONS[1].id)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const closeButton = useRef(null)

  useEffect(() => {
    if (!open) return

    closeButton.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKey(event) {
      if (event.key === 'Escape') closeCart()
    }
    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, closeCart])

  function handleClose() {
    closeCart()
    if (result?.ok) setResult(null)
  }

  async function handleCheckout() {
    setBusy(true)
    setResult(null)
    setResult(await checkout(pickup))
    setBusy(false)
  }

  const blocked = lines.some((line) => line.tooMany || !line.available)
  const empty = lines.length === 0

  return (
    <div className={`fixed inset-0 z-50 ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div
        onClick={handleClose}
        className={`absolute inset-0 bg-choco/30 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
      />

      <aside
        role="dialog"
        aria-label="Carrito"
        inert={!open}
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-crema-deep px-5 py-4">
          <h2 className="text-lg font-bold">Tu carrito</h2>
          <button
            ref={closeButton}
            type="button"
            onClick={handleClose}
            aria-label="Cerrar carrito"
            className="flex h-9 w-9 items-center justify-center text-choco/60 hover:bg-crema hover:text-choco"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {result?.ok ? (
          <div className="flex flex-1 flex-col justify-center px-6 text-center">
            <p className="text-2xl font-bold">¡Pedido #{result.orderId} reservado!</p>
            <p className="mt-2 text-sm text-choco/70">
              Te avisaremos por correo cuando esté listo para recoger. Pagas al recoger.
            </p>
            <Link
              to="/mis-pedidos"
              onClick={handleClose}
              className="mx-auto mt-6 bg-choco px-5 py-2.5 text-sm font-medium text-white hover:bg-choco-dark"
            >
              Ver mis pedidos
            </Link>
          </div>
        ) : empty ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="font-semibold">Tu carrito está vacío</p>
            <p className="mt-1 text-sm text-choco/60">Añade postres o pines desde la tienda.</p>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-crema-deep overflow-y-auto px-5">
              {lines.map((line) => (
                <li key={line.productId} className="flex gap-3 py-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden bg-crema">
                    {line.product?.image ? (
                      <img src={line.product.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <PinArt color={line.product?.color} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{line.product?.name ?? 'Producto no disponible'}</p>
                    {line.product && (
                      <p className="text-sm text-choco/60">{formatPrice(line.product.price)} c/u</p>
                    )}
                    {!line.available && <p className="mt-1 text-xs text-fresa-dark">Ya no está disponible.</p>}
                    {line.available && line.tooMany && (
                      <p className="mt-1 text-xs text-fresa-dark">Solo quedan {line.product.stock}.</p>
                    )}

                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex items-center border border-crema-deep">
                        <button
                          type="button"
                          onClick={() => setQuantity(line.productId, line.quantity - 1)}
                          aria-label={`Quitar uno de ${line.product?.name ?? 'producto'}`}
                          className="h-7 w-7 hover:bg-crema"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(line.productId, line.quantity + 1)}
                          disabled={!line.product || line.quantity >= line.product.stock}
                          aria-label={`Añadir uno de ${line.product?.name ?? 'producto'}`}
                          className="h-7 w-7 hover:bg-crema disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(line.productId)}
                        className="text-xs text-choco/60 underline-offset-4 hover:text-fresa hover:underline"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                  {line.product && (
                    <p className="shrink-0 font-semibold">{formatPrice(line.product.price * line.quantity)}</p>
                  )}
                </li>
              ))}
            </ul>

            <div className="border-t border-crema-deep bg-crema px-5 py-4">
              <fieldset>
                <legend className="text-xs font-medium uppercase tracking-wider text-fresa">Modalidad</legend>
                <div className="mt-2 flex gap-4">
                  {PICKUP_OPTIONS.map((option) => (
                    <label key={option.id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="cart-pickup"
                        value={option.id}
                        checked={pickup === option.id}
                        onChange={() => setPickup(option.id)}
                        className="h-4 w-4 accent-fresa"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-sm text-choco/70">Total</span>
                <span className="text-2xl font-bold">{formatPrice(total)}</span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={busy || blocked}
                className="mt-4 w-full bg-fresa px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-fresa-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? 'Reservando…' : 'Reservar pedido'}
              </button>
              <p className="mt-2 text-center text-xs text-choco/60">
                {blocked ? 'Ajusta las cantidades marcadas para continuar.' : 'Pagas al recoger.'}
              </p>

              {result && !result.ok && (
                <p role="alert" className="mt-3 border-l-2 border-fresa pl-3 text-xs text-fresa-dark">
                  {result.error}
                </p>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
