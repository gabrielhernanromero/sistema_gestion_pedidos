import { createAdminClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const all = new URL(req.url).searchParams.get('all') === 'true'
  const supabase = createAdminClient()

  if (all) {
    // Todos los stock_items para el dropdown del form
    const { data } = await supabase
      .from('stock_items')
      .select('id, name, unit, cost_per_unit')
      .order('name')
    return NextResponse.json(data ?? [])
  }

  // Lista de compras: items bajo el mínimo
  const { data } = await supabase
    .from('stock_items')
    .select('id, name, unit, quantity, min_quantity, cost_per_unit')
    .order('name')

  const needing = (data ?? []).filter(
    it => Number(it.quantity) < Number(it.min_quantity)
  )

  return NextResponse.json(needing)
}
