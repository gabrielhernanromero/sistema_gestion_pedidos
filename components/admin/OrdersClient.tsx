'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Order } from '@/lib/types'
import { formatPrice } from '@/lib/cart'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import {
  ChevronDown, ChevronUp, Search, RefreshCw,
  Clock, CheckCircle2, ChefHat, Package, Truck, XCircle,
  Calendar, Printer, MessageCircle,
} from 'lucide-react'

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente', confirmed: 'Confirmado', preparing: 'Preparando',
  ready: 'Listo', delivered: 'Entregado', cancelled: 'Cancelado',
}

const STATUS_COLORS: Record<string, string> = {
  pending:   'bg-yellow-400/10 text-yellow-400 border-yellow-400/30',
  confirmed: 'bg-blue-400/10   text-blue-400   border-blue-400/30',
  preparing: 'bg-orange-400/10 text-orange-400 border-orange-400/30',
  ready:     'bg-purple-400/10 text-purple-400 border-purple-400/30',
  delivered: 'bg-green-400/10  text-green-400  border-green-400/30',
  cancelled: 'bg-red-400/10    text-red-400    border-red-400/30',
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending:   <Clock size={12} />,
  confirmed: <CheckCircle2 size={12} />,
  preparing: <ChefHat size={12} />,
  ready:     <Package size={12} />,
  delivered: <Truck size={12} />,
  cancelled: <XCircle size={12} />,
}

const NEXT_STATUS: Record<string, string | null> = {
  pending: 'confirmed', confirmed: 'preparing', preparing: 'ready',
  ready: 'delivered', delivered: null, cancelled: null,
}

const NEXT_STATUS_LABEL: Record<string, string> = {
  pending: 'Confirmar', confirmed: 'Preparando', preparing: 'Listo', ready: 'Entregar',
}

type Period = 'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom'

const PERIODS: { key: Period; label: string }[] = [
  { key: 'today',     label: 'Hoy' },
  { key: 'yesterday', label: 'Ayer' },
  { key: 'week',      label: 'Esta semana' },
  { key: 'month',     label: 'Este mes' },
  { key: 'all',       label: 'Todos' },
  { key: 'custom',    label: 'Fecha' },
]

function getDateRange(period: Period, customDate?: string): { from: string | null; to: string | null } {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  if (period === 'today')     { const t = toISO(now); return { from: `${t}T00:00:00`, to: `${t}T23:59:59` } }
  if (period === 'yesterday') { const y = new Date(now); y.setDate(y.getDate() - 1); const s = toISO(y); return { from: `${s}T00:00:00`, to: `${s}T23:59:59` } }
  if (period === 'week')      { const s = new Date(now); s.setDate(s.getDate() - s.getDay()); return { from: `${toISO(s)}T00:00:00`, to: null } }
  if (period === 'month')     { return { from: `${toISO(new Date(now.getFullYear(), now.getMonth(), 1))}T00:00:00`, to: null } }
  if (period === 'custom' && customDate) return { from: `${customDate}T00:00:00`, to: `${customDate}T23:59:59` }
  return { from: null, to: null }
}

function isToday(dateStr: string) {
  const d = new Date(dateStr), now = new Date()
  return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
}

