'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  DollarSign, ShoppingBag, TrendingUp, XCircle,
  Star, Clock, CreditCard, Banknote, RefreshCw,
  TrendingDown, Download,
} from 'lucide-react'
import { formatPrice } from '@/lib/cart'

type Period = 'today' | 'week' | 'month' | 'quarter'

interface SalesData {
  total_revenue:   number
  order_count:     number
  avg_ticket:      number
  cancelled_count: number
  best_day:        { date: string; total: number }
  best_hour:       { hour: number; revenue: number }
  by_day:          { date: string; total: number }[]
  top_products:    { name: string; count: number; revenue: number }[]
  by_payment:      { method: string; total: number }[]
  vs_prev:         { revenue: number; orders: number; ticket: number; cancelled: number }
  orders: {
    id: string; created_at: string; total: number
    status: string; customer_name: string; payment_method: string
  }[]
}

const PERIODS: { key: Period; label: string }[] = [
  { key: 'today',   label: 'Hoy' },
  { key: 'week',    label: '7 días' },
  { key: 'month',   label: '30 días' },
  { key: 'quarter', label: '3 meses' },
]

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending:     { label: 'Pendiente', color: 'text-yellow-400' },
  in_progress: { label: 'En cocina', color: 'text-blue-400' },
  ready:       { label: 'Listo',     color: 'text-green-400' },
  delivered:   { label: 'Entregado', color: 'text-amber-400' },
  cancelled:   { label: 'Cancelado', color: 'text-red-400' },
}

