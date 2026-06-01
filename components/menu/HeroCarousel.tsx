'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import type { Product } from '@/lib/types'
import { formatPrice } from '@/lib/cart'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  products: Product[]
  onProductClick: (product: Product) => void
}

export default function HeroCarousel({ products, onProductClick }: Props) {
  const [current, setCurrent] = useState(0)
  const [direction, setDirection] = useState(1)

  useEffect(() => {
    const t = setInterval(() => {
      setDirection(1)
      setCurrent((c) => (c + 1) % products.length)
    }, 4000)
    return () => clearInterval(t)
  }, [products.length])

  const go = (dir: number) => {
    setDirection(dir)
    setCurrent((c) => (c + dir + products.length) % products.length)
  }

  const product = products[current]

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? '60%' : '-60%', opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d < 0 ? '60%' : '-60%', opacity: 0 }),
  }

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#1a1a0a] to-[#0a0a0a] h-72 sm:h-80">
      <AnimatePresence custom={direction} mode="wait">
        <motion.div
          key={product.id}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
          className="absolute inset-0 flex items-center"
        >
          {/* BG glow */}
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-amber-400 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10 w-full max-w-2xl mx-auto px-6 flex items-center gap-6">
            {/* Image */}
            <div className="relative w-40 h-40 sm:w-48 sm:h-48 shrink-0">
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt={product.name}
                  fill
                  className="object-cover rounded-2xl"
                  sizes="200px"
                  priority
                />
              ) : (
                <div className="w-full h-full bg-[#1a1a1a] rounded-2xl flex items-center justify-center text-5xl">
                  🍔
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <span className="text-amber-400 text-xs font-semibold uppercase tracking-wider">
                Destacado
              </span>
              <h3 className="text-white text-2xl font-black mt-1 leading-tight line-clamp-2">
                {product.name}
              </h3>
              {product.description && (
                <p className="text-gray-400 text-sm mt-1 line-clamp-2">{product.description}</p>
              )}
              <div className="flex items-center gap-3 mt-3">
                <span className="text-amber-400 font-black text-xl">
                  {formatPrice(product.base_price)}
                </span>
                <button
                  onClick={() => onProductClick(product)}
                  className="bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2 rounded-full text-sm transition-colors"
                >
                  Pedir
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Controls */}
      <button
        onClick={() => go(-1)}
        className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-black/50 hover:bg-black/80 rounded-full flex items-center justify-center text-white transition-colors"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        onClick={() => go(1)}
        className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-black/50 hover:bg-black/80 rounded-full flex items-center justify-center text-white transition-colors"
      >
        <ChevronRight size={18} />
      </button>

      {/* Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
        {products.map((_, i) => (
          <button
            key={i}
            onClick={() => { setDirection(i > current ? 1 : -1); setCurrent(i) }}
            className={`h-1.5 rounded-full transition-all ${
              i === current ? 'bg-amber-400 w-4' : 'bg-white/30 w-1.5'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
