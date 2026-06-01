// =====================================================
// BAJONERAS BURGER - Types
// =====================================================

export interface Category {
  id: string
  name: string
  slug: string
  icon: string
  sort_order: number
  is_active: boolean
  created_at: string
}

export interface ProductVariant {
  id: string
  product_id: string
  name: string           // "Simple", "Doble", "Triple"
  price_adjustment: number
  sort_order: number
}

export interface Extra {
  id: string
  name: string
  price: number
  extra_price?: number  // campo real en stock_items, mapeado a price
  is_extra?: boolean
}

export interface Beverage {
  id: string
  name: string
  price: number
  combo_price: number | null
  image_url: string | null
  is_active: boolean
}

export interface Product {
  id: string
  category_id: string
  name: string
  description: string | null
  image_url: string | null
  base_price: number
  cost_price: number
  stock: number
  is_featured: boolean
  is_combo: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
  // Relations
  category?: Category
  product_variants?: ProductVariant[]
  product_extras?: { stock_item: Extra }[]
}

export interface ComboItem {
  id: string
  combo_id: string
  product_id: string
  quantity: number
  sort_order: number
  product?: Product
}

export interface Combo {
  id: string
  name: string
  description: string | null
  image_url: string | null
  combo_discount: number
  is_active: boolean
  created_at: string
  combo_items?: ComboItem[]
}

// =====================================================
// CART TYPES
// =====================================================

export interface CartExtra {
  id: string
  name: string
  price: number
}

export interface CartBeverage {
  id: string
  name: string
  price: number       // precio con descuento si aplica
  original_price: number
  is_combo_price: boolean
}

export interface CartDessert {
  id: string
  name: string
  price: number          // precio con descuento combo
  original_price: number
  is_combo_price: boolean
}

// Un item del carrito puede ser una hamburguesa simple o un combo
export interface CartItem {
  cart_item_id: string    // uuid generado en cliente
  type: 'product' | 'combo'
  product_id: string
  product_name: string
  image_url: string | null
  variant_id: string | null
  variant_name: string | null
  base_price: number
  variant_price_adjustment: number
  extras: CartExtra[]
  beverage: CartBeverage | null
  dessert: CartDessert | null
  combo_discount: number
  quantity: number
  // Para combos x2: lista de sub-items (cada hamburguesa del combo)
  combo_sub_items?: ComboSubItem[]
}

export interface ComboSubItem {
  product_id: string
  product_name: string
  variant_id: string | null
  variant_name: string | null
  base_price: number
  variant_price_adjustment: number
  extras: CartExtra[]
  beverage: CartBeverage | null
}

// =====================================================
// PRICE CALCULATION
// =====================================================

export interface PriceBreakdown {
  base_price: number
  variant_adjustment: number
  extras_total: number
  beverage_total: number
  dessert_total: number
  combo_discount: number
  line_total: number
}

// =====================================================
// CHECKOUT TYPES
// =====================================================

export interface CheckoutData {
  customer_name: string
  address: string
  between_streets: string
  building: string
  phone: string
  payment_method: 'efectivo' | 'transferencia'
  cash_amount: number | null  // con cuanto paga (efectivo)
  notes: string
}

// =====================================================
// ORDERS
// =====================================================

export interface Order {
  id: string
  customer_id: string | null
  customer_name: string
  address: string
  between_streets: string | null
  building: string | null
  phone: string | null
  payment_method: 'efectivo' | 'transferencia'
  cash_amount: number | null
  subtotal: number
  discount_total: number
  total: number
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
  notes: string | null
  created_at: string
  updated_at: string
  order_items?: OrderItem[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string | null
  product_name: string
  variant_name: string | null
  quantity: number
  unit_price: number
  extras_json: CartExtra[]
  extras_price: number
  beverage_name: string | null
  beverage_price: number
  dessert_name: string | null
  dessert_price: number
  combo_discount: number
  line_total: number
  notes: string | null
  created_at?: string
}

// =====================================================
// TRACKING
// =====================================================

export type TrackingEventType =
  | 'product_view'
  | 'modal_open'
  | 'cart_add'
  | 'cart_abandon'
  | 'checkout_start'
  | 'order_complete'

export interface TrackingEvent {
  session_id: string
  event_type: TrackingEventType
  product_id?: string
  metadata?: Record<string, unknown>
}

// =====================================================
// ADMIN / CRM
// =====================================================

export interface Customer {
  id: string
  name: string
  phone: string | null
  address: string | null
  between_streets: string | null
  building: string | null
  order_count: number
  total_spent: number
  created_at: string
  updated_at: string
}

export interface DashboardStats {
  total_sales: number
  orders_today: number
  orders_total: number
  avg_ticket: number
  top_products: { product_name: string; count: number; revenue: number }[]
  sales_by_day: { date: string; total: number }[]
}

// =====================================================
// PRODUCT FORM (Admin)
// =====================================================

export interface ProductFormData {
  name: string
  description: string
  category_id: string
  image_url: string
  base_price: number
  cost_price: number
  stock: number
  is_featured: boolean
  is_combo: boolean
  is_active: boolean
  variants: { name: string; price_adjustment: number }[]
  stock_item_ids: string[]
}
