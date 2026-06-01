import { createAdminClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'

function getRange(period: string) {
  const now = Date.now()
  const DAY = 86_400_000
  const spans: Record<string, number> = { today: 1, week: 7, month: 30, quarter: 90 }
  const span = (spans[period] ?? 30) * DAY

  let from: number
  if (period === 'today') {
    const d = new Date(); d.setHours(0, 0, 0, 0)
    from = d.getTime()
  } else {
    from = now - span
  }
  return { from: new Date(from), prevFrom: new Date(from - span), prevTo: new Date(from) }
}

type Order = { id: string; created_at: string; total: number; status: string; customer_name: string; payment_method: string }
type Item  = { product_name: string; quantity: number; line_total: number; order_id?: string }

function aggregate(orders: Order[], items: Item[]) {
  const done = orders.filter(o => o.status !== 'cancelled')
  const revenue = done.reduce((s, o) => s + Number(o.total), 0)
  const count   = done.length
  const ticket  = count > 0 ? revenue / count : 0
  const cancelled = orders.filter(o => o.status === 'cancelled').length

  const dayMap:  Record<string, number> = {}
  const hourMap: Record<number, number> = {}
  for (const o of done) {
    const d = o.created_at.slice(0, 10)
    dayMap[d]  = (dayMap[d]  ?? 0) + Number(o.total)
    const h = new Date(o.created_at).getHours()
    hourMap[h] = (hourMap[h] ?? 0) + Number(o.total)
  }

  const by_day = Object.entries(dayMap)
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const best_day  = by_day.reduce((b, d) => d.total > b.total ? d : b, { date: '', total: 0 })
  const best_hour = Object.entries(hourMap).reduce(
    (b, [h, v]) => Number(v) > b.revenue ? { hour: Number(h), revenue: Number(v) } : b,
    { hour: -1, revenue: 0 }
  )

  const prodMap: Record<string, { count: number; revenue: number }> = {}
  for (const it of items) {
    if (!prodMap[it.product_name]) prodMap[it.product_name] = { count: 0, revenue: 0 }
    prodMap[it.product_name].count   += it.quantity ?? 1
    prodMap[it.product_name].revenue += Number(it.line_total)
  }
  const top_products = Object.entries(prodMap)
    .map(([name, d]) => ({ name, ...d }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10)

  const payMap: Record<string, number> = {}
  for (const o of done) {
    const m = o.payment_method ?? 'efectivo'
    payMap[m] = (payMap[m] ?? 0) + Number(o.total)
  }
  const by_payment = Object.entries(payMap).map(([method, total]) => ({ method, total }))

  return { revenue, count, ticket, cancelled, best_day, best_hour, by_day, top_products, by_payment }
}

function pct(curr: number, prev: number) {
  if (prev === 0) return curr > 0 ? 100 : 0
  return Math.round(((curr - prev) / prev) * 100)
}

export async function GET(req: NextRequest) {
  const period = new URL(req.url).searchParams.get('period') ?? 'month'
  const { from, prevFrom, prevTo } = getRange(period)
  const supabase = createAdminClient()

  const [{ data: orders }, { data: prevOrders }, { data: items }, { data: prevItems }] = await Promise.all([
    supabase.from('orders').select('id, created_at, total, status, customer_name, payment_method')
      .gte('created_at', from.toISOString()).order('created_at', { ascending: false }),
    supabase.from('orders').select('id, created_at, total, status, customer_name, payment_method')
      .gte('created_at', prevFrom.toISOString()).lt('created_at', prevTo.toISOString()),
    supabase.from('order_items').select('order_id, product_name, quantity, line_total')
      .gte('created_at', from.toISOString()),
    supabase.from('order_items').select('product_name, quantity, line_total')
      .gte('created_at', prevFrom.toISOString()).lt('created_at', prevTo.toISOString()),
  ])

  const cur  = aggregate((orders ?? []) as Order[], (items ?? []) as Item[])
  const prev = aggregate((prevOrders ?? []) as Order[], (prevItems ?? []) as Item[])

  return NextResponse.json({
    total_revenue:   cur.revenue,
    order_count:     cur.count,
    avg_ticket:      cur.ticket,
    cancelled_count: cur.cancelled,
    best_day:        cur.best_day,
    best_hour:       cur.best_hour,
    by_day:          cur.by_day,
    top_products:    cur.top_products,
    by_payment:      cur.by_payment,
    orders:          (orders ?? []).slice(0, 100),
    vs_prev: {
      revenue:   pct(cur.revenue,    prev.revenue),
      orders:    pct(cur.count,      prev.count),
      ticket:    pct(cur.ticket,     prev.ticket),
      cancelled: pct(cur.cancelled,  prev.cancelled),
    },
  })
}
