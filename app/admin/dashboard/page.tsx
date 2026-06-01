import { createAdminClient } from '@/lib/supabase'
import DashboardClient from '@/components/admin/DashboardClient'

export const revalidate = 0

async function getStats() {
  const supabase = createAdminClient()

  const now            = new Date()
  const todayStart     = new Date(now); todayStart.setHours(0, 0, 0, 0)
  const yesterdayStart = new Date(todayStart); yesterdayStart.setDate(yesterdayStart.getDate() - 1)
  const thirtyDaysAgo  = new Date(Date.now() - 30 * 86_400_000)

  const [
    { data: ordersToday },
    { data: ordersYesterday },
    { data: allOrders },
    { data: trackingAbandons },
    { data: heatmapOrders },
    { data: ordersTodayFull },
    { data: stockItems },
  ] = await Promise.all([
    supabase.from('orders').select('id, total, status').gte('created_at', todayStart.toISOString()),
    supabase.from('orders').select('id, total, status')
      .gte('created_at', yesterdayStart.toISOString()).lt('created_at', todayStart.toISOString()),
    supabase.from('orders').select('id, total, status'),
    supabase.from('tracking_events').select('product_id').eq('event_type', 'cart_abandon'),
    supabase.from('orders').select('created_at, total').gte('created_at', thirtyDaysAgo.toISOString()),
    supabase.from('orders')
      .select('id, created_at, total, status, customer_name, payment_method')
      .gte('created_at', todayStart.toISOString())
      .order('created_at', { ascending: false }),
    supabase.from('stock_items').select('id, name, quantity, min_quantity, unit').order('name'),
  ])

  // Today KPIs
  const today_orders        = ordersToday ?? []
  const sales_today         = today_orders.reduce((s, o) => s + Number(o.total), 0)
  const orders_today_count  = today_orders.length
  const pending_orders      = today_orders.filter(o => o.status === 'pending').length
  const in_progress_orders  = today_orders.filter(o => o.status === 'preparing').length

  // Yesterday
  const yesterday_orders       = ordersYesterday ?? []
  const sales_yesterday        = yesterday_orders.reduce((s, o) => s + Number(o.total), 0)
  const orders_yesterday_count = yesterday_orders.length

  // All-time
  const all          = allOrders ?? []
  const total_sales  = all.reduce((s, o) => s + Number(o.total), 0)
  const orders_total = all.length
  const avg_ticket   = orders_total > 0 ? total_sales / orders_total : 0

  const status_breakdown = {
    pending:     all.filter(o => o.status === 'pending').length,
    preparing:   all.filter(o => o.status === 'preparing').length,
    ready:       all.filter(o => o.status === 'ready').length,
    delivered:   all.filter(o => o.status === 'delivered').length,
    cancelled:   all.filter(o => o.status === 'cancelled').length,
  }

  // Heatmap (últimos 30 días)
  const heatmap_revenue: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0))
  const heatmap_count:   number[][] = Array.from({ length: 7 }, () => Array(24).fill(0))
  for (const o of heatmapOrders ?? []) {
    const d    = new Date(o.created_at)
    const dow  = d.getDay()
    const hour = d.getHours()
    heatmap_revenue[dow][hour] += Number(o.total)
    heatmap_count[dow][hour]   += 1
  }

  // Low stock
  const low_stock = (stockItems ?? []).filter(
    it => Number(it.quantity) < Number(it.min_quantity)
  )

  // Today breakdown by payment
  const todayFull = ordersTodayFull ?? []
  const payMap: Record<string, number> = {}
  for (const o of todayFull) {
    const m = o.payment_method ?? 'efectivo'
    payMap[m] = (payMap[m] ?? 0) + Number(o.total)
  }

  return {
    sales_today,
    orders_today:        orders_today_count,
    pending_orders,
    in_progress_orders,
    sales_yesterday,
    orders_yesterday:    orders_yesterday_count,
    total_sales,
    orders_total,
    avg_ticket,
    status_breakdown,
    abandons:            trackingAbandons?.length ?? 0,
    heatmap_revenue,
    heatmap_count,
    orders_today_detail: todayFull,
    payment_today:       payMap,
    low_stock,
  }
}

export default async function DashboardPage() {
  const stats = await getStats()
  return <DashboardClient stats={stats} />
}
