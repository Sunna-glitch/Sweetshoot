import { useEffect, useState } from 'react'
import { useCart } from '../../cart/cartContext.js'

// Botón "Añadir" que confirma brevemente al pulsarlo.
// variant: 'light' (sobre fondo oscuro) o 'dark' (sobre fondo claro).
export default function AddToCartButton({ product, quantity = 1, variant = 'dark', className = '', onAdded }) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 1500)
    return () => clearTimeout(timer)
  }, [added])

  const soldOut = product.stock === 0
  const styles =
    variant === 'light'
      ? 'border border-crema/60 text-crema hover:bg-crema hover:text-choco disabled:hover:bg-transparent disabled:hover:text-crema'
      : 'border border-choco text-choco hover:bg-choco hover:text-white disabled:hover:bg-transparent disabled:hover:text-choco'

  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => {
        add(product.id, quantity)
        setAdded(true)
        onAdded?.()
      }}
      aria-label={soldOut ? `${product.name} agotado` : `Añadir ${product.name} al carrito`}
      className={`px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    >
      {soldOut ? 'Agotado' : added ? 'Añadido ✓' : 'Añadir'}
    </button>
  )
}
