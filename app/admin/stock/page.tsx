import { createAdminClient } from '@/lib/supabase'
import StockClient from '@/components/admin/StockClient'

export const revalidate = 0

export default async function StockPage() {
  const supabase = createAdminClient()

  const [
    { data: stockItems },
    { data: products },
    { data: recipes },
    { data: beverages },
    { data: categories },
  ] = await Promise.all([
    supabase.from('stock_items').select('*').order('name'),
    supabase.from('products').select('id, name, category_id, base_price, cost_price, is_active').order('name'),
    supabase.from('recipes').select('*, stock_item:stock_items(*)'),
    supabase.from('beverages').select('*').order('name'),
    supabase.from('categories').select('id, name, slug'),
  ])

  const allCategories = categories ?? []

  const dessertCategory = allCategories.find(
    (c) => c.name.toLowerCase().includes('postre') || c.slug?.toLowerCase().includes('postre')
  )
  const beverageCategory = allCategories.find(
    (c) => c.name.toLowerCase().includes('bebida') || c.slug?.toLowerCase().includes('bebida')
  )

  const allProducts = products ?? []
  const dessertCategoryId = dessertCategory?.id ?? null
  const beverageCategoryId = beverageCategory?.id ?? null
  const desserts = dessertCategoryId
    ? allProducts.filter((p) => p.category_id === dessertCategoryId)
    : []
  const nonDessertProducts = allProducts.filter((p) => p.category_id !== dessertCategoryId && p.category_id !== beverageCategoryId)

  return (
    <StockClient
      initialStockItems={stockItems ?? []}
      initialProducts={nonDessertProducts}
      initialRecipes={recipes ?? []}
      initialBeverages={beverages ?? []}
      initialDesserts={desserts}
      dessertCategoryId={dessertCategoryId}
      beverageCategoryId={beverageCategoryId}
    />
  )
}
