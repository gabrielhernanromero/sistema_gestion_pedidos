import { createAdminClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

// ── POST: crear producto ──────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const supabase = createAdminClient()
  const body = await req.json()
  const { variants = [], stock_item_ids = [], ...productData } = body

  const { data, error } = await supabase
    .from('products')
    .insert(productData)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (variants.length > 0) {
    await supabase.from('product_variants').insert(
      variants.map((v: Record<string, unknown>, i: number) => ({
        ...v,
        product_id: data.id,
        sort_order: i,
      }))
    )
  }

  // Guardar extras asignados al producto
  await supabase.from('product_extras').delete().eq('product_id', data.id)
  if (stock_item_ids.length > 0) {
    await supabase.from('product_extras').insert(
      stock_item_ids.map((stock_item_id: string) => ({ product_id: data.id, stock_item_id }))
    )
  }

  const { data: full } = await supabase
    .from('products')
    .select('*, product_variants(*), product_extras(stock_item:stock_items(id, name, extra_price))')
    .eq('id', data.id)
    .single()

  return NextResponse.json(full ?? data)
}

// ── PATCH: actualizar producto ────────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const supabase = createAdminClient()
  const body = await req.json()
  const { id, action, variants, stock_item_ids, ...fields } = body

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  // Stock-only update
  if (action === 'stock') {
    const { error } = await supabase
      .from('products')
      .update({ stock: fields.stock })
      .eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Toggle active
  if (action === 'toggle') {
    const { error } = await supabase
      .from('products')
      .update({ is_active: fields.is_active })
      .eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Full update
  const { data, error } = await supabase
    .from('products')
    .update(fields)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Reemplazar variantes
  await supabase.from('product_variants').delete().eq('product_id', id)
  if (variants && variants.length > 0) {
    await supabase.from('product_variants').insert(
      variants.map((v: Record<string, unknown>, i: number) => ({
        ...v,
        product_id: id,
        sort_order: i,
      }))
    )
  }

  // Reemplazar extras asignados
  if (stock_item_ids !== undefined) {
    await supabase.from('product_extras').delete().eq('product_id', id)
    if (stock_item_ids.length > 0) {
      await supabase.from('product_extras').insert(
        stock_item_ids.map((stock_item_id: string) => ({ product_id: id, stock_item_id }))
      )
    }
  }

  const { data: full } = await supabase
    .from('products')
    .select('*, product_variants(*), product_extras(stock_item:stock_items(id, name, extra_price))')
    .eq('id', id)
    .single()

  return NextResponse.json(full ?? data)
}

// ── DELETE: eliminar producto ─────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  const supabase = createAdminClient()
  const { id } = await req.json()

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const { error } = await supabase.from('products').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