export default function VentasClient() {
  const [period, setPeriod]   = useState<Period>('month')
  const [data, setData]       = useState<SalesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab]         = useState<'productos' | 'pedidos' | 'pagos'>('productos')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res  = await fetch(`/api/sales?period=${period}`)
      const json = await res.json()
      setData(json)
    } finally {
      setLoading(false)
    }
  }, [period])

  useEffect(() => { fetchData() }, [fetchData])

  const maxDay     = useMemo(() => data ? Math.max(...data.by_day.map(d => d.total), 1) : 1, [data])
  const maxProduct = useMemo(() => data ? Math.max(...data.top_products.map(p => p.revenue), 1) : 1, [data])

  function exportCSV() {
    if (!data) return
    const rows = [
      ['Fecha', 'Cliente', 'Método de pago', 'Estado', 'Total'],
      ...data.orders.map(o => [
        new Date(o.created_at).toLocaleString('es-AR'),
        o.customer_name || '',
        o.payment_method || 'efectivo',
        STATUS_LABELS[o.status]?.label ?? o.status,
        String(o.total),
      ]),
    ]
    const csv  = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `ventas-${period}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-2xl font-black">Ventas</h1>
          <p className="text-gray-500 text-sm mt-0.5">Análisis detallado de ingresos</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            disabled={!data || loading}
            title="Exportar CSV"
            className="w-9 h-9 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-gray-400 hover:text-amber-400 transition-colors disabled:opacity-30"
          >
            <Download size={16} />
          </button>
          <button
            onClick={fetchData}
            disabled={loading}
            title="Actualizar"
            className="w-9 h-9 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl flex items-center justify-center text-gray-400 hover:text-white transition-colors disabled:opacity-40"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Period selector */}
      <div className="flex gap-2">
        {PERIODS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setPeriod(key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              period === key
                ? 'bg-amber-400 text-black'
                : 'bg-[#111] border border-[#2a2a2a] text-gray-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Skeleton */}
      {loading && !data && <Skeleton />}

      {/* Content */}
      {data && (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard icon={<DollarSign size={18} />} color="amber" label="Total ventas"    value={formatPrice(data.total_revenue)}   delta={data.vs_prev?.revenue} />
            <KpiCard icon={<ShoppingBag  size={18} />} color="green" label="Pedidos"        value={String(data.order_count)}          delta={data.vs_prev?.orders} />
            <KpiCard icon={<TrendingUp   size={18} />} color="blue"  label="Ticket promedio" value={formatPrice(data.avg_ticket)}      delta={data.vs_prev?.ticket} />
            <KpiCard icon={<XCircle      size={18} />} color="red"   label="Cancelados"     value={String(data.cancelled_count)}      delta={data.vs_prev?.cancelled} invertDelta />
          </div>

          {/* Best day / best hour */}
          <div className="grid grid-cols-2 gap-4">
            <InfoCard
              icon={<Star size={18} />}
              color="amber"
              label="Mejor día"
              main={data.best_day.date
                ? new Date(data.best_day.date + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'short' })
                : 'Sin datos'}
              sub={data.best_day.date ? formatPrice(data.best_day.total) : undefined}
            />
            <InfoCard
              icon={<Clock size={18} />}
              color="purple"
              label="Mejor horario"
              main={data.best_hour.hour >= 0
                ? `${data.best_hour.hour}:00 — ${data.best_hour.hour + 1}:00 hs`
                : 'Sin datos'}
              sub={data.best_hour.hour >= 0 ? formatPrice(data.best_hour.revenue) : undefined}
              subColor="text-purple-400"
            />
          </div>

          {/* Bar chart */}
          <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-white font-bold">Ventas por día</h2>
              {data.by_day.length > 0 && (
                <span className="text-gray-500 text-xs">{data.by_day.length} día{data.by_day.length !== 1 ? 's' : ''}</span>
              )}
            </div>
            {data.by_day.length > 0 ? (
              <div className="relative">
                {/* Y-axis reference lines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none" style={{ bottom: 20 }}>
                  {[100, 50].map(p => (
                    <div key={p} className="flex items-center gap-2">
                      <span className="text-gray-700 text-[9px] w-14 text-right shrink-0">
                        {formatPrice((maxDay * p) / 100)}
                      </span>
                      <div className="flex-1 border-t border-dashed border-[#2a2a2a]" />
                    </div>
                  ))}
                </div>

                {/* Bars */}
                <div className="flex items-end gap-1 pl-16" style={{ height: 160 }}>
                  {data.by_day.map((day) => {
                    const isToday = day.date === new Date().toISOString().slice(0, 10)
                    const heightPct = maxDay > 0 ? (day.total / maxDay) * 100 : 0
                    const showLabel = data.by_day.length <= 14
                    return (
                      <div key={day.date} className="flex-1 flex flex-col items-center gap-1 group relative" style={{ minWidth: 8 }}>
                        {/* Hover tooltip */}
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-[#2a2a2a] border border-[#3a3a3a] rounded-lg px-2 py-1 text-xs text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                          <p className="font-bold">{formatPrice(day.total)}</p>
                          <p className="text-gray-400 text-center">
                            {new Date(day.date + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'short', day: '2-digit', month: '2-digit' })}
                          </p>
                        </div>
                        {/* Amount label (pocos días) */}
                        {data.by_day.length <= 7 && day.total > 0 && (
                          <span className="text-amber-400 text-[9px] font-bold mb-0.5 whitespace-nowrap">
                            {formatPrice(day.total)}
                          </span>
                        )}
                        {/* Bar */}
                        <div
                          className="w-full rounded-t transition-all duration-500"
                          style={{
                            height: `${Math.max(heightPct, 8)}%`,
                            background: isToday
                              ? 'linear-gradient(to top, #d97706, #fbbf24)'
                              : day.total === 0
                                ? '#1e1e1e'
                                : 'rgba(245,158,11,0.45)',
                            border: isToday ? 'none' : '1px solid rgba(245,158,11,0.2)',
                          }}
                        />
                        {/* Date label */}
                        {showLabel && (
                          <span className={`text-[9px] ${isToday ? 'text-amber-400 font-bold' : 'text-gray-600'}`}>
                            {new Date(day.date + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <div className="w-12 h-12 rounded-full bg-[#1a1a1a] flex items-center justify-center">
                  <TrendingUp size={20} className="text-gray-700" />
                </div>
                <p className="text-gray-500 text-sm">Sin ventas en este período</p>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
            <div className="flex border-b border-[#2a2a2a]">
              {(['productos', 'pedidos', 'pagos'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 py-3 text-sm font-medium capitalize transition-colors ${
                    tab === t ? 'text-amber-400 border-b-2 border-amber-400' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  {t === 'productos' ? 'Por producto' : t === 'pedidos' ? 'Pedidos' : 'Pagos'}
                </button>
              ))}
            </div>

            <div className="p-5">
              {tab === 'productos' && (
                <div className="space-y-3">
                  {data.top_products.length > 0 ? data.top_products.map((p, i) => (
                    <div key={p.name}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-5 h-5 bg-amber-400/10 text-amber-400 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <p className="text-white text-sm truncate flex-1">{p.name}</p>
                        <span className="text-gray-400 text-xs shrink-0">{p.count} uds</span>
                        <span className="text-amber-400 font-bold text-sm shrink-0">{formatPrice(p.revenue)}</span>
                      </div>
                      <div className="ml-7 bg-[#1a1a1a] rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-amber-400/70 rounded-full transition-all duration-500"
                          style={{ width: `${(p.revenue / maxProduct) * 100}%` }}
                        />
                      </div>
                    </div>
                  )) : <p className="text-gray-500 text-center py-6">Sin datos</p>}
                </div>
              )}

              {tab === 'pedidos' && (
                <div className="overflow-x-auto">
                  {data.orders.length > 0 ? (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-gray-500 text-xs border-b border-[#2a2a2a]">
                          <th className="text-left pb-2 font-medium">Fecha</th>
                          <th className="text-left pb-2 font-medium">Cliente</th>
                          <th className="text-left pb-2 font-medium">Pago</th>
                          <th className="text-left pb-2 font-medium">Estado</th>
                          <th className="text-right pb-2 font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.orders.map(o => {
                          const st = STATUS_LABELS[o.status] ?? { label: o.status, color: 'text-gray-400' }
                          return (
                            <tr key={o.id} className="border-b border-[#1a1a1a] hover:bg-[#1a1a1a] transition-colors">
                              <td className="py-2.5 text-gray-400 text-xs">
                                {new Date(o.created_at).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}{' '}
                                <span className="text-gray-600">
                                  {new Date(o.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </td>
                              <td className="py-2.5 text-white">{o.customer_name || '—'}</td>
                              <td className="py-2.5">
                                <span className="flex items-center gap-1 text-gray-400 capitalize">
                                  {o.payment_method === 'efectivo' ? <Banknote size={14} /> : <CreditCard size={14} />}
                                  {o.payment_method || 'efectivo'}
                                </span>
                              </td>
                              <td className={`py-2.5 text-xs font-medium ${st.color}`}>{st.label}</td>
                              <td className="py-2.5 text-right text-amber-400 font-bold">{formatPrice(Number(o.total))}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  ) : <p className="text-gray-500 text-center py-6">Sin pedidos en este período</p>}
                </div>
              )}

              {tab === 'pagos' && (
                <div className="space-y-4">
                  {data.by_payment.length > 0 ? (
                    <>
                      {[...data.by_payment].sort((a, b) => b.total - a.total).map(p => {
                        const pct = data.total_revenue > 0 ? Math.round((p.total / data.total_revenue) * 100) : 0
                        return (
                          <div key={p.method}>
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="flex items-center gap-1.5 text-gray-300 text-sm capitalize flex-1">
                                {p.method === 'efectivo' ? <Banknote size={14} /> : <CreditCard size={14} />}
                                {p.method}
                              </span>
                              <span className="text-gray-500 text-xs">{pct}%</span>
                              <span className="text-amber-400 font-bold text-sm">{formatPrice(p.total)}</span>
                            </div>
                            <div className="bg-[#1a1a1a] rounded-full h-2 overflow-hidden">
                              <div className="h-full bg-amber-400/70 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        )
                      })}
                      <div className="pt-3 border-t border-[#2a2a2a] flex items-center justify-between">
                        <span className="text-gray-500 text-sm">Total</span>
                        <span className="text-white font-black text-lg">{formatPrice(data.total_revenue)}</span>
                      </div>
                    </>
                  ) : <p className="text-gray-500 text-center py-6">Sin datos</p>}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Delta({ value, invert }: { value: number; invert?: boolean }) {
  const positive = invert ? value < 0 : value > 0
  const neutral  = value === 0
  if (neutral) return null
  return (
    <span className={`flex items-center gap-0.5 text-[10px] font-bold ${positive ? 'text-green-400' : 'text-red-400'}`}>
      {positive ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
      {Math.abs(value)}%
    </span>
  )
}

function KpiCard({
  icon, color, label, value, delta, invertDelta,
}: {
  icon: React.ReactNode; color: 'amber' | 'green' | 'blue' | 'red'
  label: string; value: string; delta?: number; invertDelta?: boolean
}) {
  const colors: Record<string, string> = {
    amber: 'text-amber-400 bg-amber-400/10',
    green: 'text-green-400 bg-green-400/10',
    blue:  'text-blue-400  bg-blue-400/10',
    red:   'text-red-400   bg-red-400/10',
  }
  return (
    <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}>
        {icon}
      </div>
      <p className="text-gray-500 text-xs">{label}</p>
      <div className="flex items-end gap-2 mt-0.5">
        <p className="text-white font-black text-xl leading-none">{value}</p>
        {delta !== undefined && <Delta value={delta} invert={invertDelta} />}
      </div>
      {delta !== undefined && (
        <p className="text-gray-600 text-[10px] mt-1">vs período anterior</p>
      )}
    </div>
  )
}

function InfoCard({
  icon, color, label, main, sub, subColor = 'text-amber-400',
}: {
  icon: React.ReactNode; color: 'amber' | 'purple'
  label: string; main: string; sub?: string; subColor?: string
}) {
  const colors: Record<string, string> = {
    amber:  'text-amber-400  bg-amber-400/10',
    purple: 'text-purple-400 bg-purple-400/10',
  }
  return (
    <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4 flex items-center gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colors[color]}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-gray-500 text-xs">{label}</p>
        <p className="text-white font-black text-base truncate">{main}</p>
        {sub && <p className={`text-xs font-bold ${subColor}`}>{sub}</p>}
      </div>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4 h-28">
            <div className="w-9 h-9 rounded-xl bg-[#2a2a2a] mb-3" />
            <div className="h-3 bg-[#2a2a2a] rounded w-2/3 mb-2" />
            <div className="h-6 bg-[#2a2a2a] rounded w-1/2" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4 h-20" />
        ))}
      </div>
      <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-5 h-52" />
      <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl h-64" />
    </div>
  )
}
