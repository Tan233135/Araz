import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import api from '../lib/api'
import { useAuth } from './AuthContext'

const CartContext = createContext(null)

/*
  Holds the signed-in customer's cart. Only customers have a cart, so for
  guests / vendors / admins this stays empty and the API is never called.
*/
export function CartProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState({ items: [], subtotal: 0 })
  const [loading, setLoading] = useState(false)

  const isCustomer = user?.role === 'customer'

  const refresh = useCallback(async () => {
    if (!isCustomer) {
      setCart({ items: [], subtotal: 0 })
      return
    }
    setLoading(true)
    try {
      const { data } = await api.get('/cart/')
      setCart(data)
    } catch {
      setCart({ items: [], subtotal: 0 })
    } finally {
      setLoading(false)
    }
  }, [isCustomer])

  useEffect(() => {
    refresh()
  }, [refresh])

  const addItem = async (productId, quantity = 1) => {
    const { data } = await api.post('/cart/items/', { product: productId, quantity })
    setCart(data)
    return data
  }

  const updateItem = async (itemId, quantity) => {
    const { data } = await api.patch(`/cart/items/${itemId}/`, { quantity })
    setCart(data)
  }

  const removeItem = async (itemId) => {
    const { data } = await api.delete(`/cart/items/${itemId}/`)
    setCart(data)
  }

  const count = cart.items.reduce((n, i) => n + i.quantity, 0)

  const value = { cart, count, loading, isCustomer, refresh, addItem, updateItem, removeItem }
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
