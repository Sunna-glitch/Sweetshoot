import { createContext, useContext } from 'react'

// Máximo por producto en un pedido (la base de datos aplica el mismo límite).
export const MAX_PER_PRODUCT = 20

export const CartContext = createContext(null)

export function useCart() {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error('useCart debe usarse dentro de un CartProvider')
  }

  return context
}
