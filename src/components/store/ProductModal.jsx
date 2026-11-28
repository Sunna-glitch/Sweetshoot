import { useRef, useState } from 'react'
import { MAX_PER_PRODUCT, useCart } from '../../cart/cartContext.js'
import { formatPrice } from '../../data/products.js'
import useFocusTrap from '../../utils/useFocusTrap.js'
import PinArt from './PinArt.jsx'

// Ficha de un producto: foto grande, descripción, disponibilidad y "Añadir al carrito".
export default function ProductModal({ product, onClose }) {
  const { add, openCart } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const panelRef = useRef(null)
  useFocusTrap(panelRef, true, onClose)

  const soldOut = product.stock === 0
  const max = Math.max(1, Math.min(product.stock, MAX_PER_PRODUCT))

  function handleAdd() {
    add(product.id, quantity)
    setAdded(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-choco/40" onClick={onClose} />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        tabIndex={-1}
        className="relative grid max-h-[92svh] w-full max-w-3xl overflow-y-auto bg-white shadow-xl md:grid-cols-2"
      >
        <div className="aspect-square bg-crema md:aspect-auto">
          {product.image ? (
            <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <PinArt color={product.color} />
          )}
        </div>

        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-wider text-fresa-dark">
              {product.category === 'pines' ? 'Pines' : 'Postres'}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="-mr-2 -mt-2 flex h-9 w-9 items-center justify-center text-choco/75 hover:bg-crema hover:text-choco"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <h2 id="product-modal-title" className="mt-1 text-3xl font-bold tracking-tight">
            {product.name}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-choco/80">{product.description}</p>

          <p className="mt-6 text-3xl font-semibold">{formatPrice(product.price)}</p>
          <p className="mt-1 text-sm text-choco/75">
            {soldOut ? 'Agotado por ahora' : product.stock <= 5 ? `¡Solo quedan ${product.stock}!` : 'Disponible'}
          </p>

          {!soldOut && (
            <div className="mt-5 flex items-center gap-3">
              <span className="text-sm">Cantidad</span>
              <div className="flex items-center border border-crema-deep">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="Quitar uno"
                  className="h-9 w-9 hover:bg-crema"
                >
                  −
                </button>
                <span aria-live="polite" className="w-10 text-center text-sm font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.min(max, value + 1))}
                  aria-label="Añadir uno"
                  className="h-9 w-9 hover:bg-crema"
                >
                  +
                </button>
              </div>
            </div>
          )}

          <div className="mt-auto pt-6">
            <button
              type="button"
              onClick={handleAdd}
              disabled={soldOut}
              className="w-full bg-fresa-btn px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-fresa-dark disabled:cursor-not-allowed disabled:bg-choco/40"
            >
              {soldOut ? 'Agotado' : 'Añadir al carrito'}
            </button>
            {added && (
              <p role="status" className="mt-3 text-center text-sm">
                Añadido.{' '}
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    openCart()
                  }}
                  className="font-semibold text-fresa-dark underline underline-offset-4"
                >
                  Ver carrito
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
