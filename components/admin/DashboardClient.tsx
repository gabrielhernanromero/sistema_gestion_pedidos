'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  TrendingUp, TrendingDown, ShoppingBag, DollarSign,
  Clock, ChefHat, Eye, BarChart2, X,
  ArrowRight, RefreshCw, AlertTriangle,
  CreditCard, Banknote, CheckCircle2, XCircle,
  ChevronRight,
} from 'lucide-react'
import { formatPrice } from '@/lib/cart'

interface Order {
  id: string
  created_at: string
  total: number
  status: string
  customer_name: string
  payment_method: string
}
interface Stats {
  sales_today:         number
  orders_today:        number
  pending_orders:      number
  in_progress_orders:  number
  sales_yesterday:     number
  orders_yesterday:    number
  total_sales:         number
  orders_total:        number
  avg_ticket:          number
  status_breakdown:    { pending: number; preparing: number; ready: number; delivered: number; cancelled: number }
  abandons:            number
  heatmap_revenue:     number[][]
  heatmap_count:       number[][]
  orders_today_detail: Order[]
  payment_today:       Record<string, number>
  low_stock:           { id: string; name: string; quantity: number; min_quantity: number; unit: string }[]
}

type PanelType = 'ventas' | 'pedidos' | 'pendientes' | 'cocina' | 'estado' | null

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  pending:     { label: 'Pendiente', color: 'text-yellow-400', bg: 'bg-yellow-400/10', icon: <Clock size={13} /> },
  preparing:   { label: 'En cocina', color: 'text-blue-400',   bg: 'bg-blue-400/10',   icon: <ChefHat size={13} /> },
  ready:       { label: 'Listo',     color: 'text-green-400',  bg: 'bg-green-400/10',  icon: <CheckCircle2 size={13} /> },
  delivered:   { label: 'Entregado', color: 'text-amber-400',  bg: 'bg-amber-400/10',  icon: <CheckCircle2 size={13} /> },
  cancelled:   { label: 'Cancelado', color: 'text-red-400',    bg: 'bg-red-400/10',    icon: <XCircle size={13} /> },
}

function pct(curr: number, prev: number) {
  if (prev === 0) return { val: 0, dir: 'flat' as const }
  const v = Math.round(((curr - prev) / prev) * 100)
  return { val: Math.abs(v), dir: v > 0 ? 'up' as const : v < 0 ? 'down' as const : 'flat' as const }
}

