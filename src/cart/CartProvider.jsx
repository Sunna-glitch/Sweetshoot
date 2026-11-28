import { useCallback, useEffect, useMemo, useState } from 'react'
import { useCatalog } from '../catalog/catalogContext.js'
import { placeOrder } from '../orders/api.js'
import { CartContext } from './cartContext.js'

// El carrito vive en el navegador (sobrevive a recargas). Al reservar se crea
// el pedido en la base de datos, que vuelve a comprobar precios y stock.
const STORAGE_KEY = 'sweetshot:cart'

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) ? saved.filter((item) => item.productId && item.quantity > 0) : []
  } catch {
    return []
  }
}

export default function CartProvider({ children }) {
  const { storeProducts } = useCatalog()
  const [items, setItems] = useState(readCart)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Sin almacenamiento disponible el carrito solo dura mientras la página esté abierta.
    }
  }, [items])

  // Une cada línea del carrito con los datos actuales del producto.
  const lines = useMemo(
    () =>
      items.map((item) => {
        const product = storeProducts.find((candidate) => candidate.id === item.productId)
        return {
          ...item,
          product,
          available: Boolean(product) && product.stock > 0,
          tooMany: Boolean(product) && item.quantity > product.stock,
        }
      }),
    [items, storeProducts],
  )

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const total = lines.reduce(
    (sum, line) => sum + (line.product ? line.product.price * line.quantity : 0),
    0,
  )

  const add = useCallback((productId, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((item) => item.productId === productId)
      return existing
        ? current.map((item) =>
            item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item,
          )
        : [...current, { productId, quantity }]
    })
  }, [])

  const setQuantity = useCallback((productId, quantity) => {
    setItems((current) =>
      quantity <= 0
        ? current.filter((item) => item.productId !== productId)
        : current.map((item) => (item.productId === productId ? { ...item, quantity } : item)),
    )
  }, [])

  const remove = useCallback((productId) => {
    setItems((current) => current.filter((item) => item.productId !== productId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const checkout = useCallback(
    async (pickup) => {
      const valid = lines.filter((line) => line.available)
      if (valid.length === 0) return { ok: false, error: 'Tu carrito está vacío.' }

      const result = await placeOrder(
        valid.map((line) => ({ product_id: line.productId, quantity: line.quantity })),
        pickup,
      )
      if (result.ok) setItems([])
      return result
    },
    [lines],
  )

  const value = useMemo(
    () => ({
      lines,
      count,
      total,
      open,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
      add,
      setQuantity,
      remove,
      clear,
      checkout,
    }),
    [lines, count, total, open, add, setQuantity, remove, clear, checkout],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
