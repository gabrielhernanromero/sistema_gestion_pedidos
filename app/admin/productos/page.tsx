import { createAdminClient } from '@/lib/supabase'
import ProductsClient from '@/components/admin/ProductsClient'

export const revalidate = 0

async function getData() {
  const supabase = createAdminClient()
  const [{ data: products }, { data: categories }, { data: extrasRaw }, { data: combos }, { data: rawRecipes }, { data: stockItems }] = await Promise.all([
    supabase.from('products').select(`*, product_variants(*), product_extras(stock_item:stock_items(id, name, extra_price))`).order('sort_order'),
    supabase.from('categories').select('*').order('sort_order'),
    supabase.from('stock_items').select('id, name, extra_price').eq('is_extra', true).order('name'),
    supabase.from('combos').select('*, combo_items(*, product:products(id, name, base_price, image_url))').order('created_at', { ascending: false }),
    supabase.from('recipes').select('product_id, quantity_needed, stock_item:stock_items(id, name, cost_per_unit, unit)'),
    supabase.from('stock_items').select('id, name, cost_per_unit, unit').order('name'),
  ])

  // Build set of product IDs that have at least one recipe
  const safeRecipes = rawRecipes ?? []
  const recipeProductIds = [...new Set(safeRecipes.map((r: Record<string, unknown>) => r.product_id as string))]

  // Normalize recipes: Supabase FK joins return object, but TS may infer array
  const recipes = safeRecipes.map((r: Record<string, unknown>) => ({
    product_id: r.product_id as string,
    quantity_needed: r.quantity_needed as number,
    stock_item: (Array.isArray(r.stock_item) ? r.stock_item[0] : r.stock_item) as { id: string; name: string; cost_per_unit: number; unit: string } | null,
  }))

  return {
    products: products ?? [],
    categories: categories ?? [],
    extras: (extrasRaw ?? []).map((s) => ({ id: s.id, name: s.name, price: s.extra_price ?? 0 })),
    combos: combos ?? [],
    recipeProductIds,
    stockItems: (stockItems ?? []) as { id: string; name: string; cost_per_unit: number; unit: string }[],
    recipes,
  }
}

export default async function ProductosPage() {
  const data = await getData()
  return <ProductsClient {...data} />
}
