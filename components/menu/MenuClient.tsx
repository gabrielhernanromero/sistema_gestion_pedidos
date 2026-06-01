'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { Category, Product, Beverage, Extra } from '@/lib/types'
import { useCartStore } from '@/store/cart'
import Header from './Header'
import HeroCarousel from './HeroCarousel'
import ProductCard from './ProductCard'
import ProductModal from './ProductModal'
import CartDrawer from './CartDrawer'
import CheckoutStepper from './CheckoutStepper'
import { track } from '@/lib/tracking'

interface Props {
  categories: Category[]
  products: Product[]
  beverages: Beverage[]
  extras: Extra[]
  beverageComboDiscountPct: number
  dessertComboDiscountPct: number
}

export default function MenuClient({ categories, products, beverages, extras, beverageComboDiscountPct, dessertComboDiscountPct }: Props) {
  const [activeCategory, setActiveCategory] = useState(categories[0]?.slug ?? '')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})
  const { isCartOpen, isCheckoutOpen } = useCartStore()

  // Rehydrate zustand store
  useEffect(() => {
    useCartStore.persist.rehydrate()
    track('product_view', undefined, { page: 'menu' })
  }, [])

  // Intersection observer para highlight de secciones
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveCategory(entry.target.id)
          }
        }
      },
      { rootMargin: '-40% 0px -40% 0px' }
    )
    for (const el of Object.values(sectionRefs.current)) {
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [categories])

  const scrollToCategory = (slug: string) => {
    sectionRefs.current[slug]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const featuredProducts = products.filter((p) => p.is_featured)

  // Postres: productos cuya categoría contenga "postre" en nombre o slug
  const dessertCategoryIds = categories
    .filter((c) => c.name.toLowerCase().includes('postre') || c.slug.toLowerCase().includes('postre'))
    .map((c) => c.id)
  const desserts = products.filter((p) => dessertCategoryIds.includes(p.category_id))

  const handleProductClick = (product: Product) => {
    setSelectedProduct(product)
    track('modal_open', product.id)
  }

  return (
    <>
      <Header
        categories={categories}
        activeCategory={activeCategory}
        onCategoryClick={scrollToCategory}
      />

      <main className="pb-32">
        {/* Hero carousel con productos destacados */}
        {featuredProducts.length > 0 && (
          <HeroCarousel products={featuredProducts} onProductClick={handleProductClick} />
        )}

        {/* Listado por sección */}
        {categories.map((cat) => {
          const catProducts = products.filter((p) => p.category_id === cat.id)
          if (catProducts.length === 0) return null
          return (
            <section
              key={cat.id}
              id={cat.slug}
              ref={(el) => { sectionRefs.current[cat.slug] = el }}
              className="px-4 pt-10 max-w-2xl mx-auto"
            >
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <span className="w-1 h-6 bg-amber-400 rounded-full inline-block" />
                {cat.name}
              </h2>
              <div className="flex flex-col gap-4">
                {catProducts.map((product, i) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={i}
                    onClick={() => handleProductClick(product)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </main>

      {/* Modal de producto */}
      <AnimatePresence>
        {selectedProduct && (
          <ProductModal
            key={selectedProduct.id}
            product={selectedProduct}
            beverages={beverages}
            extras={extras}
            desserts={desserts}
            beverageComboDiscountPct={beverageComboDiscountPct}
            dessertComboDiscountPct={dessertComboDiscountPct}
            onClose={() => setSelectedProduct(null)}
          />
        )}
      </AnimatePresence>

      {/* Carrito */}
      <AnimatePresence>
        {isCartOpen && <CartDrawer />}
      </AnimatePresence>

      {/* Checkout */}
      <AnimatePresence>
        {isCheckoutOpen && <CheckoutStepper />}
      </AnimatePresence>
    </>
  )
}
