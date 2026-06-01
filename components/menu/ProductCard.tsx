'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import type { Product } from '@/lib/types'
import { formatPrice } from '@/lib/cart'
import { Plus } from 'lucide-react'

interface Props {
  product: Product
  index: number
  onClick: () => void
}

export default function ProductCard({ product, index, onClick }: Props) {
  const minPrice = product.base_price
  const hasVariants = (product.product_variants?.length ?? 0) > 1

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      onClick={onClick}
      className="flex items-center gap-4 bg-[#111] hover:bg-[#1a1a1a] border border-[#2a2a2a] hover:border-amber-400/30 rounded-2xl p-3 cursor-pointer transition-all group"
    >
      {/* Image */}
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl overflow-hidden bg-[#1a1a1a]">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="120px"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🍔</div>
        )}
        {product.is_featured && (
          <span className="absolute top-1 left-1 bg-amber-400 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            TOP
          </span>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
            <span className="text-white text-xs font-bold">Agotado</span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h3 className="text-white font-bold text-base leading-tight line-clamp-2 group-hover:text-amber-400 transition-colors">
          {product.name}
        </h3>
        {product.description && (
          <p className="text-gray-500 text-xs mt-1 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        )}
        <div className="flex items-center justify-between mt-2">
          <div>
            <span className="text-amber-400 font-black text-lg">
              {formatPrice(minPrice)}
            </span>
            {hasVariants && (
              <span className="text-gray-500 text-xs ml-1">desde</span>
            )}
          </div>
        </div>
      </div>

      {/* Add button */}
      <button
        disabled={product.stock === 0}
        className="shrink-0 w-9 h-9 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 disabled:cursor-not-allowed text-black rounded-full flex items-center justify-center transition-colors"
        aria-label="Agregar"
      >
        <Plus size={18} />
      </button>
    </motion.article>
  )
}