// ─── Print ticket ─────────────────────────────────────────────────────────────
function printOrder(order: Order) {
  const itemsHtml = order.order_items?.map(item => {
    const extras = item.extras_json?.length
      ? item.extras_json.map(e => `<div class="extra">+ ${e.name}${e.price ? ` ($${Number(e.price).toLocaleString('es-AR')})` : ''}</div>`).join('')
      : ''
    const beverage = item.beverage_name ? `<div class="extra">🥤 ${item.beverage_name}${item.beverage_price ? ` ($${Number(item.beverage_price).toLocaleString('es-AR')})` : ''}</div>` : ''
    const dessert  = item.dessert_name  ? `<div class="extra">🍮 ${item.dessert_name}${item.dessert_price   ? ` ($${Number(item.dessert_price).toLocaleString('es-AR')})` : ''}</div>` : ''
    const notes = item.notes ? `<div class="obs">⚠ ${item.notes}</div>` : ''
    return `
      <div class="item">
        <div class="item-row">
          <span class="qty">${item.quantity}x</span>
          <span class="name">${item.product_name}${item.variant_name ? ` <span class="variant">(${item.variant_name})</span>` : ''}</span>
          <span class="price">$${Number(item.line_total).toLocaleString('es-AR')}</span>
        </div>
        ${extras}${beverage}${dessert}${notes}
      </div>`
  }).join('') ?? ''

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Comanda</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:monospace;font-size:13px;width:80mm;padding:8px}
    h1{text-align:center;font-size:16px;font-weight:bold;letter-spacing:2px;margin-bottom:2px}
    .sub{text-align:center;font-size:11px;margin-bottom:4px}
    .d{border-top:1px dashed #000;margin:6px 0}
    .row{display:flex;justify-content:space-between;font-size:12px;margin:2px 0}
    .item{margin:5px 0}
    .item-row{display:flex;gap:4px;font-size:13px;font-weight:bold}
    .qty{color:#000;min-width:20px}
    .name{flex:1}
    .variant{font-weight:normal;font-size:11px}
    .price{white-space:nowrap}
    .extra{font-size:11px;padding-left:22px;color:#333}
    .obs{font-size:11px;padding-left:22px;font-weight:bold;background:#eee;margin-top:2px}
    .total{font-size:15px;font-weight:bold;display:flex;justify-content:space-between;margin-top:4px}
    .center{text-align:center;font-size:11px}
    .big-num{text-align:center;font-size:18px;font-weight:bold;letter-spacing:3px}
    @media print{body{width:80mm}}
  </style>
  </head><body>
  <h1>BAJONERAS BURGER</h1>
  <p class="sub">${new Date(order.created_at).toLocaleString('es-AR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' })}</p>
  <div class="big-num">#${order.id.slice(0, 8).toUpperCase()}</div>
  <div class="d"></div>
  <div class="row"><span><b>Cliente:</b> ${order.customer_name}</span></div>
  <div class="row"><span><b>Dir:</b> ${order.address}${order.building ? ` · ${order.building}` : ''}</span></div>
  ${order.between_streets ? `<div class="row"><span><b>Entre:</b> ${order.between_streets}</span></div>` : ''}
  ${order.phone ? `<div class="row"><span><b>Tel:</b> ${order.phone}</span></div>` : ''}
  <div class="row"><span><b>Pago:</b> ${order.payment_method === 'efectivo' ? 'EFECTIVO' : 'TRANSFERENCIA'}</span></div>
  ${order.payment_method === 'efectivo' && order.cash_amount ? `<div class="row"><span><b>Paga:</b> $${Number(order.cash_amount).toLocaleString('es-AR')}</span><span><b>Vuelto:</b> $${(Number(order.cash_amount) - Number(order.total)).toLocaleString('es-AR')}</span></div>` : ''}
  <div class="d"></div>
  ${itemsHtml}
  <div class="d"></div>
  ${order.discount_total > 0 ? `<div class="row"><span>Subtotal</span><span>$${Number(order.subtotal).toLocaleString('es-AR')}</span></div><div class="row"><span>Descuento</span><span>-$${Number(order.discount_total).toLocaleString('es-AR')}</span></div>` : ''}
  <div class="total"><span>TOTAL</span><span>$${Number(order.total).toLocaleString('es-AR')}</span></div>
  ${order.notes ? `<div class="d"></div><div class="obs" style="padding:4px 6px;font-size:13px">⚠ NOTA: ${order.notes}</div>` : ''}
  <div class="d"></div>
  <p class="center">¡Gracias por tu pedido!</p>
  </body></html>`

  const w = window.open('', '_blank', 'width=400,height=700')
  if (!w) return
  w.document.write(html)
  w.document.close()
  w.focus()
  setTimeout(() => { w.print(); w.close() }, 500)
}

// ─── WhatsApp link ────────────────────────────────────────────────────────────
function waLink(phone: string, order: Order) {
  const digits = phone.replace(/\D/g, '')
  const intl   = digits.startsWith('54') ? digits : `549${digits}`
  const msg    = `Hola ${order.customer_name}! Tu pedido #${order.id.slice(0, 8).toUpperCase()} está ${STATUS_LABELS[order.status].toLowerCase()}. ¡Gracias por elegirnos! 🍔`
  return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function OrdersClient({ orders: initial }: { orders: Order[] }) {
  const [orders,      setOrders]      = useState(initial)
  const [expanded,    setExpanded]    = useState<string | null>(null)
  const [filter,      setFilter]      = useState<string>('all')
  const [search,      setSearch]      = useState('')
  const [loading,     setLoading]     = useState(false)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [period,      setPeriod]      = useState<Period>('today')
  const [customDate,  setCustomDate]  = useState('')

  const fetchOrders = useCallback(async (p: Period = period, cd: string = customDate) => {
    setLoading(true)
    const { from, to } = getDateRange(p, cd)
    let query = supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(500)
    if (from) query = query.gte('created_at', from)
    if (to)   query = query.lte('created_at', to)
    const { data } = await query
    if (data) setOrders(data as Order[])
    setLastRefresh(new Date())
    setLoading(false)
  }, [period, customDate])

  const handlePeriodChange = (p: Period) => { setPeriod(p); if (p !== 'custom') fetchOrders(p, '') }
  const handleCustomDate   = (date: string) => { setCustomDate(date); if (date) fetchOrders('custom', date) }

  useEffect(() => {
    if (period !== 'today') return
    const id = setInterval(() => fetchOrders('today', ''), 45000)
    return () => clearInterval(id)
  }, [period, fetchOrders])

  // Usar API route → service role key → bypassa RLS
  const updateStatus = async (id: string, status: string) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    if (!res.ok) { toast.error('Error al actualizar'); return }
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status: status as Order['status'] } : o))
    toast.success(`Estado → ${STATUS_LABELS[status]}`)

    // Auto-imprimir cuando se confirma el pedido (comanda para cocina)
    if (status === 'confirmed') {
      const order = orders.find(o => o.id === id)
      if (order) printOrder({ ...order, status: 'confirmed' as Order['status'] })
    }
  }

  const activeOrders  = orders.filter(o => o.status !== 'cancelled')
  const totalRevenue  = activeOrders.reduce((s, o) => s + o.total, 0)
  const avgTicket     = activeOrders.length ? totalRevenue / activeOrders.length : 0
  const countByStatus = Object.keys(STATUS_LABELS).reduce<Record<string, number>>((acc, s) => {
    acc[s] = orders.filter(o => o.status === s).length; return acc
  }, {})
  const todayCount = orders.filter(o => isToday(o.created_at) && o.status !== 'cancelled').length

  const filtered = orders.filter(o => {
    const matchFilter = filter === 'all' || o.status === filter
    const matchSearch = search === '' || o.customer_name.toLowerCase().includes(search.toLowerCase())
    return matchFilter && matchSearch
  })

  const groupByDate = period !== 'today' && period !== 'yesterday'
  const grouped: { date: string; label: string; items: Order[] }[] = []
  if (groupByDate) {
    const map = new Map<string, Order[]>()
    for (const o of filtered) {
      const key = o.created_at.slice(0, 10)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(o)
    }
    for (const [date, items] of map) {
      const d = new Date(date + 'T12:00:00')
      grouped.push({ date, label: d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }), items })
    }
    grouped.sort((a, b) => b.date.localeCompare(a.date))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-white text-2xl font-black">Pedidos</h1>
          <p className="text-gray-500 text-sm">{orders.length} pedidos · {PERIODS.find(p => p.key === period)?.label}</p>
        </div>
        <button onClick={() => fetchOrders()} disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#1a1a1a] border border-[#2a2a2a] text-gray-400 hover:text-white transition-colors text-sm shrink-0"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">{lastRefresh.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {PERIODS.map(({ key, label }) => (
          <button key={key} onClick={() => handlePeriodChange(key)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              period === key ? 'bg-amber-400 text-black' : 'bg-[#1a1a1a] text-gray-400 border border-[#2a2a2a] hover:text-white'
            }`}
          >
            {key === 'custom' && <Calendar size={13} />}{label}
          </button>
        ))}
      </div>

      {period === 'custom' && (
        <input type="date" value={customDate} onChange={e => handleCustomDate(e.target.value)}
          className="bg-[#111] border border-[#2a2a2a] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400/50 [color-scheme:dark]"
        />
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
          <p className="text-gray-500 text-xs font-medium">Pedidos</p>
          <p className="text-white text-xl font-black mt-1">{activeOrders.length}</p>
          <p className="text-gray-600 text-xs">sin cancelados</p>
        </div>
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
          <p className="text-gray-500 text-xs font-medium">Recaudado</p>
          <p className="text-amber-400 text-xl font-black mt-1">{formatPrice(totalRevenue)}</p>
          <p className="text-gray-600 text-xs">{PERIODS.find(p => p.key === period)?.label.toLowerCase()}</p>
        </div>
        <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl p-4">
          <p className="text-gray-500 text-xs font-medium">Ticket promedio</p>
          <p className="text-white text-xl font-black mt-1">{formatPrice(avgTicket)}</p>
          {period !== 'today' && <p className="text-gray-600 text-xs">Hoy: {todayCount} pedidos</p>}
        </div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input type="text" placeholder="Buscar por nombre de cliente..." value={search} onChange={e => setSearch(e.target.value)}
          className="w-full bg-[#111] border border-[#2a2a2a] rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-amber-400/50"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button onClick={() => setFilter('all')}
          className={`shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === 'all' ? 'bg-amber-400 text-black' : 'bg-[#1a1a1a] text-gray-400 border border-[#2a2a2a]'}`}
        >Todos ({orders.length})</button>
        {Object.entries(STATUS_LABELS).map(([s, label]) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === s ? 'bg-amber-400 text-black' : 'bg-[#1a1a1a] text-gray-400 border border-[#2a2a2a]'}`}
          >
            {label}
            {countByStatus[s] > 0 && (
              <span className={`text-xs px-1.5 rounded-full font-bold ${filter === s ? 'bg-black/20 text-black' : 'bg-[#2a2a2a] text-gray-300'}`}>{countByStatus[s]}</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-500">Cargando...</div>
      ) : filtered.length === 0 ? (
        <p className="text-gray-500 text-center py-16">No hay pedidos en este período</p>
      ) : groupByDate ? (
        <div className="space-y-6">
          {grouped.map(({ date, label, items }) => {
            const dayRevenue = items.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)
            return (
              <div key={date}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-gray-400 text-sm font-semibold capitalize">{label}</h3>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span>{items.length} pedidos</span>
                    <span className="text-amber-400 font-bold">{formatPrice(dayRevenue)}</span>
                  </div>
                </div>
                <div className="space-y-3">
                  {items.map(order => <OrderCard key={order.id} order={order} expanded={expanded} setExpanded={setExpanded} updateStatus={updateStatus} />)}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => <OrderCard key={order.id} order={order} expanded={expanded} setExpanded={setExpanded} updateStatus={updateStatus} />)}
        </div>
      )}
    </div>
  )
}

