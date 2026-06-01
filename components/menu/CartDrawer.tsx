'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import { X, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { formatPrice } from '@/lib/cart'

export default function CartDrawer() {
  const { items, closeCart, openCheckout, removeItem, updateQuantity, totals } = useCartStore()
  const { subtotal, discount_total, total } = totals()

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={closeCart}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />

      {/* Drawer */}
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 350 }}
        className="relative w-full max-w-sm bg-[#111] flex flex-col h-full border-l border-[#2a2a2a]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#2a2a2a]">
          <div className="flex items-center gap-2">
            <ShoppingCart size={20} className="text-amber-400" />
            <h2 className="text-white font-bold text-lg">Tu carrito</h2>
            <span className="text-xs bg-amber-400 text-black font-bold px-2 py-0.5 rounded-full">
              {items.reduce((s, i) => s + i.quantity, 0)}
            </span>
          </div>
          <button onClick={closeCart} className="text-gray-400 hover:text-white transition-colors">
            <X size={22} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="text-5xl mb-4">🛒</div>
              <p className="text-gray-400 font-medium">Tu carrito esta vacio</p>
              <p className="text-gray-600 text-sm mt-1">Agrega hamburguesas desde el menu</p>
              <button
                onClick={closeCart}
                className="mt-4 text-amber-400 text-sm font-semibold hover:text-amber-300"
              >
                Ver menu
              </button>
            </div>
          )}

          {items.map((item) => (
            <div
              key={item.cart_item_id}
              className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-3"
            >
              <div className="flex gap-3">
                {/* Image */}
                <div className="relative w-14 h-14 shrink-0 rounded-lg overflow-hidden bg-[#2a2a2a]">
                  {item.image_url ? (
                    <Image src={item.image_url} alt={item.product_name} fill className="object-cover" sizes="56px" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">🍔</div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-sm line-clamp-1">{item.product_name}</p>
                  {item.variant_name && (
                    <p className="text-gray-500 text-xs">{item.variant_name}</p>
                  )}
                  {item.extras.length > 0 && (
                    <p className="text-gray-500 text-xs">
                      + {item.extras.map((e) => e.name).join(', ')}
                    </p>
                  )}
                  {item.beverage && (
                    <p className="text-gray-500 text-xs">
                      🥤 {item.beverage.name}
                      {item.beverage.is_combo_price && (
                        <span className="text-green-400 ml-1">(combo)</span>
                      )}
                    </p>
                  )}
                  {item.dessert && (
                    <p className="text-gray-500 text-xs">
                      🍮 {item.dessert.name}
                      <span className="text-green-400 ml-1">(-15%)</span>
                    </p>
                  )}
                  <p className="text-amber-400 font-bold text-sm mt-1">
                    {formatPrice(
                      (item.base_price +
                        item.variant_price_adjustment +
                        item.extras.reduce((s, e) => s + e.price, 0) +
                        (item.beverage?.price ?? 0) +
                        (item.dessert?.price ?? 0)) *
                        item.quantity
                    )}
                  </p>
                </div>

                <button
                  onClick={() => removeItem(item.cart_item_id)}
                  className="self-start text-gray-600 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Quantity */}
              <div className="flex items-center gap-2 mt-3 justify-end">
                <button
                  onClick={() => updateQuantity(item.cart_item_id, item.quantity - 1)}
                  className="w-7 h-7 bg-[#2a2a2a] hover:bg-[#3a3a3a] rounded-full flex items-center justify-center text-white transition-colors"
                >
                  <Minus size={14} />
                </button>
                <span className="text-white font-bold w-5 text-center">{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.cart_item_id, item.quantity + 1)}
                  className="w-7 h-7 bg-amber-400 hover:bg-amber-300 rounded-full flex items-center justify-center text-black transition-colors"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-[#2a2a2a] space-y-3">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm text-gray-400">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount_total > 0 && (
                <div className="flex justify-between text-sm text-green-400">
                  <span>Descuento combo</span>
                  <span>-{formatPrice(discount_total)}</span>
                </div>
              )}
              <div className="flex justify-between font-black text-white text-lg border-t border-[#2a2a2a] pt-2">
                <span>Total</span>
                <span className="text-amber-400">{formatPrice(total)}</span>
              </div>
            </div>

            <button
              onClick={openCheckout}
              className="w-full h-12 bg-amber-400 hover:bg-amber-300 text-black font-black rounded-xl transition-colors text-base"
            >
              Finalizar pedido →
            </button>
          </div>
        )}
      </motion.aside>
    </div>
  )
}
