'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingCart, Menu, X } from 'lucide-react'
import type { Category } from '@/lib/types'
import { useCartStore } from '@/store/cart'
import { formatPrice } from '@/lib/cart'

interface Props {
  categories: Category[]
  activeCategory: string
  onCategoryClick: (slug: string) => void
}

export default function Header({ categories, activeCategory, onCategoryClick }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { itemCount, totals, openCart } = useCartStore()
  const count = itemCount()
  const { total } = totals()

  return (
    <>
      <header className="sticky top-0 z-50 glass border-b border-[#2a2a2a]">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-400 rounded-full flex items-center justify-center">
              <span className="text-black font-black text-sm">B</span>
            </div>
            <span className="font-bold text-white text-lg tracking-tight">Bajoneras</span>
          </div>

          {/* Acciones */}
          <div className="flex items-center gap-3">
            {/* Carrito */}
            <button
              onClick={openCart}
              className="relative flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-semibold px-3 py-1.5 rounded-full text-sm transition-colors"
            >
              <ShoppingCart size={16} />
              {count > 0 && (
                <>
                  <span>{count}</span>
                  <span className="hidden sm:inline">• {formatPrice(total)}</span>
                  <motion.span
                    key={count}
                    initial={{ scale: 1.5 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] text-white flex items-center justify-center font-bold"
                  >
                    {count}
                  </motion.span>
                </>
              )}
            </button>

            {/* Hamburger */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-2 text-white hover:text-amber-400 transition-colors"
              aria-label="Menu"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Category nav */}
        <div className="max-w-2xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onCategoryClick(cat.slug)}
              className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat.slug
                  ? 'bg-amber-400 text-black'
                  : 'bg-[#1a1a1a] text-gray-400 hover:text-white border border-[#2a2a2a]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </header>

      {/* Mobile drawer menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-40 bg-black/60"
            />
            <motion.nav
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-72 bg-[#111] border-l border-[#2a2a2a] p-6"
            >
              <div className="flex items-center justify-between mb-8">
                <span className="text-white font-bold text-lg">Menu</span>
                <button onClick={() => setMenuOpen(false)} className="text-gray-400 hover:text-white">
                  <X size={22} />
                </button>
              </div>
              <ul className="space-y-2">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <button
                      onClick={() => { onCategoryClick(cat.slug); setMenuOpen(false) }}
                      className="w-full text-left px-4 py-3 rounded-xl text-white hover:bg-[#1a1a1a] transition-colors font-medium"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8 border-t border-[#2a2a2a] mt-8">
                <p className="text-gray-500 text-xs">Panel de administracion</p>
                <a
                  href="/admin"
                  className="mt-2 block text-amber-400 hover:text-amber-300 text-sm font-medium"
                >
                  Ir al panel →
                </a>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