// ─── OrderCard ────────────────────────────────────────────────────────────────
function OrderCard({ order, expanded, setExpanded, updateStatus }: {
  order: Order
  expanded: string | null
  setExpanded: (id: string | null) => void
  updateStatus: (id: string, status: string) => void
}) {
  return (
    <div className="bg-[#111] border border-[#2a2a2a] rounded-2xl overflow-hidden">
      <div className="p-4 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-white font-bold">{order.customer_name}</span>
            <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${STATUS_COLORS[order.status]}`}>
              {STATUS_ICONS[order.status]}{STATUS_LABELS[order.status]}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${
              order.payment_method === 'efectivo'
                ? 'border-yellow-400/30 text-yellow-400 bg-yellow-400/10'
                : 'border-blue-400/30 text-blue-400 bg-blue-400/10'
            }`}>
              {order.payment_method === 'efectivo' ? 'Efectivo' : 'Transferencia'}
            </span>
          </div>
          <p className="text-gray-500 text-xs mt-0.5">
            {order.address}{order.building && ` · ${order.building}`} ·{' '}
            {new Date(order.created_at).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-amber-400 font-black">{formatPrice(order.total)}</p>
          {order.payment_method === 'efectivo' && order.cash_amount && (
            <p className="text-gray-500 text-xs">
              Paga {formatPrice(order.cash_amount)} · Vuelto {formatPrice(order.cash_amount - order.total)}
            </p>
          )}
        </div>

        <button onClick={e => { e.stopPropagation(); printOrder(order) }} title="Imprimir ticket"
          className="shrink-0 p-2 rounded-lg text-gray-500 hover:text-white hover:bg-[#1a1a1a] transition-colors"
        ><Printer size={15} /></button>

        {NEXT_STATUS[order.status] && (
          <button onClick={e => { e.stopPropagation(); updateStatus(order.id, NEXT_STATUS[order.status]!) }}
            className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-black hover:bg-amber-300 transition-colors"
          >{NEXT_STATUS_LABEL[order.status]}</button>
        )}

        <button onClick={() => setExpanded(expanded === order.id ? null : order.id)} className="text-gray-500 hover:text-white transition-colors shrink-0">
          {expanded === order.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {expanded === order.id && (
        <div className="border-t border-[#2a2a2a] p-4 space-y-4">
          <div className="space-y-2">
            {order.order_items?.map(item => (
              <div key={item.id} className="flex justify-between text-sm gap-2">
                <div className="min-w-0">
                  <span className="text-gray-300">
                    <span className="text-amber-400 font-bold">{item.quantity}x</span>{' '}
                    {item.product_name}
                    {item.variant_name && <span className="text-gray-500"> ({item.variant_name})</span>}
                  </span>
                  {item.extras_json?.length > 0 && <p className="text-gray-600 text-xs mt-0.5 ml-4">+ {item.extras_json.map(e => e.name).join(', ')}</p>}
                  {item.beverage_name && <p className="text-gray-600 text-xs mt-0.5 ml-4">🥤 {item.beverage_name}</p>}
                  {item.dessert_name  && <p className="text-gray-600 text-xs mt-0.5 ml-4">🍮 {item.dessert_name}</p>}
                </div>
                <span className="text-white shrink-0">{formatPrice(item.line_total)}</span>
              </div>
            ))}
          </div>

          {order.notes && (
            <div className="bg-yellow-400/5 border border-yellow-400/20 rounded-xl p-3">
              <p className="text-yellow-400 text-xs font-medium mb-0.5">Nota del cliente</p>
              <p className="text-gray-300 text-sm">{order.notes}</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-4">
            {order.phone ? (
              <p className="text-gray-500 text-xs">
                Tel: <span className="text-gray-300">{order.phone}</span>
                {order.between_streets && <span> · Entre: {order.between_streets}</span>}
              </p>
            ) : <span />}

            {order.phone && (
              <a href={waLink(order.phone, order)} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500/20 transition-colors shrink-0"
              >
                <MessageCircle size={12} />WhatsApp
              </a>
            )}
          </div>

          <div>
            <label className="text-gray-500 text-xs font-medium">Cambiar estado</label>
            <div className="flex gap-2 mt-2 flex-wrap">
              {Object.entries(STATUS_LABELS).map(([s, label]) => (
                <button key={s} onClick={() => updateStatus(order.id, s)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                    order.status === s ? STATUS_COLORS[s] : 'border-[#2a2a2a] text-gray-500 hover:text-white hover:border-[#3a3a3a]'
                  }`}
                >
                  {STATUS_ICONS[s]}{label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
