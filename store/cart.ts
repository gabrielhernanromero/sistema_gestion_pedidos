'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuidv4 } from 'uuid'
import type { CartItem, CheckoutData } from '@/lib/types'
import { calculateCartTotal } from '@/lib/cart'

interface CartStore {
  items: CartItem[]
  checkoutData: Partial<CheckoutData>
  isCartOpen: boolean
  isCheckoutOpen: boolean

  addItem: (item: Omit<CartItem, 'cart_item_id' | 'quantity'>) => void
  removeItem: (cart_item_id: string) => void
  updateQuantity: (cart_item_id: string, quantity: number) => void
  clearCart: () => void

  setCheckoutData: (data: Partial<CheckoutData>) => void
  openCart: () => void
  closeCart: () => void
  openCheckout: () => void
  closeCheckout: () => void

  totals: () => { subtotal: number; discount_total: number; total: number }
  itemCount: () => number
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      checkoutData: {},
      isCartOpen: false,
      isCheckoutOpen: false,

      addItem: (item) => {
        const newItem: CartItem = { ...item, cart_item_id: uuidv4(), quantity: 1 }
        set((s) => ({ items: [...s.items, newItem] }))
      },

      removeItem: (cart_item_id) => {
        set((s) => ({ items: s.items.filter((i) => i.cart_item_id !== cart_item_id) }))
      },

      updateQuantity: (cart_item_id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(cart_item_id)
          return
        }
        set((s) => ({
          items: s.items.map((i) =>
            i.cart_item_id === cart_item_id ? { ...i, quantity } : i
          ),
        }))
      },

      clearCart: () => set({ items: [], checkoutData: {} }),

      setCheckoutData: (data) =>
        set((s) => ({ checkoutData: { ...s.checkoutData, ...data } })),

      openCart: () => set({ isCartOpen: true }),
      closeCart: () => set({ isCartOpen: false }),
      openCheckout: () => set({ isCheckoutOpen: true, isCartOpen: false }),
      closeCheckout: () => set({ isCheckoutOpen: false }),

      totals: () => calculateCartTotal(get().items),
      itemCount: () => get().items.reduce((s, i) => s + i.quantity, 0),
    }),
    { name: 'bajoneras-cart', skipHydration: true }
  )
)
