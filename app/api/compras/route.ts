import { createAdminClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

const SPANS: Record<string, number> = { week: 7, month: 30, quarter: 90, year: 365 }

export async function GET(req: NextRequest) {
  const period = new URL(req.url).searchParams.get('period') ?? 'month'
  const from = new Date(Date.now() - (SPANS[period] ?? 30) * 86_400_000)
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('purchases')
    .select('*, purchase_items(*)')
    .gte('date', from.toISOString().slice(0, 10))
    .order('date', { ascending: false })

  return NextResponse.json(data ?? [])
}

export async function POST(req: NextRequest) {
  const { supplier, date, notes, invoice_url, items } = await req.json()
  const supabase = createAdminClient()

  const total = (items as { quantity: number; unit_cost: number }[])
    .reduce((s, it) => s + it.quantity * it.unit_cost, 0)

  const { data: purchase, error } = await supabase
    .from('purchases')
    .insert({ supplier: supplier || null, date, notes: notes || null, invoice_url: invoice_url || null, total })
    .select()
    .single()

  if (error || !purchase) return NextResponse.json({ error: error?.message }, { status: 500 })

  const validItems = (items as { stock_item_id: string | null; product_name: string; quantity: number; unit_cost: number }[])
    .filter(it => it.product_name)

  if (validItems.length > 0) {
    await supabase.from('purchase_items').insert(
      validItems.map(it => ({
        purchase_id:    purchase.id,
        stock_item_id:  it.stock_item_id || null,
        product_name:   it.product_name,
        quantity:       it.quantity,
        unit_cost:      it.unit_cost,
      }))
    )

    // Actualizar stock: sumar cantidad + actualizar costo unitario
    for (const it of validItems) {
      if (!it.stock_item_id) continue
      const { data: si } = await supabase
        .from('stock_items')
        .select('quantity')
        .eq('id', it.stock_item_id)
        .single()
      if (!si) continue
      await supabase
        .from('stock_items')
        .update({ quantity: Number(si.quantity) + it.quantity, cost_per_unit: it.unit_cost })
        .eq('id', it.stock_item_id)
    }
  }

  return NextResponse.json(purchase)
}

export async function DELETE(req: NextRequest) {
  const id = new URL(req.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  const supabase = createAdminClient()

  // Revertir stock: restar las cantidades que esta compra sumó
  const { data: items } = await supabase
    .from('purchase_items')
    .select('stock_item_id, quantity')
    .eq('purchase_id', id)

  if (items) {
    for (const it of items) {
      if (!it.stock_item_id) continue
      const { data: si } = await supabase
        .from('stock_items')
        .select('quantity')
        .eq('id', it.stock_item_id)
        .single()
      if (!si) continue
      const newQty = Math.max(0, Number(si.quantity) - Number(it.quantity))
      await supabase.from('stock_items').update({ quantity: newQty }).eq('id', it.stock_item_id)
    }
  }

  const { error } = await supabase.from('purchases').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
