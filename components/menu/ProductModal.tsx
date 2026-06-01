'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import { X, ChevronRight, ChevronLeft, ShoppingCart, Check } from 'lucide-react'
import type { Product, Extra, Beverage, CartExtra, CartBeverage, CartDessert } from '@/lib/types'
import { useCartStore } from '@/store/cart'
import { formatPrice, calculateItemPrice } from '@/lib/cart'
import { track } from '@/lib/tracking'
import { toast } from 'sonner'

type Step = 'variant' | 'extras' | 'beverage' | 'dessert' | 'confirm'

interface SelectedConfig {
  variant_id: string | null
  variant_name: string | null
  variant_price_adjustment: number
  extras: CartExtra[]
  beverage: CartBeverage | null
  dessert: CartDessert | null
}

function buildEmptyConfig(): SelectedConfig {
  return {
    variant_id: null,
    variant_name: null,
    variant_price_adjustment: 0,
    extras: [],
    beverage: null,
    dessert: null,
  }
}

interface Props {
  product: Product
  beverages: Beverage[]
  extras: Extra[]
  desserts: Product[]
  beverageComboDiscountPct: number
  dessertComboDiscountPct: number
  onClose: () => void
}

export default function ProductModal({ product, beverages, extras, desserts, beverageComboDiscountPct, dessertComboDiscountPct, onClose }: Props) {
  const [step, setStep] = useState<Step>('variant')
  const [config, setConfig] = useState<SelectedConfig>(buildEmptyConfig())
  const [direction, setDirection] = useState(1)
  const { addItem, openCart } = useCartStore()

  const STEPS: Step[] = ['variant', 'extras', 'beverage', 'dessert', 'confirm']
  const stepIndex = STEPS.indexOf(step)

  const productExtras = extras.filter((e) =>
    product.product_extras?.some((pe) => (pe as { stock_item: Extra }).stock_item.id === e.id)
  )
  const hasVariants = (product.product_variants?.length ?? 0) > 0

  // Si no hay variantes, saltar directamente a extras
  useEffect(() => {
    if (!hasVariants) setStep('extras')
  }, [hasVariants])

  const navigate = (newStep: Step, dir: number) => {
    setDirection(dir)
    setStep(newStep)
  }

  const handleVariantSelect = (variantId: string, variantName: string, adj: number) => {
    setConfig((c) => ({
      ...c,
      variant_id: variantId,
      variant_name: variantName,
      variant_price_adjustment: adj,
    }))
  }

  const toggleExtra = (extra: Extra) => {
    setConfig((c) => {
      const exists = c.extras.find((e) => e.id === extra.id)
      return {
        ...c,
        extras: exists
          ? c.extras.filter((e) => e.id !== extra.id)
          : [...c.extras, { id: extra.id, name: extra.name, price: extra.price }],
      }
    })
  }

  const handleBeverageSelect = (bev: Beverage | null) => {
    if (!bev) {
      setConfig((c) => ({ ...c, beverage: null }))
      return
    }
    const comboPrice = Math.round(bev.price * (1 - beverageComboDiscountPct / 100))
    setConfig((c) => ({
      ...c,
      beverage: {
        id: bev.id,
        name: bev.name,
        original_price: bev.price,
        price: comboPrice,
        is_combo_price: true,
      },
    }))
  }

  const handleDessertSelect = (d: Product | null) => {
    if (!d) {
      setConfig((c) => ({ ...c, dessert: null }))
      return
    }
    const discountedPrice = Math.round(d.base_price * (1 - dessertComboDiscountPct / 100))
    setConfig((c) => ({
      ...c,
      dessert: {
        id: d.id,
        name: d.name,
        original_price: d.base_price,
        price: discountedPrice,
        is_combo_price: true,
      },
    }))
  }

  const handleAddToCart = () => {
    addItem({
      type: 'product',
      product_id: product.id,
      product_name: product.name,
      image_url: product.image_url,
      variant_id: config.variant_id,
      variant_name: config.variant_name,
      base_price: product.base_price,
      variant_price_adjustment: config.variant_price_adjustment,
      extras: config.extras,
      beverage: config.beverage,
      dessert: config.dessert,
      combo_discount: 0,
    })
    track('cart_add', product.id, { variant: config.variant_name })
    toast.success(`${product.name} agregado al carrito`, {
      action: { label: 'Ver carrito', onClick: openCart },
    })
    onClose()
  }

  const currentPrice = calculateItemPrice({
    cart_item_id: 'preview',
    type: 'product',
    product_id: product.id,
    product_name: product.name,
    image_url: product.image_url,
    base_price: product.base_price,
    variant_id: config.variant_id,
    variant_name: config.variant_name,
    variant_price_adjustment: config.variant_price_adjustment,
    extras: config.extras,
    beverage: config.beverage,
    dessert: config.dessert,
    combo_discount: 0,
    quantity: 1,
  })

  const slideVariants = {
    enter: (d: number) => ({ x: d > 0 ? '100%' : '-100%', opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d < 0 ? '100%' : '-100%', opacity: 0 }),
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Overlay */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />

      {/* Sheet */}
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 400 }}
        className="relative w-full sm:max-w-md bg-[#111] sm:rounded-3xl rounded-t-3xl overflow-hidden flex flex-col h-[85vh] max-h-[92vh]"
      >
        {/* Header del modal */}
        <div className="relative">
          {/* Product image */}
          <div className="relative w-full h-48 bg-[#1a1a1a]">
            {product.image_url ? (
              <Image src={product.image_url} alt={product.name} fill className="object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl">🍔</div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111] to-transparent" />
          </div>

          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-8 h-8 bg-black/60 rounded-full flex items-center justify-center text-white hover:bg-black/80 transition-colors"
          >
            <X size={16} />
          </button>

          <div className="px-5 -mt-8 relative">
            <h2 className="text-white font-black text-xl leading-tight">{product.name}</h2>
            {product.description && (
              <p className="text-gray-400 text-sm mt-1">{product.description}</p>
            )}
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex gap-1.5 px-5 pt-4">
          {STEPS.map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= stepIndex ? 'bg-amber-400' : 'bg-[#2a2a2a]'
              }`}
            />
          ))}
        </div>

        {/* Step content */}
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence custom={direction} mode="wait">
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="absolute inset-0 overflow-y-auto px-5 py-4"
            >
              {/* STEP: VARIANT */}
              {step === 'variant' && (
                <div>
                  <h3 className="text-white font-bold mb-3">Elegí tu tipo</h3>
                  <div className="space-y-2">
                    {product.product_variants
                      ?.sort((a, b) => a.sort_order - b.sort_order)
                      .map((v) => {
                        const selected = config.variant_id === v.id
                        const price = product.base_price + v.price_adjustment
                        return (
                          <button
                            key={v.id}
                            onClick={() => handleVariantSelect(v.id, v.name, v.price_adjustment)}
                            className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                              selected
                                ? 'border-amber-400 bg-amber-400/10'
                                : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                  selected ? 'border-amber-400 bg-amber-400' : 'border-gray-500'
                                }`}
                              >
                                {selected && <Check size={12} className="text-black" />}
                              </div>
                              <span className={`font-semibold ${selected ? 'text-amber-400' : 'text-white'}`}>
                                {v.name}
                              </span>
                            </div>
                            <span className={`font-black text-lg ${selected ? 'text-amber-400' : 'text-gray-300'}`}>
                              {formatPrice(price)}
                            </span>
                          </button>
                        )
                      })}
                  </div>
                </div>
              )}

              {/* STEP: EXTRAS */}
              {step === 'extras' && (
                <div>
                  <h3 className="text-white font-bold mb-1">Agregale extras</h3>
                  <p className="text-gray-500 text-sm mb-3">Opcional</p>
                  {productExtras.length > 0 ? (
                    <div className="space-y-2">
                      {productExtras.map((extra) => {
                        const selected = config.extras.some((e) => e.id === extra.id)
                        return (
                          <button
                            key={extra.id}
                            onClick={() => toggleExtra(extra)}
                            className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                              selected
                                ? 'border-amber-400 bg-amber-400/10'
                                : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                                  selected ? 'border-amber-400 bg-amber-400' : 'border-gray-500'
                                }`}
                              >
                                {selected && <Check size={12} className="text-black" />}
                              </div>
                              <span className={`font-medium ${selected ? 'text-amber-400' : 'text-white'}`}>
                                {extra.name}
                              </span>
                            </div>
                            <span className="text-amber-400 font-bold">+{formatPrice(extra.price)}</span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">Sin extras disponibles para este producto</p>
                  )}
                </div>
              )}

              {/* STEP: BEVERAGE */}
              {step === 'beverage' && (
                <div>
                  <h3 className="text-white font-bold mb-1">Suma una bebida</h3>
                  <p className="text-gray-500 text-sm mb-3">Opcional • {beverageComboDiscountPct}% de descuento en combo</p>

                  {/* Sin bebida */}
                  <button
                    onClick={() => handleBeverageSelect(null)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border mb-2 transition-all ${
                      !config.beverage
                        ? 'border-amber-400 bg-amber-400/10'
                        : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        !config.beverage ? 'border-amber-400 bg-amber-400' : 'border-gray-500'
                      }`}>
                        {!config.beverage && <Check size={12} className="text-black" />}
                      </div>
                      <span className={`font-medium ${!config.beverage ? 'text-amber-400' : 'text-white'}`}>
                        Sin bebida
                      </span>
                    </div>
                  </button>

                  <div className="space-y-2">
                    {beverages.map((bev) => {
                      const selected = config.beverage?.id === bev.id
                      const comboPrice = Math.round(bev.price * (1 - beverageComboDiscountPct / 100))
                      const hasDiscount = comboPrice < bev.price
                      return (
                        <button
                          key={bev.id}
                          onClick={() => handleBeverageSelect(bev)}
                          className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                            selected
                              ? 'border-amber-400 bg-amber-400/10'
                              : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                              selected ? 'border-amber-400 bg-amber-400' : 'border-gray-500'
                            }`}>
                              {selected && <Check size={12} className="text-black" />}
                            </div>
                            <div className="text-left">
                              <span className={`font-medium ${selected ? 'text-amber-400' : 'text-white'}`}>
                                {bev.name}
                              </span>
                              {hasDiscount && (
                                <span className="ml-2 text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-semibold">
                                  -{beverageComboDiscountPct}% COMBO
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            {hasDiscount ? (
                              <>
                                <span className="text-amber-400 font-black">{formatPrice(comboPrice)}</span>
                                <span className="text-gray-500 line-through text-xs ml-1">{formatPrice(bev.price)}</span>
                              </>
                            ) : (
                              <span className="text-amber-400 font-black">{formatPrice(bev.price)}</span>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* STEP: DESSERT */}
              {step === 'dessert' && (
                <div>
                  <h3 className="text-white font-bold mb-1">¿Sumás un postre?</h3>
                  <p className="text-gray-500 text-sm mb-3">
                    Opcional • {dessertComboDiscountPct}% de descuento por comprar con tu hamburguesa
                  </p>

                  {/* Sin postre */}
                  <button
                    onClick={() => handleDessertSelect(null)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border mb-2 transition-all ${
                      !config.dessert
                        ? 'border-amber-400 bg-amber-400/10'
                        : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        !config.dessert ? 'border-amber-400 bg-amber-400' : 'border-gray-500'
                      }`}>
                        {!config.dessert && <Check size={12} className="text-black" />}
                      </div>
                      <span className={`font-medium ${!config.dessert ? 'text-amber-400' : 'text-white'}`}>
                        Sin postre
                      </span>
                    </div>
                  </button>

                  <div className="space-y-2">
                    {desserts.map((d) => {
                      const selected = config.dessert?.id === d.id
                      const discountedPrice = Math.round(d.base_price * (1 - dessertComboDiscountPct / 100))
                      return (
                        <button
                          key={d.id}
                          onClick={() => handleDessertSelect(d)}
                          className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                            selected
                              ? 'border-amber-400 bg-amber-400/10'
                              : 'border-[#2a2a2a] bg-[#1a1a1a] hover:border-[#3a3a3a]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                              selected ? 'border-amber-400 bg-amber-400' : 'border-gray-500'
                            }`}>
                              {selected && <Check size={12} className="text-black" />}
                            </div>
                            <div className="text-left">
                              <span className={`font-medium ${selected ? 'text-amber-400' : 'text-white'}`}>
                                {d.name}
                              </span>
                              <span className="ml-2 text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded-full font-semibold">
                                -{dessertComboDiscountPct}%
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-amber-400 font-black">{formatPrice(discountedPrice)}</span>
                            <span className="text-gray-500 line-through text-xs ml-1">{formatPrice(d.base_price)}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* STEP: CONFIRM */}
              {step === 'confirm' && (
                <div>
                  <h3 className="text-white font-bold mb-3">Tu pedido</h3>
                  <div className="bg-[#1a1a1a] rounded-xl p-4 space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">{product.name}</span>
                      <span className="text-white font-semibold">{formatPrice(product.base_price)}</span>
                    </div>
                    {config.variant_name && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Tipo: {config.variant_name}</span>
                        {config.variant_price_adjustment > 0 && (
                          <span className="text-white">+{formatPrice(config.variant_price_adjustment)}</span>
                        )}
                      </div>
                    )}
                    {config.extras.map((e) => (
                      <div key={e.id} className="flex justify-between text-sm">
                        <span className="text-gray-400">+ {e.name}</span>
                        <span className="text-white">+{formatPrice(e.price)}</span>
                      </div>
                    ))}
                    {config.beverage && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">
                          🥤 {config.beverage.name}
                          {config.beverage.is_combo_price && (
                            <span className="ml-1 text-green-400 text-xs">(combo)</span>
                          )}
                        </span>
                        <span className="text-white">+{formatPrice(config.beverage.price)}</span>
                      </div>
                    )}
                    {config.dessert && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">
                          🍮 {config.dessert.name}
                          <span className="ml-1 text-green-400 text-xs">(-{dessertComboDiscountPct}%)</span>
                        </span>
                        <div className="text-right">
                          <span className="text-white">+{formatPrice(config.dessert.price)}</span>
                          <span className="text-gray-500 line-through text-xs ml-1">{formatPrice(config.dessert.original_price)}</span>
                        </div>
                      </div>
                    )}
                    <div className="border-t border-[#2a2a2a] pt-2.5 flex justify-between font-black">
                      <span className="text-white">Total</span>
                      <span className="text-amber-400 text-xl">{formatPrice(currentPrice.line_total)}</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer / Navigation */}
        <div className="p-5 border-t border-[#2a2a2a] bg-[#111]">
          {/* Precio flotante */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 text-sm">Total actual</span>
            <span className="text-amber-400 font-black text-xl">{formatPrice(currentPrice.line_total)}</span>
          </div>

          <div className="flex gap-2">
            {/* Back */}
            {stepIndex > 0 && (
              <button
                onClick={() => navigate(STEPS[stepIndex - 1], -1)}
                className="w-10 h-11 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-gray-400 hover:text-white transition-colors"
              >
                <ChevronLeft size={20} />
              </button>
            )}

            {/* Next / Add */}
            {step !== 'confirm' ? (
              <button
                onClick={() => navigate(STEPS[stepIndex + 1], 1)}
                disabled={step === 'variant' && !config.variant_id && hasVariants}
                className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 disabled:bg-gray-600 disabled:cursor-not-allowed text-black font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                {step === 'dessert' ? 'Ver resumen' : 'Continuar'}
                <ChevronRight size={18} />
              </button>
            ) : (
              <button
                onClick={handleAddToCart}
                className="flex-1 h-11 bg-amber-400 hover:bg-amber-300 text-black font-black rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingCart size={18} />
                Agregar al carrito
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
