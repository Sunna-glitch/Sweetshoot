import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/authContext.js'
import { useCatalog } from '../catalog/catalogContext.js'
import { placeOrder } from '../orders/api.js'
import { CartContext, MAX_PER_PRODUCT } from './cartContext.js'

// El carrito vive en el navegador, separado por cuenta (sobrevive a recargas y
// no se mezcla si otra persona entra en el mismo equipo). Al reservar se crea
// el pedido en la base de datos, que vuelve a comprobar precios y stock.
const storageKey = (userId) => `sweetshot:cart:${userId ?? 'invitado'}`

function readCart(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(userId)))
    return Array.isArray(saved) ? saved.filter((item) => item.productId && item.quantity > 0) : []
  } catch {
    return []
  }
}

export default function CartProvider({ children }) {
  const { storeProducts } = useCatalog()
  const { user } = useAuth()
  const userId = user?.id
  const [cart, setCart] = useState(() => ({ owner: userId, items: readCart(userId) }))
  const [open, setOpen] = useState(false)

  // Al cambiar de cuenta (o cerrar sesión) se carga el carrito de esa cuenta.
  const items = cart.owner === userId ? cart.items : readCart(userId)
  if (cart.owner !== userId) setCart({ owner: userId, items })

  const setItems = useCallback(
    (update) =>
      setCart((current) => ({
        owner: current.owner,
        items: typeof update === 'function' ? update(current.items) : update,
      })),
    [],
  )

  useEffect(() => {
    try {
      localStorage.setItem(storageKey(cart.owner), JSON.stringify(cart.items))
    } catch {
      // Sin almacenamiento disponible el carrito solo dura mientras la página esté abierta.
    }
  }, [cart])

  // Une cada línea del carrito con los datos actuales del producto.
  const lines = useMemo(
    () =>
      items.map((item) => {
        const product = storeProducts.find((candidate) => candidate.id === item.productId)
        return {
          ...item,
          product,
          available: Boolean(product) && product.stock > 0,
          tooMany: Boolean(product) && item.quantity > Math.min(product.stock, MAX_PER_PRODUCT),
        }
      }),
    [items, storeProducts],
  )

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const total = lines.reduce(
    (sum, line) => sum + (line.product ? line.product.price * line.quantity : 0),
    0,
  )

  const add = useCallback(
    (productId, quantity = 1) => {
      setItems((current) => {
        const existing = current.find((item) => item.productId === productId)
        return existing
          ? current.map((item) =>
              item.productId === productId
                ? { ...item, quantity: Math.min(MAX_PER_PRODUCT, item.quantity + quantity) }
                : item,
            )
          : [...current, { productId, quantity: Math.min(MAX_PER_PRODUCT, quantity) }]
      })
    },
    [setItems],
  )

  const setQuantity = useCallback(
    (productId, quantity) => {
      setItems((current) =>
        quantity <= 0
          ? current.filter((item) => item.productId !== productId)
          : current.map((item) => (item.productId === productId ? { ...item, quantity } : item)),
      )
    },
    [setItems],
  )

  const remove = useCallback(
    (productId) => setItems((current) => current.filter((item) => item.productId !== productId)),
    [setItems],
  )

  const clear = useCallback(() => setItems([]), [setItems])

  // options: { pickup, notes, pickupAt }
  const checkout = useCallback(
    async (options) => {
      const valid = lines.filter((line) => line.available)
      if (valid.length === 0) return { ok: false, error: 'Tu carrito está vacío.' }

      const result = await placeOrder(
        valid.map((line) => ({ product_id: line.productId, quantity: line.quantity })),
        options,
      )
      if (result.ok) setItems([])
      return result
    },
    [lines, setItems],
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