export default function DashboardClient({ stats }: { stats: Stats }) {
  const [panel, setPanel]           = useState<PanelType>(null)
  const [refreshing, setRefreshing] = useState(false)
  const router = useRouter()

  const totalStatusOrders =
    stats.status_breakdown.pending + stats.status_breakdown.preparing +
    stats.status_breakdown.ready   + stats.status_breakdown.delivered   +
    stats.status_breakdown.cancelled

  const conversionRate =
    stats.orders_total + stats.abandons > 0
      ? Math.round((stats.orders_total / (stats.orders_total + stats.abandons)) * 100)
      : 0

  const salesDelta  = pct(stats.sales_today,  stats.sales_yesterday)
  const ordersDelta = pct(stats.orders_today, stats.orders_yesterday)
  const hasLive     = stats.pending_orders + stats.in_progress_orders > 0

  function refresh() {
    setRefreshing(true)
    router.refresh()
    setTimeout(() => setRefreshing(false), 1000)
  }

  // Panel detail orders
  const pendingOrders     = stats.orders_today_detail.filter(o => o.status === 'pending')
  const inProgressOrders  = stats.orders_today_detail.filter(o => o.status === 'preparing')

  return (
    <div className="space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-white text-2xl font-black">Dashboard</h1>
            {hasLive && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-green-500/10 border border-green-500/30 rounded-full">
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                <span className="text-green-400 text-[10px] font-bold">EN VIVO</span>
              </span>
            )}
          </div>
          <p className="text-gray-500 text-sm mt-0.5">
            {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <button
          onClick={refresh}
          className="w-9 h-9 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-gray-500 hover:text-white transition-colors"
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* ── Stock alert banner ── */}
      {stats.low_stock.length > 0 && (
        <button
          onClick={() => router.push('/admin/stock')}
          className="w-full flex items-center gap-3 bg-orange-500/10 border border-orange-500/30 rounded-2xl px-4 py-3 hover:bg-orange-500/15 transition-colors text-left"
        >
          <AlertTriangle size={16} className="text-orange-400 shrink-0" />
          <p className="text-orange-300 text-sm font-medium flex-1">
            {stats.low_stock.length} ingrediente{stats.low_stock.length !== 1 ? 's' : ''} bajo el mínimo:
            {' '}<span className="text-orange-400">{stats.low_stock.slice(0, 3).map(i => i.name).join(', ')}{stats.low_stock.length > 3 ? '...' : ''}</span>
          </p>
          <ChevronRight size={16} className="text-orange-400 shrink-0" />
        </button>
      )}

      {/* ── KPI Cards — Hoy ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Ventas hoy"
          value={formatPrice(stats.sales_today)}
          icon={<DollarSign size={18} />}
          color="amber"
          delta={salesDelta}
          sub={`Ayer: ${formatPrice(stats.sales_yesterday)}`}
          onClick={() => setPanel('ventas')}
        />
        <KpiCard
          label="Pedidos hoy"
          value={stats.orders_today.toString()}
          icon={<ShoppingBag size={18} />}
          color="green"
          delta={ordersDelta}
          sub={`Ayer: ${stats.orders_yesterday}`}
          onClick={() => setPanel('pedidos')}
        />
        <KpiCard
          label="Pendientes"
          value={stats.pending_orders.toString()}
          icon={<Clock size={18} />}
          color="orange"
          pulse={stats.pending_orders > 0}
          sub="Esperando confirmación"
          onClick={() => setPanel('pendientes')}
        />
        <KpiCard
          label="En cocina"
          value={stats.in_progress_orders.toString()}
          icon={<ChefHat size={18} />}
          color="blue"
          pulse={stats.in_progress_orders > 0}
          sub="En preparación"
          onClick={() => setPanel('cocina')}
        />
      </div>

      {/* ── Totales row ── */}
      <div className="grid grid-cols-3 gap-3">
        <MiniStat label="Total acumulado" value={formatPrice(stats.total_sales)} color="text-amber-400" />
        <MiniStat label="Pedidos totales" value={stats.orders_total.toString()} color="text-purple-400" />
        <MiniStat label="Ticket promedio" value={formatPrice(stats.avg_ticket)} color="text-blue-400" />
      </div>

      {/* ── Bottom grid ── */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Analítica + link a Ventas */}
        <div className="space-y-4">
          <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-5">
            <h2 className="text-white font-bold mb-3 flex items-center gap-2">
              <Eye size={15} className="text-amber-400" />
              Analítica
            </h2>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-[#1a1a1a] rounded-xl p-3">
                <p className="text-gray-500 text-xs mb-1">Carritos abandonados</p>
                <p className="text-red-400 font-black text-2xl">{stats.abandons}</p>
              </div>
              <div className="bg-[#1a1a1a] rounded-xl p-3">
                <p className="text-gray-500 text-xs mb-1">Conversión</p>
                <p className="text-green-400 font-black text-2xl">{conversionRate}%</p>
              </div>
            </div>
            <button
              onClick={() => router.push('/admin/ventas')}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 hover:text-amber-400 hover:border-amber-400/30 rounded-xl text-sm font-medium transition-colors"
            >
              <BarChart2 size={15} />
              Ver análisis completo
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* Panel derecho */}
        <div className="space-y-4">
          {/* Estado de pedidos */}
          <div
            className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-5 cursor-pointer hover:border-[#3a3a3a] transition-colors"
            onClick={() => setPanel('estado')}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-bold">Estado de pedidos</h2>
              <ChevronRight size={16} className="text-gray-600" />
            </div>
            <div className="space-y-2">
              {[
                { label: 'Pendientes',  count: stats.status_breakdown.pending,     color: 'bg-yellow-400' },
                { label: 'En cocina',   count: stats.status_breakdown.preparing,   color: 'bg-blue-400' },
                { label: 'Listos',      count: stats.status_breakdown.ready,       color: 'bg-green-400' },
                { label: 'Entregados',  count: stats.status_breakdown.delivered,   color: 'bg-amber-400' },
                { label: 'Cancelados',  count: stats.status_breakdown.cancelled,   color: 'bg-red-400' },
              ].map(({ label, count, color }) => (
                <StatusRow key={label} label={label} count={count} total={totalStatusOrders} color={color} />
              ))}
            </div>
          </div>

        </div>
      </div>

      {/* ── Heatmap ── */}
      <SalesHeatmap heatmap_revenue={stats.heatmap_revenue} heatmap_count={stats.heatmap_count} />

      {/* ══════════════════════════════════════════
          DETAIL PANEL
      ══════════════════════════════════════════ */}
      {panel && (
        <>
          <div className="fixed inset-0 bg-black/60 z-40" onClick={() => setPanel(null)} />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-lg bg-[#111] border-l border-[#2a2a2a] z-50 flex flex-col overflow-hidden">
            {/* Panel header */}
            <div className="flex items-center justify-between p-5 border-b border-[#2a2a2a] shrink-0">
              <h2 className="text-white font-black text-lg">
                {panel === 'ventas'     && 'Ventas de hoy'}
                {panel === 'pedidos'    && 'Pedidos de hoy'}
                {panel === 'pendientes' && 'Pedidos pendientes'}
                {panel === 'cocina'     && 'En cocina ahora'}
                {panel === 'estado'     && 'Estado de pedidos'}
              </h2>
              <button
                onClick={() => setPanel(null)}
                className="w-8 h-8 rounded-xl bg-[#2a2a2a] flex items-center justify-center text-gray-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Panel body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">

              {/* ── VENTAS HOY ── */}
              {panel === 'ventas' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#1a1a1a] rounded-2xl p-4">
                      <p className="text-gray-500 text-xs mb-1">Total</p>
                      <p className="text-amber-400 font-black text-2xl">{formatPrice(stats.sales_today)}</p>
                    </div>
                    <div className="bg-[#1a1a1a] rounded-2xl p-4">
                      <p className="text-gray-500 text-xs mb-1">Pedidos</p>
                      <p className="text-white font-black text-2xl">{stats.orders_today}</p>
                    </div>
                  </div>
                  {/* Métodos de pago */}
                  {Object.keys(stats.payment_today).length > 0 && (
                    <div className="bg-[#1a1a1a] rounded-2xl p-4 space-y-3">
                      <p className="text-gray-400 text-xs font-medium">Por método de pago</p>
                      {Object.entries(stats.payment_today).sort((a, b) => b[1] - a[1]).map(([method, total]) => {
                        const p = stats.sales_today > 0 ? Math.round((total / stats.sales_today) * 100) : 0
                        return (
                          <div key={method}>
                            <div className="flex items-center gap-2 mb-1">
                              {method === 'efectivo' ? <Banknote size={14} className="text-gray-400" /> : <CreditCard size={14} className="text-gray-400" />}
                              <span className="text-gray-300 text-sm capitalize flex-1">{method}</span>
                              <span className="text-gray-500 text-xs">{p}%</span>
                              <span className="text-amber-400 font-bold text-sm">{formatPrice(total)}</span>
                            </div>
                            <div className="bg-[#111] rounded-full h-1.5 overflow-hidden">
                              <div className="h-full bg-amber-400/60 rounded-full" style={{ width: `${p}%` }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {/* Últimos pedidos */}
                  <OrderList orders={stats.orders_today_detail.slice(0, 20)} title="Últimos pedidos" />
                </>
              )}

              {/* ── PEDIDOS HOY ── */}
              {panel === 'pedidos' && (
                <>
                  {/* Status summary */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Pendientes', count: pendingOrders.length,    color: 'text-yellow-400' },
                      { label: 'En cocina',  count: inProgressOrders.length, color: 'text-blue-400' },
                      { label: 'Listos +',   count: stats.orders_today_detail.filter(o => ['ready','delivered'].includes(o.status)).length, color: 'text-green-400' },
                    ].map(({ label, count, color }) => (
                      <div key={label} className="bg-[#1a1a1a] rounded-xl p-3 text-center">
                        <p className={`font-black text-xl ${color}`}>{count}</p>
                        <p className="text-gray-600 text-[10px]">{label}</p>
                      </div>
                    ))}
                  </div>
                  <OrderList orders={stats.orders_today_detail} title="Todos los pedidos de hoy" />
                </>
              )}

              {/* ── PENDIENTES ── */}
              {panel === 'pendientes' && (
                pendingOrders.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-16">
                    <CheckCircle2 size={40} className="text-green-400" />
                    <p className="text-white font-bold">Sin pedidos pendientes</p>
                    <p className="text-gray-500 text-sm">Todo está al día</p>
                  </div>
                ) : (
                  <OrderList orders={pendingOrders} title={`${pendingOrders.length} pedidos esperando`} />
                )
              )}

              {/* ── EN COCINA ── */}
              {panel === 'cocina' && (
                inProgressOrders.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-16">
                    <ChefHat size={40} className="text-blue-400" />
                    <p className="text-white font-bold">Sin pedidos en cocina</p>
                  </div>
                ) : (
                  <OrderList orders={inProgressOrders} title={`${inProgressOrders.length} en preparación`} />
                )
              )}

              {/* ── ESTADO PEDIDOS ── */}
              {panel === 'estado' && (
                <div className="space-y-3">
                  {[
                    { key: 'pending',     label: 'Pendientes',  count: stats.status_breakdown.pending,     color: 'amber' },
                    { key: 'preparing',   label: 'En cocina',   count: stats.status_breakdown.preparing,   color: 'blue' },
                    { key: 'ready',       label: 'Listos',      count: stats.status_breakdown.ready,       color: 'green' },
                    { key: 'delivered',   label: 'Entregados',  count: stats.status_breakdown.delivered,   color: 'amber' },
                    { key: 'cancelled',   label: 'Cancelados',  count: stats.status_breakdown.cancelled,   color: 'red' },
                  ].map(({ key, label, count, color }) => {
                    const cfg  = STATUS_CONFIG[key]
                    const p    = totalStatusOrders > 0 ? Math.round((count / totalStatusOrders) * 100) : 0
                    return (
                      <div key={key} className="bg-[#1a1a1a] rounded-xl p-4">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${cfg.bg} ${cfg.color}`}>
                            {cfg.icon}
                          </div>
                          <p className="text-white font-semibold flex-1">{label}</p>
                          <p className="text-gray-400 text-sm">{p}%</p>
                          <p className={`font-black text-xl ${cfg.color}`}>{count}</p>
                        </div>
                        <div className="bg-[#111] rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              color === 'amber' ? 'bg-amber-400' :
                              color === 'blue'  ? 'bg-blue-400'  :
                              color === 'green' ? 'bg-green-400' :
                              color === 'red'   ? 'bg-red-400'   : 'bg-gray-400'
                            }`}
                            style={{ width: `${p}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                  <div className="bg-[#1a1a1a] rounded-xl p-4 flex items-center justify-between">
                    <span className="text-gray-500 text-sm">Total registrados</span>
                    <span className="text-white font-black text-xl">{totalStatusOrders}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Panel footer — quick link */}
            {(panel === 'pendientes' || panel === 'cocina' || panel === 'pedidos') && (
              <div className="p-4 border-t border-[#2a2a2a] shrink-0">
                <button
                  onClick={() => { setPanel(null); router.push('/admin/pedidos') }}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-amber-400 text-black font-bold rounded-xl hover:bg-amber-300 transition-colors text-sm"
                >
                  Gestionar pedidos <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function KpiCard({
  label, value, icon, color, delta: d, sub, onClick, pulse,
}: {
  label: string; value: string; icon: React.ReactNode
  color: 'amber' | 'green' | 'orange' | 'blue'
  delta?: { val: number; dir: 'up' | 'down' | 'flat' }
  sub?: string; onClick?: () => void; pulse?: boolean
}) {
  const colors: Record<string, string> = {
    amber:  'text-amber-400  bg-amber-400/10',
    green:  'text-green-400  bg-green-400/10',
    orange: 'text-orange-400 bg-orange-400/10',
    blue:   'text-blue-400   bg-blue-400/10',
  }
  return (
    <div
      onClick={onClick}
      className={`bg-[#111] border border-[#2a2a2a] rounded-2xl p-4 transition-all select-none ${
        onClick ? 'cursor-pointer hover:border-[#3a3a3a] hover:bg-[#141414] active:scale-[0.98]' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${colors[color]} relative`}>
          {icon}
          {pulse && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-[#111] animate-pulse" />
          )}
        </div>
        {d && d.dir !== 'flat' ? (
          <div className={`flex items-center gap-0.5 text-xs font-bold ${d.dir === 'up' ? 'text-green-400' : 'text-red-400'}`}>
            {d.dir === 'up' ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {d.val}%
          </div>
        ) : onClick ? (
          <ChevronRight size={14} className="text-gray-700" />
        ) : null}
      </div>
      <p className="text-gray-500 text-xs font-medium">{label}</p>
      <p className="text-white font-black text-xl mt-0.5">{value}</p>
      {sub && <p className="text-gray-600 text-[10px] mt-0.5">{sub}</p>}
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-3.5 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-gray-600 text-[10px]">{label}</p>
        <p className={`font-black text-base ${color}`}>{value}</p>
      </div>
    </div>
  )
}

function StatusRow({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const p = total > 0 ? (count / total) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <p className="text-gray-400 text-xs w-20 shrink-0">{label}</p>
      <div className="flex-1 bg-[#1a1a1a] rounded-full h-2 overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${p}%` }} />
      </div>
      <span className="text-gray-500 text-xs w-5 text-right shrink-0">{count}</span>
    </div>
  )
}

function OrderList({ orders, title }: { orders: Order[]; title: string }) {
  return (
    <div>
      <p className="text-gray-500 text-xs font-medium mb-2">{title}</p>
      {orders.length === 0 ? (
        <p className="text-gray-600 text-sm text-center py-6">Sin pedidos</p>
      ) : (
        <div className="space-y-2">
          {orders.map(o => {
            const cfg = STATUS_CONFIG[o.status] ?? { label: o.status, color: 'text-gray-400', bg: 'bg-gray-400/10', icon: null }
            const mins = Math.round((Date.now() - new Date(o.created_at).getTime()) / 60_000)
            return (
              <div key={o.id} className="bg-[#1a1a1a] rounded-xl p-3 flex items-center gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.bg} ${cfg.color}`}>
                  {cfg.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{o.customer_name || 'Cliente'}</p>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-medium ${cfg.color}`}>{cfg.label}</span>
                    <span className="text-gray-700 text-[10px]">·</span>
                    <span className="text-gray-600 text-[10px]">
                      {mins < 60 ? `hace ${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`}
                    </span>
                  </div>
                </div>
                <p className="text-amber-400 font-bold text-sm shrink-0">{formatPrice(Number(o.total))}</p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ─── Heatmap ──────────────────────────────────────────────────────────────────
const DOW_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const HOURS = Array.from({ length: 16 }, (_, i) => i + 8)

function SalesHeatmap({ heatmap_revenue, heatmap_count }: { heatmap_revenue: number[][]; heatmap_count: number[][] }) {
  const [mode, setMode] = useState<'revenue' | 'count'>('revenue')
  const heatmap = mode === 'revenue' ? heatmap_revenue : heatmap_count
  const values  = DOW_LABELS.map((_, d) => HOURS.map(h => heatmap[d]?.[h] ?? 0)).flat()
  const maxVal  = Math.max(...values, 1)

  return (
    <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-white font-bold">Mapa de calor</h2>
          <p className="text-gray-600 text-xs mt-0.5">Ventas por día y horario · últimos 30 días</p>
        </div>
        <div className="flex gap-1 bg-[#1a1a1a] rounded-lg p-1">
          {(['revenue', 'count'] as const).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                mode === m ? 'bg-amber-400 text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              {m === 'revenue' ? '$ Ventas' : 'Pedidos'}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[520px]">
          <div className="flex mb-1 ml-10">
            {HOURS.map(h => <div key={h} className="flex-1 text-center text-[10px] text-gray-600">{h}h</div>)}
          </div>
          {DOW_LABELS.map((day, dow) => {
            const rowTotal = HOURS.reduce((s, h) => s + (heatmap[dow]?.[h] ?? 0), 0)
            return (
              <div key={dow} className="flex items-center mb-1">
                <span className="w-10 text-gray-500 text-xs shrink-0">{day}</span>
                {HOURS.map(h => {
                  const val       = heatmap[dow]?.[h] ?? 0
                  const intensity = maxVal > 0 ? val / maxVal : 0
                  return (
                    <div
                      key={h}
                      className="flex-1 h-6 rounded-sm mx-px group relative cursor-default"
                      style={{ backgroundColor: intensity === 0 ? 'rgba(255,255,255,0.03)' : `rgba(245,158,11,${Math.max(0.08, intensity)})` }}
                    >
                      <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-[#2a2a2a] border border-[#3a3a3a] rounded px-2 py-1 text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                        {day} {h}h: {mode === 'revenue' ? formatPrice(val) : `${val} pedidos`}
                      </div>
                    </div>
                  )
                })}
                <span className="ml-2 text-gray-600 text-[10px] shrink-0 w-16 text-right">
                  {rowTotal > 0 ? (mode === 'revenue' ? formatPrice(rowTotal) : String(rowTotal)) : '—'}
                </span>
              </div>
            )
          })}
          <div className="flex mt-2 ml-10">
            {HOURS.map(h => {
              const col = DOW_LABELS.reduce((s, _, d) => s + (heatmap[d]?.[h] ?? 0), 0)
              return (
                <div key={h} className="flex-1 text-center text-[9px] text-gray-600 truncate px-0.5">
                  {col > 0 ? (mode === 'revenue' ? formatPrice(col) : String(col)) : ''}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 mt-4">
        <span className="text-gray-600 text-xs">Menos</span>
        {[0.05, 0.2, 0.4, 0.6, 0.8, 1].map(v => (
          <div key={v} className="w-5 h-4 rounded-sm" style={{ backgroundColor: `rgba(245,158,11,${v})` }} />
        ))}
        <span className="text-gray-600 text-xs">Más</span>
      </div>
    </div>
  )
}
