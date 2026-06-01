import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import type { CartItem, CheckoutData } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      items,
      checkoutData,
      total,
      subtotal,
      discount_total,
    }: {
      items: CartItem[]
      checkoutData: CheckoutData
      total: number
      subtotal: number
      discount_total: number
    } = body

    if (!items?.length || !checkoutData?.customer_name || !checkoutData?.address) {
      return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 })
    }

    const supabase = createAdminClient()

    // Upsert customer
    let customer_id: string | null = null
    if (checkoutData.customer_name) {
      const { data: existing } = await supabase
        .from('customers')
        .select('id, order_count, total_spent')
        .eq('name', checkoutData.customer_name)
        .eq('phone', checkoutData.phone ?? '')
        .maybeSingle()

      if (existing) {
        await supabase
          .from('customers')
          .update({
            order_count: existing.order_count + 1,
            total_spent: existing.total_spent + total,
            address: checkoutData.address,
            between_streets: checkoutData.between_streets,
            building: checkoutData.building,
          })
          .eq('id', existing.id)
        customer_id = existing.id
      } else {
        const { data: newCustomer } = await supabase
          .from('customers')
          .insert({
            name: checkoutData.customer_name,
            phone: checkoutData.phone,
            address: checkoutData.address,
            between_streets: checkoutData.between_streets,
            building: checkoutData.building,
            order_count: 1,
            total_spent: total,
          })
          .select('id')
          .single()
        customer_id = newCustomer?.id ?? null
      }
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        customer_id,
        customer_name: checkoutData.customer_name,
        address: checkoutData.address,
        between_streets: checkoutData.between_streets || null,
        building: checkoutData.building || null,
        phone: checkoutData.phone || null,
        payment_method: checkoutData.payment_method,
        cash_amount: checkoutData.cash_amount || null,
        subtotal,
        discount_total,
        total,
        notes: checkoutData.notes || null,
        status: 'pending',
      })
      .select('id')
      .single()

    if (orderError || !order) {
      console.error(orderError)
      return NextResponse.json({ error: 'Error al crear pedido' }, { status: 500 })
    }

    // Create order items
    const orderItems = items.map((item) => {
      const extras_price  = item.extras.reduce((s, e) => s + e.price, 0)
      const bev_price     = item.beverage?.price ?? 0
      const dessert_price = item.dessert?.price  ?? 0
      const line_total =
        (item.base_price + item.variant_price_adjustment + extras_price + bev_price + dessert_price - item.combo_discount) *
        item.quantity

      return {
        order_id:       order.id,
        product_id:     item.product_id,
        product_name:   item.product_name,
        variant_name:   item.variant_name || null,
        quantity:       item.quantity,
        unit_price:     item.base_price + item.variant_price_adjustment,
        extras_json:    item.extras,
        extras_price,
        beverage_name:  item.beverage?.name || null,
        beverage_price: bev_price,
        dessert_name:   item.dessert?.name || null,
        dessert_price,
        combo_discount: item.combo_discount,
        line_total,
      }
    })

    await supabase.from('order_items').insert(orderItems)

    return NextResponse.json({ success: true, order_id: order.id })
  } catch (err) {
    console.error('Order API error:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const supabase = createAdminClient()
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  let query = supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false })
  if (status) query = query.eq('status', status)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

const VALID_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled']

export async function PATCH(req: NextRequest) {
  const { id, status } = await req.json()

  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
  if (!status || !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: `Estado inválido. Permitidos: ${VALID_STATUSES.join(', ')}` }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { error } = await supabase.from('orders').update({ status }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
