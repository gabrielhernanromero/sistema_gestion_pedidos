// =====================================================
// MOTOR DE PRECIOS - Price Rule Engine
// PrecioFinal = (PrecioBase + SumExtras + PrecioVariante + PrecioBebida) - DescuentoCombo
// =====================================================

import type { CartItem, CartExtra, CartBeverage, PriceBreakdown } from './types'

export function calculateItemPrice(item: CartItem): PriceBreakdown {
  const base_price = item.base_price
  const variant_adjustment = item.variant_price_adjustment ?? 0
  const extras_total = item.extras.reduce((sum, e) => sum + e.price, 0)
  const beverage_total = item.beverage?.price ?? 0
  const dessert_total = item.dessert?.price ?? 0
  const combo_discount = item.combo_discount ?? 0

  const line_total = Math.max(
    0,
    (base_price + variant_adjustment + extras_total + beverage_total + dessert_total - combo_discount) * item.quantity
  )

  return {
    base_price,
    variant_adjustment,
    extras_total,
    beverage_total,
    dessert_total,
    combo_discount,
    line_total,
  }
}

export function calculateComboSubItemPrice(subItem: {
  base_price: number
  variant_price_adjustment: number
  extras: CartExtra[]
  beverage: CartBeverage | null
}): number {
  const base = subItem.base_price + subItem.variant_price_adjustment
  const extras = subItem.extras.reduce((s, e) => s + e.price, 0)
  const bev = subItem.beverage?.price ?? 0
  return base + extras + bev
}

export function calculateCartTotal(items: CartItem[]): {
  subtotal: number
  discount_total: number
  total: number
} {
  let subtotal = 0
  let discount_total = 0

  for (const item of items) {
    const breakdown = calculateItemPrice(item)
    // subtotal antes de descuento
    const raw =
      (breakdown.base_price +
        breakdown.variant_adjustment +
        breakdown.extras_total +
        breakdown.beverage_total +
        breakdown.dessert_total) *
      item.quantity
    subtotal += raw
    discount_total += breakdown.combo_discount * item.quantity
  }

  const total = Math.max(0, subtotal - discount_total)
  return { subtotal, discount_total, total }
}

export function calculateChange(total: number, cashAmount: number): number {
  return Math.max(0, cashAmount - total)
}

export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

// Calcula precio de venta sugerido: costo × (1 + ganancia%)
// Ej: costo 100 + 10% = 110
export function calculateSalePrice(costPrice: number, profitPct: number): number {
  return Math.round(costPrice * (1 + profitPct / 100))
}

// Calcula % de ganancia sobre el costo dado costo y precio de venta
// Ej: costo 100, venta 110 → 10%
export function calculateMargin(costPrice: number, salePrice: number): number {
  if (costPrice === 0) return 0
  return Math.round(((salePrice - costPrice) / costPrice) * 100)
}
