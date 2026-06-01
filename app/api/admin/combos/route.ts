import { createAdminClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

// ── POST: crear combo ─────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const supabase = createAdminClient()
  const { items = [], ...comboData } = await req.json()

  const { data, error } = await supabase
    .from('combos')
    .insert(comboData)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (items.length > 0) {
    await supabase.from('combo_items').insert(
      items.map((it: Record<string, unknown>, i: number) => ({
        ...it,
        combo_id: data.id,
        sort_order: i,
      }))
    )
  }

  const { data: full } = await supabase
    .from('combos')
    .select('*, combo_items(*, product:products(id, name, base_price, image_url))')
    .eq('id', data.id)
    .single()

  return NextResponse.json(full ?? data)
}

// ── PATCH: actualizar combo ───────────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const supabase = createAdminClient()
  const { id, action, items, ...fields } = await req.json()

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  // Toggle active
  if (action === 'toggle') {
    const { error } = await supabase
      .from('combos')
      .update({ is_active: fields.is_active })
      .eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Full update
  const { error } = await supabase.from('combos').update(fields).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Replace items
  await supabase.from('combo_items').delete().eq('combo_id', id)
  if (items && items.length > 0) {
    await supabase.from('combo_items').insert(
      items.map((it: Record<string, unknown>, i: number) => ({
        ...it,
        combo_id: id,
        sort_order: i,
      }))
    )
  }

  const { data: full } = await supabase
    .from('combos')
    .select('*, combo_items(*, product:products(id, name, base_price, image_url))')
    .eq('id', id)
    .single()

  return NextResponse.json(full)
}

// ── DELETE: eliminar combo ────────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  const supabase = createAdminClient()
  const { id } = await req.json()

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const { error } = await supabase.from('combos').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
