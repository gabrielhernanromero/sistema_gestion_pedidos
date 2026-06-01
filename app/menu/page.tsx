import { supabase } from '@/lib/supabase'
import MenuClient from '@/components/menu/MenuClient'

export const revalidate = 60

async function getData() {
  const [
    { data: categories },
    { data: products },
    { data: beverages },
    { data: extras },
    { data: settingsRaw },
  ] = await Promise.all([
    supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order'),
    supabase
      .from('products')
      .select(`
        *,
        product_variants(*),
        product_extras(stock_item:stock_items(id, name, extra_price))
      `)
      .eq('is_active', true)
      .order('sort_order'),
    supabase
      .from('beverages')
      .select('*')
      .eq('is_active', true),
    supabase
      .from('stock_items')
      .select('id, name, extra_price')
      .eq('is_extra', true),
    supabase
      .from('settings')
      .select('key, value')
      .in('key', ['beverage_combo_discount_pct', 'dessert_combo_discount_pct']),
  ])

  const settings = Object.fromEntries((settingsRaw ?? []).map(s => [s.key, s.value]))

  return {
    categories: categories ?? [],
    products: products ?? [],
    beverages: beverages ?? [],
    extras: (extras ?? []).map((s) => ({ id: s.id, name: s.name, price: s.extra_price ?? 0 })),
    beverageComboDiscountPct: parseInt(settings.beverage_combo_discount_pct ?? '20', 10),
    dessertComboDiscountPct:  parseInt(settings.dessert_combo_discount_pct  ?? '15', 10),
  }
}

export default async function MenuPage() {
  const data = await getData()
  return <MenuClient {...data} />
}
